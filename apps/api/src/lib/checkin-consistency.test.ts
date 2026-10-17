import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getTodayCheckinsAll, getDashboardOverview, getTodayCompletedCheckins } from '../controllers/checkin-today.controller.js'
import { getCheckinStats } from '../controllers/checkin-stats.controller.js'
import { prisma } from './prisma.js'
vi.mock('./prisma.js', () => ({ prisma: {
  userPlan: { findFirst: vi.fn(), findMany: vi.fn() },
  dailyCheckin: { findMany: vi.fn() },
} }))
let plans: any[], records: any[]
const response = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() })
const req = (query = {}) => ({ user: { userId: 'u1' }, query }) as any
beforeEach(() => {
  vi.resetAllMocks(); vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-17T18:00:00Z'))
  plans = [{ id: 'p1', userId: 'u1', status: 'ACTIVE', planType: 'REHAB', userTimezone: 'America/Los_Angeles',
    startDate: new Date('2026-01-01Z'), expectedEndDate: new Date('2027-01-01Z'),
    template: { nameEn: 'Training', nameZh: '训练' }, planExercises: [{ intervalDays: 1, startWeek: 1, endWeek: 52 }] }]
  records = []
  vi.mocked(prisma.userPlan.findFirst).mockImplementation(async ({ where }: any) => plans.find(p => p.userId === where.userId && (!where.status || p.status === where.status)) || null)
  vi.mocked(prisma.userPlan.findMany).mockImplementation(async ({ where }: any) => plans.filter(p =>
    p.userId === where.userId && (!where.status || p.status === where.status) && (!where.id || p.id === where.id) && (!where.planType || p.planType === where.planType)))
  vi.mocked(prisma.dailyCheckin.findMany).mockImplementation(async ({ where }: any) => records.filter(r =>
    r.userId === where.userId && (!where.status || r.status === where.status) &&
    (!where.userPlanId?.in || where.userPlanId.in.includes(r.userPlanId)) &&
    (!where.scheduledDate?.gte || r.scheduledDate >= where.scheduledDate.gte) &&
    (!where.scheduledDate?.lt || r.scheduledDate < where.scheduledDate.lt)).map(r => ({ ...r, userPlan: plans.find(p => p.id === r.userPlanId) })))
})
afterEach(() => vi.useRealTimers())
function addRecord(date: string, status = 'COMPLETED', planId = 'p1') {
  records.push({ userId: 'u1', userPlanId: planId, planType: 'REHAB', scheduledDate: new Date(`${date}T00:00:00Z`), status })
}
async function stats(query: any = {}) {
  const res = response(); await getCheckinStats(req(query), res as any)
  expect(res.status).not.toHaveBeenCalled()
  return res.json.mock.calls[0][0].stats
}
it.each([getTodayCheckinsAll, getDashboardOverview, getTodayCompletedCheckins])('keeps the final check-in visible after the last active plan completes: %s', async handler => {
  vi.setSystemTime(new Date('2026-10-18T02:00:00Z')) // Still Oct 17 in LA
  plans[0].status = 'COMPLETED'; addRecord('2026-10-17')
  const res = response(); await handler(req(), res as any)
  expect(res.status).not.toHaveBeenCalled()
  const body = res.json.mock.calls[0][0]
  const data = body.todayCheckins || body
  expect(data.date).toBe('2026-10-17')
  expect(data.completedTasks || data.tasks).toEqual([expect.objectContaining({ planId: 'p1', nameEn: 'Training' })])
  if (data.pendingTasks) expect(data.pendingTasks).toEqual([])
})
it('shows active pending tasks together with completed plans without leaking other users', async () => {
  plans[0].status = 'COMPLETED'; addRecord('2026-10-17')
  plans.push({ ...plans[0], id: 'p2', status: 'ACTIVE' }, { ...plans[0], id: 'foreign', userId: 'u2', status: 'ACTIVE' })
  records.push({ userId: 'u2', userPlanId: 'foreign', scheduledDate: new Date('2026-10-17Z'), status: 'COMPLETED' })
  const res = response(); await getTodayCheckinsAll(req(), res as any)
  const body = res.json.mock.calls[0][0]
  expect(body.total).toBe(2)
  expect(body.pendingTasks.map((p: any) => p.planId)).toEqual(['p2'])
  expect(body.completedTasks.map((p: any) => p.planId)).toEqual(['p1'])
})
it('counts the full default 180-day window when the plan started earlier', async () => {
  addRecord('2026-10-17'); addRecord('2026-01-02')
  const result = await stats()
  expect(result.completedCheckins).toBe(1)
  expect(result.missedCheckins).toBe(179)
  expect(result.completionRate).toBe(1)
})
it('uses the same inclusive explicit range for completed and missed counts', async () => {
  addRecord('2026-10-09'); addRecord('2026-10-11'); addRecord('2026-10-13')
  const result = await stats({ startDate: '2026-10-10', endDate: '2026-10-12' })
  expect(result.completedCheckins).toBe(1)
  expect(result.missedCheckins).toBe(2)
  expect(result.completionRate).toBe(33)
})
it('does not merge different plans on the same date', async () => {
  plans.push({ ...plans[0], id: 'p2' }); addRecord('2026-10-17')
  const result = await stats({ startDate: '2026-10-17', endDate: '2026-10-17' })
  expect(result.completedCheckins).toBe(1); expect(result.missedCheckins).toBe(1)
  expect(result.completionRate).toBe(50)
})
it('does not count skipped or explicitly missed tasks twice', async () => {
  addRecord('2026-10-15', 'SKIPPED'); addRecord('2026-10-16', 'MISSED'); addRecord('2026-10-17')
  const result = await stats({ startDate: '2026-10-15', endDate: '2026-10-17' })
  expect(result).toMatchObject({ completedCheckins: 1, skippedCheckins: 1, missedCheckins: 1, completionRate: 33 })
})
it('stops expected tasks on the local completion date and respects surgery date', async () => {
  plans[0].surgeryDate = new Date('2026-10-15Z')
  plans[0].completedAt = new Date('2026-10-17T02:00:00Z') // Oct 16 in LA
  const result = await stats({ startDate: '2026-10-10', endDate: '2026-10-17' })
  expect(result.missedCheckins).toBe(2)
})
it('does not classify future days as missed', async () => {
  const result = await stats({ startDate: '2026-10-17', endDate: '2026-10-25' })
  expect(result.missedCheckins).toBe(1)
})
it('counts calendar streaks correctly across DST and ignores duplicate days across plans', async () => {
  vi.setSystemTime(new Date('2026-03-09T18:00:00Z'))
  plans.push({ ...plans[0], id: 'p2' })
  addRecord('2026-03-07'); addRecord('2026-03-08'); addRecord('2026-03-09'); addRecord('2026-03-08', 'COMPLETED', 'p2')
  const result = await stats({ startDate: '2026-03-07' })
  expect(result.streak).toBe(3); expect(result.longestStreak).toBe(3)
})
it('does not report an old completed run as a current streak', async () => {
  addRecord('2026-10-01'); addRecord('2026-10-02'); addRecord('2026-10-03')
  const result = await stats()
  expect(result.streak).toBe(0); expect(result.longestStreak).toBe(3)
})
it('counts weekly completion per plan-day', async () => {
  plans.push({ ...plans[0], id: 'p2' }); addRecord('2026-10-17')
  const result = await stats({ startDate: '2026-10-17' })
  expect(result.weeklyCompletionRates.at(-1).rate).toBe(0.5)
})
it.each([{ startDate: '2026-02-30' }, { startDate: '2026-10-20', endDate: '2026-10-01' }, { planType: 'BAD' }])('rejects invalid filters %j', async query => {
  const res = response(); await getCheckinStats(req(query), res as any)
  expect(res.status).toHaveBeenCalledWith(400)
})
it('scopes a selected plan to its owner even without planType', async () => {
  plans.push({ ...plans[0], id: 'foreign', userId: 'u2' })
  const result = await stats({ planId: 'foreign' })
  expect(result.completedCheckins).toBe(0); expect(result.missedCheckins).toBe(0)
})
