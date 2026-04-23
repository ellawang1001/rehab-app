import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import checkinsRoutes from '../routes/checkins.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/user/checkins', checkinsRoutes)

describe('CheckinStats Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let templateId: string
  let planId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['stats-user@test.com', 'stats-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'stats-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'stats-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'StatsTpl',
        nameEn: 'StatsTpl',
        rehabType: 'REHAB',
        totalWeeks: 12,
      },
    })
    templateId = template.id
  })

  afterAll(async () => {
    await prisma.dailyCheckin.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.rehabTemplate.deleteMany({ where: { id: templateId } })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await prisma.dailyCheckin.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })

    // 创建一个公用的 ACTIVE 计划
    const plan = await prisma.userPlan.create({
      data: {
        userId,
        templateId,
        planType: 'REHAB',
        status: 'ACTIVE',
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 天前
        expectedEndDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 天后
      },
    })
    planId = plan.id
  })

  describe('权限校验', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app).get('/api/user/checkins/stats')
      expect(res.status).toBe(401)
    })
  })

  describe('GET /stats', () => {
    it('无打卡数据时所有计数为 0，返回完整结构', async () => {
      const res = await request(app)
        .get('/api/user/checkins/stats')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const s = res.body.stats
      expect(s.totalCheckins).toBe(0)
      expect(s.completedCheckins).toBe(0)
      expect(s.skippedCheckins).toBe(0)
      expect(s.streak).toBe(0)
      expect(s.longestStreak).toBe(0)
      expect(s.completionRate).toBeGreaterThanOrEqual(0)
      expect(Array.isArray(s.weeklyCompletionRates)).toBe(true)
      expect(s.weeklyCompletionRates.length).toBe(8) // 近 8 周
    })

    it('weeklyCompletionRates 每项含 week 和 rate 字段', async () => {
      const res = await request(app)
        .get('/api/user/checkins/stats')
        .set('Authorization', `Bearer ${userToken}`)

      res.body.stats.weeklyCompletionRates.forEach((w: any) => {
        expect(w).toHaveProperty('week')
        expect(w).toHaveProperty('rate')
        expect(typeof w.rate).toBe('number')
      })
    })

    it('应统计 completed 数量', async () => {
      // 创建 3 条已完成的打卡
      const today = new Date()
      for (let i = 0; i < 3; i++) {
        const d = new Date(today)
        d.setDate(d.getDate() - i)
        await prisma.dailyCheckin.create({
          data: {
            userId, planType: 'REHAB', userPlanId: planId,
            scheduledDate: d, checkinDate: d, status: 'COMPLETED',
          },
        })
      }

      const res = await request(app)
        .get('/api/user/checkins/stats')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.stats.completedCheckins).toBe(3)
      expect(res.body.stats.totalCheckins).toBe(3)
    })

    it('应统计 skipped 数量', async () => {
      const today = new Date()
      for (let i = 0; i < 2; i++) {
        const d = new Date(today)
        d.setDate(d.getDate() - i)
        await prisma.dailyCheckin.create({
          data: {
            userId, planType: 'REHAB', userPlanId: planId,
            scheduledDate: d, status: 'SKIPPED',
          },
        })
      }

      const res = await request(app)
        .get('/api/user/checkins/stats')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.stats.skippedCheckins).toBe(2)
      expect(res.body.stats.completedCheckins).toBe(0)
    })

    it('streak: 今天打了 + 昨天打了 → streak >= 2', async () => {
      const today = new Date()
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)

      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: today, checkinDate: today, status: 'COMPLETED',
        },
      })
      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: yesterday, checkinDate: yesterday, status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/stats')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.stats.streak).toBeGreaterThanOrEqual(2)
      expect(res.body.stats.longestStreak).toBeGreaterThanOrEqual(2)
    })

    it('streak: 中间断了 → streak 重置', async () => {
      const today = new Date()
      const threeDaysAgo = new Date(today)
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)

      // 今天 + 3 天前打卡，中间断 1 天
      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: today, checkinDate: today, status: 'COMPLETED',
        },
      })
      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: threeDaysAgo, checkinDate: threeDaysAgo, status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/stats')
        .set('Authorization', `Bearer ${userToken}`)

      // 仅今天连续，streak=1
      expect(res.body.stats.streak).toBe(1)
    })

    it('planId 筛选时只统计该计划的数据', async () => {
      // 创建第二个计划
      const otherPlan = await prisma.userPlan.create({
        data: {
          userId, templateId, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(),
          expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      })

      // 给第一个计划 2 个完成
      for (let i = 0; i < 2; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        await prisma.dailyCheckin.create({
          data: {
            userId, planType: 'REHAB', userPlanId: planId,
            scheduledDate: d, checkinDate: d, status: 'COMPLETED',
          },
        })
      }
      // 给第二个计划 5 个完成
      for (let i = 0; i < 5; i++) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        await prisma.dailyCheckin.create({
          data: {
            userId, planType: 'REHAB', userPlanId: otherPlan.id,
            scheduledDate: d, checkinDate: d, status: 'COMPLETED',
          },
        })
      }

      // 默认（无 planId）应统计全部
      const all = await request(app)
        .get('/api/user/checkins/stats')
        .set('Authorization', `Bearer ${userToken}`)
      expect(all.body.stats.completedCheckins).toBe(7)

      // 加 planId 应只统计第一个计划
      const filtered = await request(app)
        .get('/api/user/checkins/stats')
        .query({ planId, planType: 'REHAB' })
        .set('Authorization', `Bearer ${userToken}`)
      expect(filtered.body.stats.completedCheckins).toBe(2)
    })

    it('startDate/endDate 筛选生效（用 UTC 0:00 边界）', async () => {
      // 创建过去 10 天每天一个打卡，统一用 UTC 0:00 避免时区边界问题
      const todayUtc = new Date()
      todayUtc.setUTCHours(0, 0, 0, 0)
      for (let i = 0; i < 10; i++) {
        const d = new Date(todayUtc)
        d.setUTCDate(d.getUTCDate() - i)
        await prisma.dailyCheckin.create({
          data: {
            userId, planType: 'REHAB', userPlanId: planId,
            scheduledDate: d, checkinDate: d, status: 'COMPLETED',
          },
        })
      }

      // 仅查 [today-2, today]，应该是 3 条
      const start = new Date(todayUtc)
      start.setUTCDate(start.getUTCDate() - 2)
      const res = await request(app)
        .get('/api/user/checkins/stats')
        .query({
          startDate: start.toISOString().split('T')[0],
          endDate: todayUtc.toISOString().split('T')[0],
        })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.stats.completedCheckins).toBe(3)
    })

    it('不应统计别人的打卡', async () => {
      // 别人创建 5 条打卡
      const otherPlan = await prisma.userPlan.create({
        data: {
          userId: otherId, templateId, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(),
          expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      })
      for (let i = 0; i < 5; i++) {
        await prisma.dailyCheckin.create({
          data: {
            userId: otherId, planType: 'REHAB', userPlanId: otherPlan.id,
            scheduledDate: new Date(), checkinDate: new Date(),
            status: 'COMPLETED',
          },
        })
      }

      const res = await request(app)
        .get('/api/user/checkins/stats')
        .set('Authorization', `Bearer ${userToken}`)

      // 当前用户没有打卡
      expect(res.body.stats.completedCheckins).toBe(0)
    })
  })
})
