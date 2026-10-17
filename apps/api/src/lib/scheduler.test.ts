import { getDashboardOverview, getTodayCheckins, getTodayCheckinsAll, getTodayCompletedCheckins } from '../controllers/checkin-today.controller.js'
import { getDayInPlan } from './date.js'
import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { sendDailyCheckinReminders, sendWeeklySummaries, autoCompleteExpiredPlans, checkAndSendPlanCompletion, retryPlanCompletionNotifications } from './scheduler.js'
import { localClock, validReminderTime } from './reminder-time.js'
import { prisma } from './prisma.js'
import { sendCheckinReminder, sendMissedCheckinReminder, sendWeeklySummary, sendPlanCompletionEmail } from './mail.js'

vi.mock('./prisma.js', () => ({ prisma: {
  userNotificationPreference: { findMany: vi.fn(), findUnique: vi.fn() },
  dailyCheckin: { findMany: vi.fn() },
  userPlan: { findFirst: vi.fn(), findMany: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
  notification: { findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
} }))
vi.mock('./mail.js', () => ({ sendCheckinReminder: vi.fn(), sendMissedCheckinReminder: vi.fn(), sendWeeklySummary: vi.fn(), sendPlanCompletionEmail: vi.fn() }))
vi.mock('node-cron', () => ({ default: { schedule: vi.fn() } }))
let pref: any
const records = new Map<string, any>()
const due = new Date('2026-10-17T16:30:00Z') // 09:30 Los Angeles
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('MAIL_USER', 'test'); vi.stubEnv('MAIL_PASS', 'test')
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  records.clear()
  pref = { emailEnabled: true, missedCheckinAlert: false, weeklySummary: false, planCompletion: false, userId: 'u1', checkinReminderTime: '09:30', user: {
    email: 'test@example.com', name: 'Test', languagePreference: 'EN', userPlans: [{
      id: 'p1', userId: 'u1', status: 'ACTIVE', planType: 'REHAB', completedAt: null, expectedEndDate: new Date('2027-10-01Z'), userTimezone: 'America/Los_Angeles', startDate: new Date('2026-10-01Z'),
      template: { nameEn: 'Training', nameZh: 'CN' },
      planExercises: [{ intervalDays: 1, startWeek: 1, endWeek: 52 }],
    }],
  } }
  vi.mocked(prisma.userNotificationPreference.findMany).mockImplementation(async () => [pref])
  vi.mocked(prisma.dailyCheckin.findMany).mockResolvedValue([])
  vi.mocked(prisma.userPlan.findMany).mockImplementation(async () => pref.user.userPlans)
  vi.mocked(prisma.userPlan.findUnique).mockImplementation(async () => ({ ...pref.user.userPlans[0], user: pref.user }))
  vi.mocked(prisma.userPlan.updateMany).mockResolvedValue({ count: 1 })
  vi.mocked(prisma.userNotificationPreference.findUnique).mockImplementation(async () => pref)
  vi.mocked(prisma.notification.findFirst).mockImplementation(async () => [...records.values()].find(r => r.type === 'EMAIL_PLAN_COMPLETE') || null)
  vi.mocked(prisma.notification.findUnique).mockImplementation(async ({ where }: any) => records.get(where.id) || null)
  vi.mocked(prisma.notification.create).mockImplementation(async ({ data }: any) => {
    if (records.has(data.id)) throw { code: 'P2002' }
    records.set(data.id, { createdAt: due, ...data }); return records.get(data.id)
  })
  vi.mocked(prisma.notification.update).mockImplementation(async ({ where, data }: any) => {
    const row = { ...records.get(where.id), ...data }; records.set(where.id, row); return row
  })
  vi.mocked(prisma.notification.updateMany).mockImplementation(async ({ where, data }: any) => {
    const row = records.get(where.id)
    if (!row || (where.status && row.status !== where.status) || (where.triggerReason !== undefined && row.triggerReason !== where.triggerReason)) return { count: 0 }
    records.set(where.id, { ...row, ...data }); return { count: 1 }
  })
})
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.useRealTimers() })
it('waits until selected local time and sends only once across repeated/concurrent polls', async () => {
  await sendDailyCheckinReminders(new Date('2026-10-17T16:29:00Z'))
  expect(sendCheckinReminder).not.toHaveBeenCalled()
  await Promise.all([sendDailyCheckinReminders(due), sendDailyCheckinReminders(due)])
  await sendDailyCheckinReminders(new Date('2026-10-17T23:00:00Z'))
  expect(sendCheckinReminder).toHaveBeenCalledTimes(1)
  expect(sendCheckinReminder).toHaveBeenCalledWith('test@example.com', 'Test', ['Training'], 'EN')
  expect(records.get('daily-reminder:u1:2026-10-17').status).toBe('SENT')
  await sendDailyCheckinReminders(new Date('2026-10-18T16:30:00Z'))
  expect(sendCheckinReminder).toHaveBeenCalledTimes(2)
})
it('uses the local calendar date for completed checkins even after UTC changes day', async () => {
  vi.mocked(prisma.dailyCheckin.findMany).mockResolvedValue([{ userPlanId: 'p1' }] as any)
  await sendDailyCheckinReminders(new Date('2026-10-18T02:00:00Z'))
  expect(prisma.dailyCheckin.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
    OR: [{ userPlanId: 'p1', scheduledDate: new Date('2026-10-17T00:00:00Z') }],
  }) }))
  expect(sendCheckinReminder).not.toHaveBeenCalled()
})
it('retries failed deliveries, with only one worker claiming the retry', async () => {
  vi.mocked(sendCheckinReminder).mockRejectedValueOnce(new Error('SMTP unavailable'))
  await sendDailyCheckinReminders(due)
  expect(records.get('daily-reminder:u1:2026-10-17').status).toBe('FAILED')
  await Promise.all([sendDailyCheckinReminders(due), sendDailyCheckinReminders(due)])
  expect(sendCheckinReminder).toHaveBeenCalledTimes(2)
  expect(records.get('daily-reminder:u1:2026-10-17').status).toBe('SENT')
})
it('does not retry an already delivered email when recording SENT fails', async () => {
  vi.mocked(prisma.notification.updateMany).mockRejectedValueOnce(new Error('database unavailable'))
  await sendDailyCheckinReminders(due)
  await sendDailyCheckinReminders(due)
  expect(sendCheckinReminder).toHaveBeenCalledTimes(1)
  expect(records.get('daily-reminder:u1:2026-10-17').status).toBe('PENDING')
})
it('skips invalid time, rest days, users without active plans, and unconfigured mail', async () => {
  pref.checkinReminderTime = '25:00'; await sendDailyCheckinReminders(due)
  pref.checkinReminderTime = '09:30'; pref.user.userPlans[0].planExercises = []
  await sendDailyCheckinReminders(due)
  pref.user.userPlans = []; await sendDailyCheckinReminders(due)
  vi.stubEnv('MAIL_PASS', ''); await sendDailyCheckinReminders(due)
  expect(sendCheckinReminder).not.toHaveBeenCalled()
})
it('counts calendar days correctly across both DST transitions', () => {
  expect(getDayInPlan('2026-03-07', 'America/Los_Angeles', '2026-03-09')).toBe(2)
  expect(getDayInPlan('2026-10-31', 'America/Los_Angeles', '2026-11-02')).toBe(2)
  expect(localClock(new Date('2026-03-08T09:59:00Z'), 'America/Los_Angeles').time).toBe('01:59')
  expect(localClock(new Date('2026-03-08T10:00:00Z'), 'America/Los_Angeles').time).toBe('03:00')
  expect(localClock(new Date('2026-11-01T08:30:00Z'), 'America/Los_Angeles').time).toBe('01:30')
  expect(localClock(new Date('2026-11-01T09:30:00Z'), 'America/Los_Angeles').time).toBe('01:30')
})
it.each(['00:00', '09:30', '23:59'])('accepts valid time %s', value => expect(validReminderTime(value)).toBe(true))
it.each(['24:00', '9:30', '', '12:60', null, 930])('rejects invalid time %s', value => expect(validReminderTime(value)).toBe(false))

