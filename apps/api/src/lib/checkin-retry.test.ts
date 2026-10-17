import { beforeEach, expect, it, vi } from 'vitest'
const db = vi.hoisted(() => ({ userPlan: { findFirst: vi.fn(), findUnique: vi.fn() }, dailyCheckin: { create: vi.fn(), findUnique: vi.fn() } }))
vi.mock('./prisma.js', () => ({ prisma: db }))
// No scheduler/mail work is run in this check-in-only suite.
vi.mock('./scheduler.js', () => ({ checkAndSendPlanCompletion: vi.fn() }))
import { createCheckin } from '../controllers/checkin-history.controller.js'
const existing = { id: 'r1', status: 'COMPLETED', notes: 'original' }
beforeEach(() => {
  vi.resetAllMocks()
  db.userPlan.findFirst.mockResolvedValue({ id: 'p1' })
  db.userPlan.findUnique.mockResolvedValue({ id: 'p1', status: 'COMPLETED' })
})
async function submit(status = 'COMPLETED') {
  const res: any = { status: vi.fn().mockReturnThis(), json: vi.fn() }
  await createCheckin({ user: { userId: 'u1' }, body: { planId: 'p1', planType: 'REHAB', scheduledDate: '2026-10-17', status, notes: 'retry' } } as any, res)
  return res
}
it('returns the original successful record after a lost response and retry', async () => {
  db.dailyCheckin.create.mockResolvedValueOnce(existing).mockRejectedValueOnce({ code: 'P2002' })
  db.dailyCheckin.findUnique.mockResolvedValue(existing)
  expect((await submit()).status).toHaveBeenCalledWith(201)
  const retry = await submit()
  expect(retry.status).toHaveBeenCalledWith(200)
  expect(retry.json).toHaveBeenCalledWith(expect.objectContaining({ checkin: existing }))
  expect(db.dailyCheckin.findUnique).toHaveBeenCalledWith({ where: { userId_userPlanId_scheduledDate: { userId: 'u1', userPlanId: 'p1', scheduledDate: new Date('2026-10-17') } } })
})
it('does not silently replace a different existing status', async () => {
  db.dailyCheckin.create.mockRejectedValue({ code: 'P2002' })
  db.dailyCheckin.findUnique.mockResolvedValue({ ...existing, status: 'SKIPPED' })
  expect((await submit()).status).toHaveBeenCalledWith(409)
})
it('checks plan ownership before handling a duplicate', async () => {
  db.userPlan.findFirst.mockResolvedValue(null)
  expect((await submit()).status).toHaveBeenCalledWith(404)
  expect(db.dailyCheckin.create).not.toHaveBeenCalled()
})
