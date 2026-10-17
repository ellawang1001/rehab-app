import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { getDayInPlan, hasTaskToday } from '../lib/date.js'
import { localClock, shiftCalendarDate } from '../lib/reminder-time.js'

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}
const calendarDate = (date: Date) => date.toISOString().slice(0, 10)
const taskKey = (planId: string, date: string) => `${planId}|${date}`

/** Statistics use one inclusive calendar window for both records and scheduled tasks. */
export async function getCheckinStats(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { startDate, endDate, planId, planType } = req.query
    if ((startDate !== undefined && !validDate(startDate)) ||
        (endDate !== undefined && !validDate(endDate)) ||
        (planId !== undefined && typeof planId !== 'string') ||
        (planType !== undefined && planType !== 'REHAB' && planType !== 'FITNESS')) {
      res.status(400).json({ error: 'Invalid statistics filter.' })
      return
    }
    if (startDate && endDate && startDate > endDate) {
      res.status(400).json({ error: 'Start date must not be after end date.' })
      return
    }
    const plans = await prisma.userPlan.findMany({
      where: { userId, ...(planId && { id: planId as string }), ...(planType && { planType: planType as 'REHAB' | 'FITNESS' }) },
      orderBy: { createdAt: 'desc' },
      include: { planExercises: { where: { isActive: true } } },
    })
    const timezone = plans[0]?.userTimezone || 'Asia/Shanghai'
    const today = localClock(new Date(), timezone).date
    const rangeStart = startDate as string || shiftCalendarDate(today, -179)
    const rangeEnd = endDate && endDate < today ? endDate as string : today
    const records = rangeStart <= rangeEnd && plans.length ? await prisma.dailyCheckin.findMany({
      where: {
        userId, userPlanId: { in: plans.map(p => p.id) },
        scheduledDate: { gte: new Date(`${rangeStart}T00:00:00Z`), lt: new Date(`${shiftCalendarDate(rangeEnd, 1)}T00:00:00Z`) },
      },
      select: { userPlanId: true, scheduledDate: true, status: true },
    }) : []

    // Include the plan ID: two plans on the same day are two tasks.
    const expected = new Set<string>()
    for (const plan of plans) {
      const start = calendarDate(plan.surgeryDate || plan.startDate)
      const planTimezone = plan.userTimezone || timezone
      const finish = plan.completedAt ? localClock(plan.completedAt, planTimezone).date : calendarDate(plan.expectedEndDate)
      const from = start > rangeStart ? start : rangeStart
      const to = finish < rangeEnd ? finish : rangeEnd
      for (let date = from; date <= to; date = shiftCalendarDate(date, 1)) {
        const day = getDayInPlan(start, planTimezone, date)
        if (plan.planExercises.some(exercise => hasTaskToday(day, exercise))) expected.add(taskKey(plan.id, date))
      }
    }
    const actual = new Map(records.filter(r => r.userPlanId).map(r => [taskKey(r.userPlanId!, calendarDate(r.scheduledDate)), r.status]))
    const tasks = new Set([...expected, ...actual.keys()])
    let completed = 0, skipped = 0, missed = 0
    for (const key of tasks) {
      const status = actual.get(key)
      if (status === 'COMPLETED') completed++
      else if (status === 'SKIPPED') skipped++
      else if (status === 'MISSED' || expected.has(key)) missed++
    }
    // Calendar-day streaks count each date once, regardless of the number of plans.
    const completedDates = [...new Set(records.filter(r => r.status === 'COMPLETED').map(r => calendarDate(r.scheduledDate)))].sort()
    const completedDateSet = new Set(completedDates)
    let streak = 0
    let cursor = completedDateSet.has(rangeEnd) ? rangeEnd : shiftCalendarDate(rangeEnd, -1)
    while (completedDateSet.has(cursor)) { streak++; cursor = shiftCalendarDate(cursor, -1) }
    let longestStreak = 0, run = 0
    let previous: string | undefined
    for (const date of completedDates) {
      run = previous && shiftCalendarDate(previous, 1) === date ? run + 1 : 1
      longestStreak = Math.max(longestStreak, run)
      previous = date
    }

    const weekAnchor = shiftCalendarDate(rangeEnd, -new Date(`${rangeEnd}T00:00:00Z`).getUTCDay())
    const weeklyCompletionRates = []
    for (let i = 7; i >= 0; i--) {
      const from = shiftCalendarDate(weekAnchor, -i * 7)
      const to = shiftCalendarDate(from, 6)
      let count = 0, done = 0
      for (const key of expected) {
        const date = key.slice(-10)
        if (date >= from && date <= to) {
          count++
          if (actual.get(key) === 'COMPLETED') done++
        }
      }
      const [, month, day] = from.split('-').map(Number)
      weeklyCompletionRates.push({ week: `${month}/${day}`, rate: count ? done / count : 0 })
    }
    const total = completed + skipped + missed
    res.json({ stats: {
      totalCheckins: completed, completedCheckins: completed, missedCheckins: missed, skippedCheckins: skipped,
      completionRate: total ? Math.round(completed / total * 100) : 0,
      streak, longestStreak, weeklyCompletionRates,
    } })
  } catch (error) {
    console.error('获取打卡统计失败:', error)
    res.status(500).json({ error: '获取打卡统计失败' })
  }
}