it.each([getDashboardOverview, getTodayCheckins, getTodayCheckinsAll, getTodayCompletedCheckins])('queries the correct UTC calendar bucket in %s', async handler => {
  vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-18T02:00:00Z'))
  vi.mocked(prisma.userPlan.findFirst).mockResolvedValue({ userTimezone: 'America/Los_Angeles' } as any)
  vi.mocked(prisma.userPlan.findMany).mockResolvedValue(pref.user.userPlans)
  const res = { json: vi.fn(), status: vi.fn().mockReturnThis() }
  await handler({ user: { userId: 'u1' } } as any, res as any)
  expect(res.status).not.toHaveBeenCalled()
  expect(prisma.dailyCheckin.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
    scheduledDate: { gte: new Date('2026-10-17T00:00:00Z'), lt: new Date('2026-10-18T00:00:00Z') },
  }) }))
  const body = res.json.mock.calls[0][0]
  expect((body.todayCheckins || body).date).toBe('2026-10-17')
})
it('sends once when the local clock repeats during autumn DST', async () => {
  pref.checkinReminderTime = '01:30'
  await sendDailyCheckinReminders(new Date('2026-11-01T08:30:00Z'))
  await sendDailyCheckinReminders(new Date('2026-11-01T09:30:00Z'))
  expect(sendCheckinReminder).toHaveBeenCalledTimes(1)
})
it('catches up a reminder skipped by the spring DST clock jump', async () => {
  pref.checkinReminderTime = '02:30'
  pref.user.userPlans[0].startDate = new Date('2026-03-01T00:00:00Z')
  await sendDailyCheckinReminders(new Date('2026-03-08T09:59:00Z'))
  expect(sendCheckinReminder).not.toHaveBeenCalled()
  await sendDailyCheckinReminders(new Date('2026-03-08T10:00:00Z'))
  expect(sendCheckinReminder).toHaveBeenCalledTimes(1)
})

