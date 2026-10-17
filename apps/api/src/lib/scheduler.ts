// @ts-ignore - node-cron types not available
import cron from 'node-cron'
import { prisma } from './prisma.js'
import { sendCheckinReminder, sendMissedCheckinReminder, sendWeeklySummary, sendPlanCompletionEmail } from './mail.js'
import { getDayInPlan, hasTaskToday } from './date.js'
import { localClock, validReminderTime, shiftCalendarDate } from './reminder-time.js'
import { deliverNotification } from './notification-delivery.js'

const preferenceInclude = {
  user: { include: { userPlans: {
    orderBy: { createdAt: 'desc' },
    include: { template: true, planExercises: { where: { isActive: true } } },
  } } },
} as const

type Preferences = Awaited<ReturnType<typeof getPreferences>>
type Plan = Preferences[number]['user']['userPlans'][number]
function getPreferences() {
  return prisma.userNotificationPreference.findMany({ where: { emailEnabled: true }, include: preferenceInclude })
}
function planName(plan: Plan, language: string) {
  return language === 'EN' ? (plan.template.nameEn || 'Training plan') : plan.template.nameZh
}
function hasTaskOn(plan: Plan, date: string) {
  const start = (plan.surgeryDate || plan.startDate).toISOString().slice(0, 10)
  const day = getDayInPlan(start, plan.userTimezone || 'Asia/Shanghai', date)
  return plan.planExercises.some(exercise => hasTaskToday(day, exercise))
}
function userTimezone(plans: Plan[]) {
  return (plans.find(p => p.status === 'ACTIVE') || plans[0])?.userTimezone || 'Asia/Shanghai'
}

export function initScheduledTasks() {
  let running = false
  cron.schedule('* * * * *', async () => {
    if (running) return
    running = true
    try {
      const now = new Date()
      // Check yesterday before expiring its plans.
      await sendDailyCheckinReminders(now)
      await sendWeeklySummaries(now)
      await autoCompleteExpiredPlans(now)
      await retryPlanCompletionNotifications(now)
    } catch (error) {
      console.error('Scheduled notifications failed:', error)
    } finally { running = false }
  })
}

/** Expire only after the plan's local calendar end date, independent of server TZ. */
export async function autoCompleteExpiredPlans(now = new Date()) {
  const plans = await prisma.userPlan.findMany({ where: { status: 'ACTIVE' } })
  for (const plan of plans) {
    try {
      const today = localClock(now, plan.userTimezone || 'Asia/Shanghai').date
      if (plan.expectedEndDate.toISOString().slice(0, 10) >= today) continue
      const changed = await prisma.userPlan.updateMany({
        where: { id: plan.id, status: 'ACTIVE' }, data: { status: 'COMPLETED', completedAt: now },
      })
      if (changed.count) await checkAndSendPlanCompletion(plan.id, plan.planType, now)
    } catch (error) { console.error(`Plan expiration failed: ${plan.id}`, error) }
  }
}

/** Daily reminders and optional previous-day missed check-ins, at the selected local time. */
export async function sendDailyCheckinReminders(now = new Date()) {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) return
  try {
    const preferences = await getPreferences()
    for (const pref of preferences) {
      try {
        const timezone = userTimezone(pref.user.userPlans)
        const clock = localClock(now, timezone)
        const reminderTime = pref.checkinReminderTime ?? '09:00'
        if (!validReminderTime(reminderTime) || clock.time < reminderTime) continue
        for (const missed of [false, true]) {
          if (missed && !pref.missedCheckinAlert) continue
          // Include plans completed today for yesterday's missing-record check.
          const plans = pref.user.userPlans.filter(p => p.status === 'ACTIVE' ||
            (missed && p.completedAt && localClock(p.completedAt, p.userTimezone || timezone).date >= shiftCalendarDate(clock.date, -1)))
          if (!plans.length) continue
          const dates = new Map(plans.map(p => [p.id, shiftCalendarDate(localClock(now, p.userTimezone || timezone).date, missed ? -1 : 0)]))
          const completed = await prisma.dailyCheckin.findMany({
            where: { userId: pref.userId, status: 'COMPLETED', OR: plans.map(p => ({
              userPlanId: p.id, scheduledDate: new Date(`${dates.get(p.id)}T00:00:00Z`),
            })) },
            select: { userPlanId: true },
          })
          const done = new Set(completed.map(c => c.userPlanId))
          const names = plans.filter(p => hasTaskOn(p, dates.get(p.id)!) && !done.has(p.id))
            .map(p => planName(p, pref.user.languagePreference))
          if (!names.length) continue
          const date = shiftCalendarDate(clock.date, missed ? -1 : 0)
          try {
            await deliverNotification({
              id: `${missed ? 'missed-reminder' : 'daily-reminder'}:${pref.userId}:${date}`,
              userId: pref.userId, type: 'EMAIL_CHECKIN_REMINDER',
            }, () => missed
              ? sendMissedCheckinReminder(pref.user.email, pref.user.name || (pref.user.languagePreference === 'EN' ? 'there' : '用户'), date, names, pref.user.languagePreference)
              : sendCheckinReminder(pref.user.email, pref.user.name || (pref.user.languagePreference === 'EN' ? 'there' : '用户'), names, pref.user.languagePreference), now)
          } catch (error) { console.error(`Reminder delivery failed: ${pref.userId}`, error) }
        }
      } catch (error) { console.error(`Reminder failed: ${pref.userId}`, error) }
    }
  } catch (error) { console.error('Daily reminders failed:', error) }
}

