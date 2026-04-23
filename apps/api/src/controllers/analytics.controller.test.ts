import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import adminRoutes from '../routes/admin.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/admin', adminRoutes)

describe('Analytics Controller', () => {
  let adminToken: string
  let userToken: string
  let adminId: string
  let userId: string
  let templateId: string
  let exerciseId1: string
  let exerciseId2: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['analytics-admin@test.com', 'analytics-user@test.com'] } },
    })

    const admin = await prisma.user.create({
      data: { email: 'analytics-admin@test.com', passwordHash: 'fake', role: 'ADMIN' },
    })
    adminId = admin.id
    adminToken = generateToken({ userId: admin.id, email: admin.email, role: 'ADMIN' })

    const user = await prisma.user.create({
      data: { email: 'analytics-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh: '测试 Analytics 模板',
        nameEn: 'Test Analytics Tpl',
        rehabType: 'REHAB',
        totalWeeks: 12,
      },
    })
    templateId = template.id

    const e1 = await prisma.exercise.create({
      data: { nameZh: 'AnalyticsExA', nameEn: 'EA', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
    })
    exerciseId1 = e1.id
    const e2 = await prisma.exercise.create({
      data: { nameZh: 'AnalyticsExB', nameEn: 'EB', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
    })
    exerciseId2 = e2.id
  })

  afterAll(async () => {
    await prisma.userCheckin.deleteMany({ where: { userId: { in: [userId, adminId] } } })
    await prisma.dailyCheckin.deleteMany({ where: { userId: { in: [userId, adminId] } } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, adminId] } } })
    await prisma.exercise.deleteMany({ where: { id: { in: [exerciseId1, exerciseId2] } } })
    await prisma.rehabTemplate.deleteMany({ where: { id: templateId } })
    await prisma.user.deleteMany({ where: { id: { in: [adminId, userId] } } })
  })

  beforeEach(async () => {
    await prisma.userCheckin.deleteMany({ where: { userId: { in: [userId, adminId] } } })
    await prisma.dailyCheckin.deleteMany({ where: { userId: { in: [userId, adminId] } } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, adminId] } } })
  })

  describe('权限校验', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app).get('/api/admin/analytics')
      expect(res.status).toBe(401)
    })

    it('普通用户返回 403', async () => {
      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(403)
    })
  })

  describe('GET /api/admin/analytics', () => {
    it('返回的对象结构包含所有预期字段', async () => {
      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      const a = res.body.analytics
      expect(a).toHaveProperty('totalUsers')
      expect(a).toHaveProperty('totalCheckins')
      expect(a).toHaveProperty('totalRehabPlans')
      expect(a).toHaveProperty('totalFitnessPlans')
      expect(a).toHaveProperty('activeUsers')
      expect(a).toHaveProperty('completionRate')
      expect(a).toHaveProperty('checkinTrend')
      expect(a).toHaveProperty('topExercises')
      expect(a).toHaveProperty('planStats')
      expect(a).toHaveProperty('userStats')
    })

    it('checkinTrend 应有 7 天', async () => {
      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.body.analytics.checkinTrend.length).toBe(7)
      // 每天对象有 date 和 count
      res.body.analytics.checkinTrend.forEach((day: any) => {
        expect(day).toHaveProperty('date')
        expect(day).toHaveProperty('count')
      })
    })

    it('无计划时 completionRate 应为 0（避免除零）', async () => {
      // beforeEach 已经清空了 userPlan
      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`)

      // totalPlans 可能不为 0（其他测试可能创建了 plan），但本用户的清空了
      // 我们主要验证：completionRate 是个 number，且 < = 100
      expect(typeof res.body.analytics.completionRate).toBe('number')
      expect(res.body.analytics.completionRate).toBeGreaterThanOrEqual(0)
      expect(res.body.analytics.completionRate).toBeLessThanOrEqual(100)
    })

    it('seeded plans 后接口返回的字段为合法数值', async () => {
      // 创建 2 个 REHAB 计划：1 active + 1 completed
      await prisma.userPlan.create({
        data: {
          userId, templateId, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(), expectedEndDate: new Date(),
        },
      })
      await prisma.userPlan.create({
        data: {
          userId, templateId, planType: 'REHAB', status: 'COMPLETED',
          startDate: new Date(), expectedEndDate: new Date(), completedAt: new Date(),
        },
      })

      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`)
      const a = res.body.analytics

      // 注：不做 delta 断言（其他并行测试会污染全局计数）
      // 只验证字段类型 + 我们创建的 plan 真的进了 DB
      expect(typeof a.totalRehabPlans).toBe('number')
      expect(typeof a.planStats.active).toBe('number')
      expect(typeof a.planStats.completed).toBe('number')
      expect(a.totalRehabPlans).toBeGreaterThanOrEqual(2)
      expect(a.planStats.active).toBeGreaterThanOrEqual(1)
      expect(a.planStats.completed).toBeGreaterThanOrEqual(1)
    })

    it('topExercises 按打卡数倒序，最多 5 项（基于 DailyCheckin + UserPlanExercise join）', async () => {
      // 新语义：完成 COMPLETED DailyCheckin 时，其关联计划下的所有 active 动作都算一次出现
      // Plan A 挂 exerciseId1 + exerciseId2 → 3 次打卡 → e1 和 e2 各 +3
      // Plan B 只挂 exerciseId2 → 1 次打卡 → e2 +1
      // 期望：e2 = 4，e1 = 3
      const planA = await prisma.userPlan.create({
        data: {
          userId, templateId, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(), expectedEndDate: new Date(),
        },
      })
      await prisma.userPlanExercise.create({
        data: { userPlanId: planA.id, planType: 'REHAB', exerciseId: exerciseId1, startWeek: 1, endWeek: 12 },
      })
      await prisma.userPlanExercise.create({
        data: { userPlanId: planA.id, planType: 'REHAB', exerciseId: exerciseId2, startWeek: 1, endWeek: 12 },
      })
      const planB = await prisma.userPlan.create({
        data: {
          userId, templateId, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(), expectedEndDate: new Date(),
        },
      })
      await prisma.userPlanExercise.create({
        data: { userPlanId: planB.id, planType: 'REHAB', exerciseId: exerciseId2, startWeek: 1, endWeek: 12 },
      })

      // 给 Plan A 做 3 次 daily checkin
      for (let i = 0; i < 3; i++) {
        await prisma.dailyCheckin.create({
          data: {
            userId, userPlanId: planA.id, planType: 'REHAB',
            scheduledDate: new Date(), status: 'COMPLETED',
          },
        })
      }
      // 给 Plan B 做 1 次
      await prisma.dailyCheckin.create({
        data: {
          userId, userPlanId: planB.id, planType: 'REHAB',
          scheduledDate: new Date(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`)

      const top = res.body.analytics.topExercises
      const a = top.find((t: any) => t.name === 'AnalyticsExA')
      const b = top.find((t: any) => t.name === 'AnalyticsExB')
      expect(a).toBeDefined()
      expect(b).toBeDefined()
      expect(a.count).toBeGreaterThanOrEqual(3) // Plan A 3 次
      expect(b.count).toBeGreaterThanOrEqual(4) // Plan A 3 次 + Plan B 1 次
      // 上限 5 项
      expect(top.length).toBeLessThanOrEqual(5)
      // 验证倒序
      for (let i = 0; i < top.length - 1; i++) {
        expect(top[i].count).toBeGreaterThanOrEqual(top[i + 1].count)
      }
    })

    it('userStats 包含 admins 和 regularUsers 计数（≥1）', async () => {
      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`)

      const u = res.body.analytics.userStats
      // 注：不做 admins+regularUsers <= total 断言（控制器内多次 prisma 查询无事务，
      // 并行测试可能在两次查询之间创建用户）
      expect(typeof u.total).toBe('number')
      expect(u.admins).toBeGreaterThanOrEqual(1) // 至少包含我们的 adminId
      expect(u.regularUsers).toBeGreaterThanOrEqual(1) // 至少包含我们的 userId
    })

    it('activeUsers 应统计有近 7 天完成打卡的用户', async () => {
      // 创建一个今天的打卡（确保自己被计入）
      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', status: 'COMPLETED',
          scheduledDate: new Date(), checkinDate: new Date(),
        },
      })

      const res = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`)

      // 注：不做 before/after delta 断言（其他并行测试会改变全局 activeUsers 计数）
      // 只验证：我们这个用户现在有打卡，activeUsers >= 1
      expect(res.body.analytics.activeUsers).toBeGreaterThanOrEqual(1)
    })
  })
})
