import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import userPlansRoutes from '../routes/user-plans.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/user-plans', userPlansRoutes)

describe('UserPlan Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let templateId: string
  let exerciseId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['uplan-user@test.com', 'uplan-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'uplan-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'uplan-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'UPlanTpl', nameEn: 'UPlanTpl', rehabType: 'REHAB', totalWeeks: 12,
        bodyPart: 'knee',
      },
    })
    templateId = template.id

    const exercise = await prisma.exercise.create({
      data: {
        nameZh: 'UPlanExercise', nameEn: 'UPlanExercise',
        type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd',
      },
    })
    exerciseId = exercise.id
  })

  afterAll(async () => {
    await prisma.userPlanExercise.deleteMany({ where: { exerciseId } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.exercise.deleteMany({ where: { id: exerciseId } })
    await prisma.rehabTemplate.deleteMany({ where: { id: templateId } })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
  })

  // helper: 创建计划，可附带 planExercises
  async function createPlan(opts: {
    uid?: string
    status?: 'ACTIVE' | 'COMPLETED'
    planType?: 'REHAB' | 'FITNESS'
    withExercises?: boolean
  } = {}) {
    const { uid = userId, status = 'ACTIVE', planType = 'REHAB', withExercises = false } = opts
    const plan = await prisma.userPlan.create({
      data: {
        userId: uid,
        templateId,
        planType,
        status,
        startDate: new Date('2026-01-01'),
        expectedEndDate: new Date('2026-04-01'),
        completedAt: status === 'COMPLETED' ? new Date('2026-04-01') : null,
        userTimezone: 'Asia/Shanghai',
      },
    })
    if (withExercises) {
      await prisma.userPlanExercise.create({
        data: {
          userPlanId: plan.id,
          planType,
          exerciseId,
          startWeek: 1,
          endWeek: 12,
          scheduledDays: [1, 3, 5], // 周一三五
          sortOrder: 0,
          isActive: true,
        },
      })
    }
    return plan
  }

  describe('权限校验', () => {
    it('GET / 无 token 返回 401', async () => {
      const res = await request(app).get('/api/user-plans/')
      expect(res.status).toBe(401)
    })
  })

  describe('GET / (列表)', () => {
    it('返回当前用户的全部计划', async () => {
      await createPlan({ status: 'ACTIVE', planType: 'REHAB' })
      await createPlan({ status: 'COMPLETED', planType: 'FITNESS' })

      const res = await request(app)
        .get('/api/user-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.plans.length).toBe(2)
    })

    it('status=ACTIVE 筛选生效', async () => {
      await createPlan({ status: 'ACTIVE' })
      await createPlan({ status: 'COMPLETED' })

      const res = await request(app)
        .get('/api/user-plans/')
        .query({ status: 'ACTIVE' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans.length).toBe(1)
      expect(res.body.plans[0].status).toBe('ACTIVE')
    })

    it('planType=REHAB 筛选生效', async () => {
      await createPlan({ planType: 'REHAB' })
      await createPlan({ planType: 'FITNESS' })

      const res = await request(app)
        .get('/api/user-plans/')
        .query({ planType: 'REHAB' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans.length).toBe(1)
      expect(res.body.plans[0].planType).toBe('REHAB')
    })

    it('status=all 等价于无筛选', async () => {
      await createPlan({ status: 'ACTIVE' })
      await createPlan({ status: 'COMPLETED' })

      const res = await request(app)
        .get('/api/user-plans/')
        .query({ status: 'all' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans.length).toBe(2)
    })

    it('排序：ACTIVE 在 COMPLETED 之前', async () => {
      await createPlan({ status: 'COMPLETED' })
      await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .get('/api/user-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans[0].status).toBe('ACTIVE')
      expect(res.body.plans[1].status).toBe('COMPLETED')
    })

    it('不返回别人的计划', async () => {
      await createPlan({ uid: otherId })

      const res = await request(app)
        .get('/api/user-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans.length).toBe(0)
    })
  })

  describe('GET /:id (详情)', () => {
    it('返回计划详情含 template + currentWeek + exercisesByWeek', async () => {
      const plan = await createPlan({ withExercises: true })

      const res = await request(app)
        .get(`/api/user-plans/${plan.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.plan.id).toBe(plan.id)
      expect(res.body.plan.template.nameZh).toBe('UPlanTpl')
      expect(typeof res.body.plan.currentWeek).toBe('number')
      expect(typeof res.body.plan.exercisesByWeek).toBe('object')
    })

    it('exercisesByWeek 按周和天组织（scheduledDays 模式）', async () => {
      const plan = await createPlan({ withExercises: true })

      const res = await request(app)
        .get(`/api/user-plans/${plan.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      // scheduledDays = [1,3,5]，每周应有 3 天
      const week1 = res.body.plan.exercisesByWeek.week1
      expect(week1).toBeDefined()
      // 至少应有 3 天的安排
      expect(Object.keys(week1).length).toBeGreaterThanOrEqual(3)
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .get('/api/user-plans/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404（隔离）', async () => {
      const otherPlan = await createPlan({ uid: otherId })
      const res = await request(app)
        .get(`/api/user-plans/${otherPlan.id}`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('GET /:id/today', () => {
    it('返回今天的训练数据结构', async () => {
      const plan = await createPlan({ withExercises: true })

      const res = await request(app)
        .get(`/api/user-plans/${plan.id}/today`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body).toHaveProperty('date')
      expect(res.body).toHaveProperty('week')
      expect(res.body).toHaveProperty('dayOfWeek')
      expect(res.body).toHaveProperty('exercises')
      expect(Array.isArray(res.body.exercises)).toBe(true)
      expect(res.body.template.nameZh).toBe('UPlanTpl')
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .get('/api/user-plans/non-existent/today')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404', async () => {
      const otherPlan = await createPlan({ uid: otherId })
      const res = await request(app)
        .get(`/api/user-plans/${otherPlan.id}/today`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })
})