it('recovers an abandoned PENDING reminder after its lease expires, only once concurrently', async () => {
  records.set('daily-reminder:u1:2026-10-17', { id: 'daily-reminder:u1:2026-10-17', status: 'PENDING', triggerReason: null, createdAt: new Date('2026-10-17T16:00:00Z') })
  await Promise.all([sendDailyCheckinReminders(due), sendDailyCheckinReminders(due)])
  expect(sendCheckinReminder).toHaveBeenCalledTimes(1)
  expect(records.get('daily-reminder:u1:2026-10-17').status).toBe('SENT')
})
it('does not reclaim a live delivery lease', async () => {
  records.set('daily-reminder:u1:2026-10-17', { status: 'PENDING', triggerReason: JSON.stringify({ leaseUntil: due.getTime() + 60000 }), createdAt: new Date('2026-10-01Z') })
  await sendDailyCheckinReminders(due)
  expect(sendCheckinReminder).not.toHaveBeenCalled()
})
it('sends missed check-ins only when enabled and only for incomplete scheduled yesterday', async () => {
  await sendDailyCheckinReminders(due)
  expect(sendMissedCheckinReminder).not.toHaveBeenCalled()
  pref.missedCheckinAlert = true
  await sendDailyCheckinReminders(due)
  await sendDailyCheckinReminders(due)
  expect(sendMissedCheckinReminder).toHaveBeenCalledTimes(1)
  expect(sendMissedCheckinReminder).toHaveBeenCalledWith('test@example.com', 'Test', '2026-10-16', ['Training'], 'EN')
  records.clear()
  vi.mocked(prisma.dailyCheckin.findMany).mockResolvedValue([{ userPlanId: 'p1' }] as any)
  await sendDailyCheckinReminders(due)
  expect(sendMissedCheckinReminder).toHaveBeenCalledTimes(1)
})
it('sends weekly summaries at local Monday 09:00, counts plan-days, and deduplicates', async () => {
  pref.weeklySummary = true
  pref.user.userPlans[0].planExercises.push({ intervalDays: 1, startWeek: 1, endWeek: 52 })
  vi.mocked(prisma.dailyCheckin.findMany).mockResolvedValue([
    { scheduledDate: new Date('2026-10-13Z') }, { scheduledDate: new Date('2026-10-13Z') },
  ] as any)
  await sendWeeklySummaries(new Date('2026-10-19T15:59:00Z'))
  expect(sendWeeklySummary).not.toHaveBeenCalled()
  await sendWeeklySummaries(new Date('2026-10-19T16:00:00Z'))
  await sendWeeklySummaries(new Date('2026-10-20T18:00:00Z'))
  expect(sendWeeklySummary).toHaveBeenCalledTimes(1)
  expect(sendWeeklySummary).toHaveBeenCalledWith('test@example.com', 'Test', new Date('2026-10-12Z'), 1, 7,
    [{ planName: 'Training', completed: 1, expected: 7 }], 'EN')
})
it('weekly summaries respect the opt-in and include plans completed last week', async () => {
  await sendWeeklySummaries(new Date('2026-10-19T16:00:00Z'))
  expect(sendWeeklySummary).not.toHaveBeenCalled()
  pref.weeklySummary = true
  Object.assign(pref.user.userPlans[0], { status: 'COMPLETED', completedAt: new Date('2026-10-14T18:00:00Z') })
  await sendWeeklySummaries(new Date('2026-10-19T16:00:00Z'))
  expect(vi.mocked(sendWeeklySummary).mock.calls[0][4]).toBe(3)
})
it('expires plans after their local end date and sends a deduplicated completion email', async () => {
  const plan = pref.user.userPlans[0]
  plan.expectedEndDate = new Date('2026-10-17Z')
  pref.planCompletion = true
  vi.mocked(prisma.userPlan.updateMany).mockImplementation(async () => { plan.status = 'COMPLETED'; return { count: 1 } })
  await autoCompleteExpiredPlans(new Date('2026-10-18T01:00:00Z')) // Still Oct 17 in LA
  expect(prisma.userPlan.updateMany).not.toHaveBeenCalled()
  await autoCompleteExpiredPlans(new Date('2026-10-18T07:00:00Z'))
  expect(sendPlanCompletionEmail).toHaveBeenCalledTimes(1)
  await checkAndSendPlanCompletion('p1', 'REHAB', new Date('2026-10-18T08:00:00Z'))
  expect(sendPlanCompletionEmail).toHaveBeenCalledTimes(1)
})
it('retries failed automatic-completion email deliveries on the next scan', async () => {
  pref.planCompletion = true
  pref.user.userPlans[0].status = 'COMPLETED'
  vi.mocked(sendPlanCompletionEmail).mockRejectedValueOnce(new Error('SMTP unavailable'))
  await checkAndSendPlanCompletion('p1', 'REHAB', due)
  expect(records.get('plan-complete:p1').status).toBe('FAILED')
  await retryPlanCompletionNotifications(due)
  expect(sendPlanCompletionEmail).toHaveBeenCalledTimes(2)
  expect(records.get('plan-complete:p1').status).toBe('SENT')
})
