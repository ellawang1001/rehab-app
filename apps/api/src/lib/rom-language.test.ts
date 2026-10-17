import { beforeEach, expect, it, vi } from 'vitest'
const db = vi.hoisted(() => ({
  userPlan: { findFirst: vi.fn() },
  userRomMeasurement: { findMany: vi.fn() },
}))
vi.mock('./prisma.js', () => ({ prisma: db }))
import { getRomCompareData } from '../controllers/rom-measurement.controller.js'

beforeEach(() => {
  vi.resetAllMocks()
  db.userPlan.findFirst.mockResolvedValue({
    user: { languagePreference: 'ZH' },
    template: { standardImageZh: '/zh.png', standardImageEn: '/en.png' },
  })
  db.userRomMeasurement.findMany.mockResolvedValue([])
})

async function compare(language?: string) {
  const res: any = { status: vi.fn().mockReturnThis(), json: vi.fn() }
  await getRomCompareData({ user: { userId: 'u1' }, query: { userPlanId: 'p1', language } } as any, res)
  return res
}

it('uses English for a Chinese-preference account when requested by the overseas client', async () => {
  const res = await compare('en')
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ standardImage: '/en.png' }) }))
  expect(db.userPlan.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'p1', userId: 'u1' } }))
})

it('preserves account preference for older clients', async () => {
  expect((await compare()).json).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ standardImage: '/zh.png' }) }))
})

it('does not fall back to a Chinese image when the English image is absent', async () => {
  db.userPlan.findFirst.mockResolvedValue({ user: { languagePreference: 'ZH' }, template: { standardImageZh: '/zh.png', standardImageEn: null } })
  expect((await compare('en')).json).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ standardImage: null }) }))
})
