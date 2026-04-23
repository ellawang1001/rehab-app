import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import fitnessPlansRoutes from '../routes/fitness-plans.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/fitness-plans', fitnessPlansRoutes)

describe('FitnessPlan Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let fitnessTemplateId: string
  let rehabTemplateId: string
  let exerciseId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['fplan-user@test.com', 'fplan-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'fplan-user@test.com', passwordHash: 'fake', role: 'USER', languagePreference: 'ZH' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'fplan-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    // FITNESS 模板（用于生成健身计划）
    const fTemplate = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'FPlanFitnessTpl', nameEn: 'FP', rehabType: 'FITNESS',
        totalWeeks: 4, isActive: true,
      },
    })
    fitnessTemplateId = fTemplate.id

    // REHAB 模板（用于测试"非 FITNESS 模板"错误）
    const rTemplate = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'FPlanRehabTpl', nameEn: 'FR', rehabType: 'REHAB',
        totalWeeks: 4, isActive: true,
      },
    })
    rehabTemplateId = rTemplate.id

    const e = await prisma.exercise.create({
      data: {
        nameZh: 'FPlanExercise', nameEn: 'FPE',
        type: 'FITNESS', descriptionZh: 'd', descriptionEn: 'd',
      },
    })
    exerciseId = e.id

    // 给 FITNESS 模板挂一个动作
    await prisma.rehabTemplateExercise.create({
      data: {
        templateId: fitnessTemplateId, exerciseId,
        startWeek: 1, endWeek: 4,
        dailyFrequencyZh: '每周 3 次',
      },
    })
  })

  afterAll(async () => {
    await prisma.userPlanExercise.deleteMany({ where: { exerciseId } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.rehabTemplateExercise.deleteMany({
      where: { templateId: { in: [fitnessTemplateId, rehabTemplateId] } },
    })
    await prisma.exercise.deleteMany({ where: { id: exerciseId } })
    await prisma.rehabTemplate.deleteMany({
      where: { id: { in: [fitnessTemplateId, rehabTemplateId] } },
    })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
  })

  // Helper: 直接建一个 FITNESS 计划（不走 API）
  async function createPlan(opts: {
    uid?: string
    status?: 'ACTIVE' | 'COMPLETED'
    templateId?: string
  } = {}) {
    const { uid = userId, status = 'ACTIVE', templateId = fitnessTemplateId } = opts
    return prisma.userPlan.create({
      data: {
        userId: uid,
        templateId,
        planType: 'FITNESS',
        status,
        startDate: new Date(),
        expectedEndDate: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000), // 4 weeks
        userTimezone: 'Asia/Shanghai',
      },
    })
  }

  describe('权限校验', () => {
    it('GET 无 token 返回 401', async () => {
      const res = await request(app).get('/api/fitness-plans/')
      expect(res.status).toBe(401)
    })
  })

  describe('GET / (列表)', () => {
    it('只返回当前用户 ACTIVE 的 FITNESS 计划', async () => {
      await createPlan({ status: 'ACTIVE' })
      await createPlan({ status: 'COMPLETED' })

      const res = await request(app)
        .get('/api/fitness-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.plans.length).toBe(1)
      expect(res.body.plans[0].status).toBe('ACTIVE')
      expect(res.body.plans[0].planType).toBe('FITNESS')
    })

    it('不返回 REHAB 计划', async () => {
      // 创建一个 REHAB 计划
      await prisma.userPlan.create({
        data: {
          userId, templateId: rehabTemplateId, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(), expectedEndDate: new Date(),
        },
      })

      const res = await request(app)
        .get('/api/fitness-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans.length).toBe(0)
    })

    it('不返回别人的计划', async () => {
      await createPlan({ uid: otherId, status: 'ACTIVE' })

      const res = await request(app)
        .get('/api/fitness-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans.length).toBe(0)
    })
  })

  describe('GET /:id (详情)', () => {
    it('返回完整结构含 currentWeek/totalWeeks/exercisesByWeek', async () => {
      const plan = await createPlan()
      // 给它挂一个 exercise
      await prisma.userPlanExercise.create({
        data: {
          userPlanId: plan.id, planType: 'FITNESS', exerciseId,
          startWeek: 1, endWeek: 4, scheduledDays: [1, 3, 5],
        },
      })

      const res = await request(app)
        .get(`/api/fitness-plans/${plan.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.plan.id).toBe(plan.id)
      expect(typeof res.body.plan.currentWeek).toBe('number')
      expect(typeof res.body.plan.totalWeeks).toBe('number')
      expect(typeof res.body.plan.exercisesByWeek).toBe('object')
      expect(res.body.plan.planExercises.length).toBe(1)
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .get('/api/fitness-plans/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 403', async () => {
      const otherPlan = await createPlan({ uid: otherId })
      const res = await request(app)
        .get(`/api/fitness-plans/${otherPlan.id}`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(403)
    })

    it('非 FITNESS 计划（REHAB）返回 403', async () => {
      const rehabPlan = await prisma.userPlan.create({
        data: {
          userId, templateId: rehabTemplateId, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(), expectedEndDate: new Date(),
        },
      })

      const res = await request(app)
        .get(`/api/fitness-plans/${rehabPlan.id}`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(403)
    })
  })

  describe('PUT /:id/status', () => {
    it('应切换到 COMPLETED 并自动填 completedAt', async () => {
      const plan = await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .put(`/api/fitness-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'COMPLETED' })

      expect(res.status).toBe(200)
      expect(res.body.plan.status).toBe('COMPLETED')
      expect(res.body.plan.completedAt).not.toBeNull()
    })

    it('ABANDONED 应转为 COMPLETED', async () => {
      const plan = await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .put(`/api/fitness-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'ABANDONED' })

      expect(res.status).toBe(200)
      expect(res.body.plan.status).toBe('COMPLETED') // ABANDONED → COMPLETED
    })

    it('PAUSED 应转为 COMPLETED', async () => {
      const plan = await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .put(`/api/fitness-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'PAUSED' })

      expect(res.status).toBe(200)
      expect(res.body.plan.status).toBe('COMPLETED')
    })

    it('从 COMPLETED 切回 ACTIVE 应清 completedAt', async () => {
      const plan = await createPlan({ status: 'COMPLETED' })
      await prisma.userPlan.update({
        where: { id: plan.id },
        data: { completedAt: new Date() },
      })

      const res = await request(app)
        .put(`/api/fitness-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'ACTIVE' })

      expect(res.status).toBe(200)
      expect(res.body.plan.completedAt).toBeNull()
    })

    it('currentWeek 更新生效', async () => {
      const plan = await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .put(`/api/fitness-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ currentWeek: 3 })

      expect(res.status).toBe(200)
      expect(res.body.plan.currentWeek).toBe(3)
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .put('/api/fitness-plans/non-existent/status')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'COMPLETED' })
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404', async () => {
      const otherPlan = await createPlan({ uid: otherId })
      const res = await request(app)
        .put(`/api/fitness-plans/${otherPlan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'COMPLETED' })
      expect(res.status).toBe(404)
    })
  })

  describe('POST /generate', () => {
    it('应成功创建健身计划并建立 UserPlanExercise', async () => {
      const res = await request(app)
        .post('/api/fitness-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ templateId: fitnessTemplateId })

      expect(res.status).toBe(200)
      expect(res.body.plan.planType).toBe('FITNESS')
      expect(res.body.plan.templateId).toBe(fitnessTemplateId)
      expect(res.body.message).toBe('健身计划创建成功')

      // DB 里应该有 UserPlanExercise 记录
      const exCount = await prisma.userPlanExercise.count({
        where: { userPlanId: res.body.plan.id },
      })
      expect(exCount).toBeGreaterThanOrEqual(1)
    })

    it('缺 templateId 返回 400', async () => {
      const res = await request(app)
        .post('/api/fitness-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({})
      expect(res.status).toBe(400)
    })

    it('templateId 不存在返回 404', async () => {
      const res = await request(app)
        .post('/api/fitness-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ templateId: 'non-existent' })
      expect(res.status).toBe(404)
    })

    it('用 REHAB 模板生成返回 400', async () => {
      const res = await request(app)
        .post('/api/fitness-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ templateId: rehabTemplateId })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('这不是一个健身计划模板')
    })

    it('已有同模板 ACTIVE 计划时返回 409', async () => {
      // 先创建一个 ACTIVE 计划
      await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .post('/api/fitness-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ templateId: fitnessTemplateId })

      expect(res.status).toBe(409)
      expect(res.body.error).toBe('DUPLICATE_FITNESS_PLAN')
    })

    it('startDate 为过去日期返回 400', async () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
        .toISOString().split('T')[0]
      const res = await request(app)
        .post('/api/fitness-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ templateId: fitnessTemplateId, startDate: yesterday })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('开始日期不能在过去')
    })
  })
})