/** Monday 09:00 in the user's stored timezone; also catches up later in that week. */
export async function sendWeeklySummaries(now = new Date()) {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) return
  try {
    const preferences = await getPreferences()
    for (const pref of preferences) {
      if (!pref.weeklySummary) continue
      try {
        const clock = localClock(now, userTimezone(pref.user.userPlans))
        const dayOfWeek = new Date(`${clock.date}T00:00:00Z`).getUTCDay()
        const daysSinceMonday = (dayOfWeek + 6) % 7
        if (daysSinceMonday === 0 && clock.time < '09:00') continue
        const monday = shiftCalendarDate(clock.date, -daysSinceMonday)
        const lastMonday = shiftCalendarDate(monday, -7)
        const summaries: { planName: string; completed: number; expected: number }[] = []
        for (const plan of pref.user.userPlans) {
          const dates: string[] = []
          for (let day = 0; day < 7; day++) {
            const date = shiftCalendarDate(lastMonday, day)
            if (hasTaskOn(plan, date) && (!plan.completedAt || date <= localClock(plan.completedAt, plan.userTimezone || 'Asia/Shanghai').date)) dates.push(date)
          }
          if (!dates.length) continue
          // A check-in completes a plan-day, not one row per exercise.
          const checkins = await prisma.dailyCheckin.findMany({
            where: { userId: pref.userId, userPlanId: plan.id, status: 'COMPLETED',
              scheduledDate: { in: dates.map(date => new Date(`${date}T00:00:00Z`)) } },
            select: { scheduledDate: true },
          })
          const completed = new Set(checkins.map(c => c.scheduledDate.toISOString().slice(0, 10))).size
          summaries.push({ planName: planName(plan, pref.user.languagePreference), completed, expected: dates.length })
        }
        if (!summaries.length) continue
        await deliverNotification({ id: `weekly-summary:${pref.userId}:${lastMonday}`, userId: pref.userId, type: 'EMAIL_WEEKLY_SUMMARY' },
          () => sendWeeklySummary(pref.user.email, pref.user.name || (pref.user.languagePreference === 'EN' ? 'there' : '用户'), new Date(`${lastMonday}T00:00:00Z`),
            summaries.reduce((n, p) => n + p.completed, 0), summaries.reduce((n, p) => n + p.expected, 0), summaries, pref.user.languagePreference), now)
      } catch (error) { console.error(`Weekly summary failed: ${pref.userId}`, error) }
    }
  } catch (error) { console.error('Weekly summaries failed:', error) }
}

export async function checkAndSendPlanCompletion(planId: string, planType: 'REHAB' | 'FITNESS', now = new Date()): Promise<void> {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) return
  try {
    const plan = await prisma.userPlan.findUnique({ where: { id: planId }, include: { user: true, template: true } })
    if (!plan || plan.status !== 'COMPLETED') return
    const pref = await prisma.userNotificationPreference.findUnique({ where: { userId: plan.userId } })
    if (!pref?.emailEnabled || !pref.planCompletion) return
    // Reuse legacy task rows; already-sent legacy notifications remain deduplicated.
    const existing = await prisma.notification.findFirst({ where: { userId: plan.userId, planId, type: 'EMAIL_PLAN_COMPLETE' }, orderBy: { createdAt: 'asc' } })
    const name = plan.user.languagePreference === 'EN' ? (plan.template.nameEn || 'Training plan') : plan.template.nameZh
    await deliverNotification({ id: existing?.id || `plan-complete:${planId}`, userId: plan.userId, planId, planType, type: 'EMAIL_PLAN_COMPLETE' },
      () => sendPlanCompletionEmail(plan.user.email, plan.user.name || (plan.user.languagePreference === 'EN' ? 'there' : '用户'), name, planType, plan.user.languagePreference), now)
  } catch (error) { console.error(`Plan completion notification failed: ${planId}`, error) }
}

/** Recover failures and the crash window between marking a plan complete and queuing its email. */
export async function retryPlanCompletionNotifications(now = new Date()) {
  if (!process.env.MAIL_USER || !process.env.MAIL_PASS) return
  const plans = await prisma.userPlan.findMany({ where: {
    status: 'COMPLETED', user: { notificationPreferences: { is: { emailEnabled: true, planCompletion: true } } },
  }, select: { id: true, planType: true } })
  for (const plan of plans) await checkAndSendPlanCompletion(plan.id, plan.planType, now)
}
