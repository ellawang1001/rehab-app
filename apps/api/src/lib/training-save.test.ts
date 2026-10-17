import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createSession } from '../controllers/ai-coach.controller.js'
import { checkAndAutoCompletePlan, updateCheckin } from '../controllers/checkin-history.controller.js'
import { prisma } from './prisma.js'
import { checkAndSendPlanCompletion } from './scheduler.js'
vi.mock('./prisma.js', () => ({ prisma: {
  aiCoachExerciseSession: { create: vi.fn(), findUnique: vi.fn() },
  userPlan: { findUnique: vi.fn(), updateMany: vi.fn() },
  dailyCheckin: { findFirst: vi.fn(), update: vi.fn() },
} }))
vi.mock('./scheduler.js', () => ({ checkAndSendPlanCompletion: vi.fn() }))
const db = prisma as any
let plan: any
let request: any
const rows = new Map<string, any>()
const response = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() })
beforeEach(() => {
  vi.resetAllMocks(); rows.clear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  request = { user: { userId: 'u1' }, body: { configId: 'c1', userPlanId: 'p1', startTime: '2026-10-17T09:00:00Z', endTime: '2026-10-17T09:01:00Z', durationSeconds: 60, avgScore: 0, maxRomAngle: 0, romAchievement: 0 } }
  db.aiCoachExerciseSession.create.mockImplementation(async ({data}: any) => {
    if (rows.has(data.id)) throw { code: 'P2002' }
    rows.set(data.id, data); return data
  })
  db.aiCoachExerciseSession.findUnique.mockImplementation(async ({where}: any) => rows.get(where.id))
  plan = { id: 'p1', planType: 'REHAB', status: 'ACTIVE', startDate: new Date('2026-10-01Z'), userTimezone: 'Asia/Tokyo',
    planExercises: [{ startWeek: 1, endWeek: 1, intervalDays: 1 }] }
  db.userPlan.findUnique.mockImplementation(async () => plan)
  db.userPlan.updateMany.mockImplementation(async () => {
    if (plan.status !== 'ACTIVE') return { count: 0 }
    plan.status = 'COMPLETED'; return { count: 1 }
  })
})
afterEach(() => { vi.restoreAllMocks() })
it('deduplicates concurrent saves and returns the same persisted session after response loss', async () => {
  const a = response(), b = response()
  await Promise.all([createSession(request, a as any), createSession(request, b as any)])
  expect(rows.size).toBe(1)
  expect(a.json.mock.calls[0][0].session.id).toBe(b.json.mock.calls[0][0].session.id)
  request.body.endTime = '2026-10-17T09:10:00Z'
  const retry = response(); await createSession(request, retry as any)
  expect(retry.status).toHaveBeenCalledWith(200)
  expect(retry.json.mock.calls[0][0].session.endTime.toISOString()).toBe('2026-10-17T09:01:00.000Z')
})
it('preserves real zero scores and ROM values', async () => {
  const res = response(); await createSession(request, res as any)
  expect(res.json.mock.calls[0][0].session).toMatchObject({ avgScore: 0, maxRomAngle: 0, romAchievement: 0 })
})
it('does not merge distinct users or distinct training starts', async () => {
  await createSession(request, response() as any)
  request.body.startTime = '2026-10-17T09:02:00Z'
  await createSession(request, response() as any)
  request.user.userId = 'u2'
  await createSession(request, response() as any)
  expect(rows.size).toBe(3)
})
it('rejects invalid dates before writing a session', async () => {
  request.body.startTime = 'not-a-date'
  const res = response(); await createSession(request, res as any)
  expect(res.status).toHaveBeenCalledWith(400)
  expect(db.aiCoachExerciseSession.create).not.toHaveBeenCalled()
})
it.each(['Asia/Tokyo', 'America/Los_Angeles', 'Europe/London'])('completes on the calendar last day, not the previous day (%s)', async timezone => {
  plan.userTimezone = timezone
  await checkAndAutoCompletePlan('p1', new Date('2026-10-06Z'), 'REHAB')
  expect(db.userPlan.updateMany).not.toHaveBeenCalled()
  await checkAndAutoCompletePlan('p1', new Date('2026-10-07Z'), 'REHAB')
  expect(db.userPlan.updateMany).toHaveBeenCalledTimes(1)
  expect(checkAndSendPlanCompletion).toHaveBeenCalledWith('p1', 'REHAB')
})
it('handles a plan whose only training day is day zero', async () => {
  plan.planExercises = [{ startWeek: 1, endWeek: 1, intervalDays: 10 }]
  await checkAndAutoCompletePlan('p1', new Date('2026-10-01Z'), 'REHAB')
  expect(checkAndSendPlanCompletion).toHaveBeenCalledTimes(1)
})
it('uses the last actual task across exercises, including weekly schedules', async () => {
  plan.planExercises = [{ startWeek: 1, endWeek: 1, scheduledDays: [6] }, { startWeek: 1, endWeek: 2, intervalDays: 20 }]
  await checkAndAutoCompletePlan('p1', new Date('2026-10-01Z'), 'REHAB')
  expect(checkAndSendPlanCompletion).not.toHaveBeenCalled()
  await checkAndAutoCompletePlan('p1', new Date('2026-10-07Z'), 'REHAB')
  expect(checkAndSendPlanCompletion).toHaveBeenCalledTimes(1)
})
it('uses surgery date and does not complete empty schedules', async () => {
  plan.surgeryDate = new Date('2026-10-03Z')
  await checkAndAutoCompletePlan('p1', new Date('2026-10-07Z'), 'REHAB')
  expect(db.userPlan.updateMany).not.toHaveBeenCalled()
  plan.planExercises = []
  await checkAndAutoCompletePlan('p1', new Date('2026-10-20Z'), 'REHAB')
  expect(db.userPlan.updateMany).not.toHaveBeenCalled()
})
it('also completes and notifies when updating a pending check-in to completed', async () => {
  db.dailyCheckin.findFirst.mockResolvedValue({ id: 'd1', userPlanId: 'p1', planType: 'REHAB', scheduledDate: new Date('2026-10-07Z'), status: 'PENDING' })
  db.dailyCheckin.update.mockResolvedValue({ id: 'd1', status: 'COMPLETED' })
  const res = response()
  await updateCheckin({ params: { id: 'd1' }, user: { userId: 'u1' }, body: { status: 'COMPLETED' } } as any, res as any)
  expect(checkAndSendPlanCompletion).toHaveBeenCalledTimes(1)
})
