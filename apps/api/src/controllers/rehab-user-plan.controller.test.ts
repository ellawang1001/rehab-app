import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import rehabPlansRoutes from '../routes/rehab-plans.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/rehab-plans', rehabPlansRoutes)

describe('RehabUserPlan Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let rehabTemplateId: string
  let fitnessTemplateId: string
  let exerciseId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['rup-user@test.com', 'rup-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'rup-user@test.com', passwordHash: 'fake', role: 'USER', languagePreference: 'ZH' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'rup-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    // REHAB 模板
    const rTemplate = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'RupRehabTpl', nameEn: 'RR', rehabType: 'REHAB',
        totalWeeks: 12, isActive: true,
      },
    })
    rehabTemplateId = rTemplate.id

    // FITNESS 模板（仅用于错误验证场景，实际上本 controller 不管它）
    const fTemplate = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'RupFitnessTpl', nameEn: 'RF', rehabType: 'FITNESS',
        totalWeeks: 4, isActive: true,
      },
    })
    fitnessTemplateId = fTemplate.id

    const e = await prisma.exercise.create({
      data: {
        nameZh: 'RupExercise', nameEn: 'RE', type: 'REHAB',
        descriptionZh: 'd', descriptionEn: 'd',
      },
    })
    exerciseId = e.id

    // 给 REHAB 模板挂一个动作（让 generate 能复制）
    await prisma.rehabTemplateExercise.create({
      data: {
        templateId: rehabTemplateId, exerciseId,
        startWeek: 1, endWeek: 12,
        dailyFrequencyZh: '每周 3 次',
      },
    })
  })

  afterAll(async () => {
    await prisma.userPlanExercise.deleteMany({ where: { exerciseId } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.rehabTemplateExercise.deleteMany({
      where: { templateId: { in: [rehabTemplateId, fitnessTemplateId] } },
    })
    await prisma.exercise.deleteMany({ where: { id: exerciseId } })
    await prisma.rehabTemplate.deleteMany({
      where: { id: { in: [rehabTemplateId, fitnessTemplateId] } },
    })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
  })

  async function createPlan(opts: {
    uid?: string
    status?: 'ACTIVE' | 'COMPLETED'
    templateId?: string
  } = {}) {
    const { uid = userId, status = 'ACTIVE', templateId = rehabTemplateId } = opts
    return prisma.userPlan.create({
      data: {
        userId: uid, templateId, planType: 'REHAB', status,
        startDate: new Date(),
        expectedEndDate: new Date(Date.now() + 12 * 7 * 24 * 60 * 60 * 1000),
        userTimezone: 'Asia/Shanghai',
        surgeryDate: new Date(),
      },
    })
  }

  describe('权限校验', () => {
    it('GET / 无 token 返回 401', async () => {
      const res = await request(app).get('/api/rehab-plans/')
      expect(res.status).toBe(401)
    })
  })

  describe('POST /generate', () => {
    it('应成功生成康复计划', async () => {
      const surgeryDate = new Date().toISOString().split('T')[0]

      const res = await request(app)
        .post('/api/rehab-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ surgeryDate, templateId: rehabTemplateId })

      expect(res.status).toBe(200)
      expect(res.body.plan.planType).toBe('REHAB')
      expect(res.body.plan.templateId).toBe(rehabTemplateId)
      expect(res.body.plan.status).toBe('ACTIVE')

      // DB 里应该有 UserPlanExercise 复制
      const exCount = await prisma.userPlanExercise.count({
        where: { userPlanId: res.body.plan.id },
      })
      expect(exCount).toBeGreaterThanOrEqual(1)
    })

    it('缺 surgeryDate 返回 400', async () => {
      const res = await request(app)
        .post('/api/rehab-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ templateId: rehabTemplateId })
      expect(res.status).toBe(400)
    })

    it('缺 templateId 返回 400', async () => {
      const res = await request(app)
        .post('/api/rehab-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ surgeryDate: new Date().toISOString().split('T')[0] })
      expect(res.status).toBe(400)
    })

    it('模板不存在返回 404', async () => {
      const res = await request(app)
        .post('/api/rehab-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          surgeryDate: new Date().toISOString().split('T')[0],
          templateId: 'non-existent',
        })
      expect(res.status).toBe(404)
    })

    it('手术日期过早（今天 > surgeryDate + maxEndWeek*7）返回 400', async () => {
      // 模板 maxEndWeek 是 12（来自 rehabTemplateExercise 的 endWeek），
      // 所以 surgeryDate 必须在今天前 12 周内。用 13 周前的日期应超期。
      const surgeryDate = new Date()
      surgeryDate.setDate(surgeryDate.getDate() - 13 * 7)

      const res = await request(app)
        .post('/api/rehab-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          surgeryDate: surgeryDate.toISOString().split('T')[0],
          templateId: rehabTemplateId,
        })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('SURGERY_DATE_TOO_EARLY')
      expect(res.body.details).toBeDefined()
    })

    it('已有同模板 ACTIVE 计划时返回 400 + DUPLICATE_REHAB_PLAN', async () => {
      await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .post('/api/rehab-plans/generate')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          surgeryDate: new Date().toISOString().split('T')[0],
          templateId: rehabTemplateId,
        })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('DUPLICATE_REHAB_PLAN')
    })
  })

  describe('GET / (列表)', () => {
    it('仅返回当前用户的 ACTIVE REHAB 计划（COMPLETED 不返）', async () => {
      await createPlan({ status: 'ACTIVE' })
      await createPlan({ status: 'COMPLETED' })

      const res = await request(app)
        .get('/api/rehab-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      // 只看 ACTIVE，所以是 1 条
      expect(res.body.plans.length).toBe(1)
      expect(res.body.plans[0].status).toBe('ACTIVE')
    })

    it('不返回 FITNESS 计划', async () => {
      await prisma.userPlan.create({
        data: {
          userId, templateId: fitnessTemplateId, planType: 'FITNESS', status: 'ACTIVE',
          startDate: new Date(), expectedEndDate: new Date(),
        },
      })

      const res = await request(app)
        .get('/api/rehab-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans.length).toBe(0)
    })

    it('不串别人', async () => {
      await createPlan({ uid: otherId })

      const res = await request(app)
        .get('/api/rehab-plans/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.plans.length).toBe(0)
    })
  })

  describe('GET /:id (详情)', () => {
    it('返回完整结构含 template + planExercises + currentWeek + exercisesByWeek', async () => {
      const plan = await createPlan()
      await prisma.userPlanExercise.create({
        data: {
          userPlanId: plan.id, planType: 'REHAB', exerciseId,
          startWeek: 1, endWeek: 12, scheduledDays: [1, 3, 5],
        },
      })

      const res = await request(app)
        .get(`/api/rehab-plans/${plan.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.plan.id).toBe(plan.id)
      expect(res.body.plan.planType).toBe('REHAB')
      expect(typeof res.body.plan.currentWeek).toBe('number')
      expect(typeof res.body.plan.exercisesByWeek).toBe('object')
      expect(res.body.plan.planExercises.length).toBe(1)
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404（用 findFirst 隔离，不暴露存在性）', async () => {
      const otherPlan = await createPlan({ uid: otherId })
      const res = await request(app)
        .get(`/api/rehab-plans/${otherPlan.id}`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('PUT /:id/status', () => {
    it('切 COMPLETED 自动填 completedAt', async () => {
      const plan = await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .put(`/api/rehab-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'COMPLETED' })

      expect(res.status).toBe(200)
      expect(res.body.plan.status).toBe('COMPLETED')
      expect(res.body.plan.completedAt).not.toBeNull()
    })

    it('ABANDONED 转为 COMPLETED', async () => {
      const plan = await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .put(`/api/rehab-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'ABANDONED' })

      expect(res.body.plan.status).toBe('COMPLETED')
    })

    it('PAUSED 转为 COMPLETED', async () => {
      const plan = await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .put(`/api/rehab-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'PAUSED' })

      expect(res.body.plan.status).toBe('COMPLETED')
    })

    it('从 COMPLETED 切回 ACTIVE 应清 completedAt', async () => {
      const plan = await createPlan({ status: 'COMPLETED' })
      await prisma.userPlan.update({
        where: { id: plan.id },
        data: { completedAt: new Date() },
      })

      const res = await request(app)
        .put(`/api/rehab-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'ACTIVE' })

      expect(res.body.plan.completedAt).toBeNull()
    })

    it('currentWeek 更新生效', async () => {
      const plan = await createPlan({ status: 'ACTIVE' })

      const res = await request(app)
        .put(`/api/rehab-plans/${plan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ currentWeek: 5 })

      expect(res.body.plan.currentWeek).toBe(5)
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .put('/api/rehab-plans/non-existent/status')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'COMPLETED' })
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404', async () => {
      const otherPlan = await createPlan({ uid: otherId })
      const res = await request(app)
        .put(`/api/rehab-plans/${otherPlan.id}/status`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'COMPLETED' })
      expect(res.status).toBe(404)
    })
  })
})
