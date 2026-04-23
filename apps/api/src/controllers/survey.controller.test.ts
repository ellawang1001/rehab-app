import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import surveyRoutes from '../routes/survey.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/user/surveys', surveyRoutes)

describe('Survey Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let templateId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['survey-user@test.com', 'survey-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'survey-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'survey-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh: '测试 Survey 模板',
        nameEn: 'Test Survey Tpl',
        rehabType: 'REHAB',
        totalWeeks: 12,
      },
    })
    templateId = template.id
  })

  afterAll(async () => {
    await prisma.userBaselineSurvey.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userFinalSurvey.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userPlan.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.rehabTemplate.deleteMany({ where: { id: templateId } })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await prisma.userBaselineSurvey.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userFinalSurvey.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userPlan.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
  })

  async function createPlan(uid: string) {
    return prisma.userPlan.create({
      data: {
        userId: uid,
        templateId,
        planType: 'REHAB',
        status: 'ACTIVE',
        startDate: new Date('2026-01-01'),
        expectedEndDate: new Date('2026-04-01'),
      },
    })
  }

  function baselineData(userPlanId: string, overrides: Record<string, any> = {}) {
    return {
      userPlanId,
      age: 30,
      gender: 'M',
      surgeryType: 'ACL',
      surgeryDate: '2026-01-01',
      weeksPostop: 4,
      city: '北京',
      confidenceT0: 5,
      worryT0: 5,
      difficultyT0: 5,
      maxBarrierMulti: ['time'],
      weeklyVisits: 2,
      costPerVisit: 200,
      insuranceRate: 50,
      travelTime: 30,
      transportCost: 20,
      needLeave: false,
      ...overrides,
    }
  }

  function finalData(userPlanId: string, overrides: Record<string, any> = {}) {
    return {
      userPlanId,
      vasPainT1: 2,
      improvementLevel: 'much_better',
      confidenceT1: 8,
      worryT1: 2,
      difficultyT1: 3,
      // SUS：全 3 表示中性回答 → 总分应为 50
      susQ1: 3,
      susQ2: 3,
      susQ3: 3,
      susQ4: 3,
      susQ5: 3,
      susQ6: 3,
      susQ7: 3,
      susQ8: 3,
      susQ9: 3,
      susQ10: 3,
      savedVisits: 5,
      savedTime: 100,
      savedMoney: 1000,
      nps: 9,
      ...overrides,
    }
  }

  describe('权限校验', () => {
    it('GET 无 token 返回 401', async () => {
      const res = await request(app).get('/api/user/surveys/').query({ userPlanId: 'x' })
      expect(res.status).toBe(401)
    })
  })

  describe('GET /', () => {
    it('缺 userPlanId 返回 400', async () => {
      const res = await request(app)
        .get('/api/user/surveys/')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(400)
    })

    it('两个 survey 都不存在时 hasBaseline/hasFinal 都为 false', async () => {
      const plan = await createPlan(userId)
      const res = await request(app)
        .get('/api/user/surveys/')
        .query({ userPlanId: plan.id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.hasBaseline).toBe(false)
      expect(res.body.data.hasFinal).toBe(false)
      expect(res.body.data.baselineSurvey).toBeNull()
    })

    it('已填基线时 hasBaseline=true', async () => {
      const plan = await createPlan(userId)
      await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baselineData(plan.id))

      const res = await request(app)
        .get('/api/user/surveys/')
        .query({ userPlanId: plan.id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.hasBaseline).toBe(true)
      expect(res.body.data.hasFinal).toBe(false)
    })
  })

  describe('POST /baseline', () => {
    it('应创建基线 survey', async () => {
      const plan = await createPlan(userId)
      const res = await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baselineData(plan.id, { age: 35 }))

      expect(res.status).toBe(200)
      expect(res.body.success).toBe(true)
      expect(res.body.data.age).toBe(35)
      expect(res.body.data.userPlanId).toBe(plan.id)
    })

    it('缺 userPlanId 返回 400', async () => {
      const data = baselineData('x')
      delete (data as any).userPlanId
      const res = await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(data)
      expect(res.status).toBe(400)
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baselineData('non-existent-plan-id'))
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404（userId 隔离）', async () => {
      const otherPlan = await createPlan(otherId)
      const res = await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baselineData(otherPlan.id))
      expect(res.status).toBe(404)
    })

    it('重复创建返回 400', async () => {
      const plan = await createPlan(userId)
      await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baselineData(plan.id))

      const res = await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baselineData(plan.id))

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('基线 Survey 已存在')
    })
  })

  describe('POST /final', () => {
    it('应创建终期 survey 并正确计算 SUS 总分（全 3 应为 50）', async () => {
      const plan = await createPlan(userId)
      const res = await request(app)
        .post('/api/user/surveys/final')
        .set('Authorization', `Bearer ${userToken}`)
        .send(finalData(plan.id))

      expect(res.status).toBe(200)
      expect(res.body.data.susTotal).toBe(50)
      expect(res.body.data.nps).toBe(9)
    })

    it('SUS 完美得分（奇数=5，偶数=1）应为 100', async () => {
      const plan = await createPlan(userId)
      const res = await request(app)
        .post('/api/user/surveys/final')
        .set('Authorization', `Bearer ${userToken}`)
        .send(finalData(plan.id, {
          susQ1: 5, susQ3: 5, susQ5: 5, susQ7: 5, susQ9: 5,
          susQ2: 1, susQ4: 1, susQ6: 1, susQ8: 1, susQ10: 1,
        }))

      expect(res.status).toBe(200)
      expect(res.body.data.susTotal).toBe(100)
    })

    it('缺 userPlanId 返回 400', async () => {
      const data = finalData('x')
      delete (data as any).userPlanId
      const res = await request(app)
        .post('/api/user/surveys/final')
        .set('Authorization', `Bearer ${userToken}`)
        .send(data)
      expect(res.status).toBe(400)
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .post('/api/user/surveys/final')
        .set('Authorization', `Bearer ${userToken}`)
        .send(finalData('non-existent-plan'))
      expect(res.status).toBe(404)
    })

    it('重复创建返回 400', async () => {
      const plan = await createPlan(userId)
      await request(app)
        .post('/api/user/surveys/final')
        .set('Authorization', `Bearer ${userToken}`)
        .send(finalData(plan.id))

      const res = await request(app)
        .post('/api/user/surveys/final')
        .set('Authorization', `Bearer ${userToken}`)
        .send(finalData(plan.id))

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('终期 Survey 已存在')
    })
  })

  describe('GET /compare', () => {
    it('缺 userPlanId 返回 400', async () => {
      const res = await request(app)
        .get('/api/user/surveys/compare')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(400)
    })

    it('两个 survey 都没填时 psychologicalChanges 为 null', async () => {
      const plan = await createPlan(userId)
      const res = await request(app)
        .get('/api/user/surveys/compare')
        .query({ userPlanId: plan.id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.psychologicalChanges).toBeNull()
    })

    it('两个都填后应计算心理指标变化', async () => {
      const plan = await createPlan(userId)
      // baseline: confidence=5, worry=5, difficulty=5
      await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baselineData(plan.id))
      // final: confidence=8, worry=2, difficulty=3
      await request(app)
        .post('/api/user/surveys/final')
        .set('Authorization', `Bearer ${userToken}`)
        .send(finalData(plan.id))

      const res = await request(app)
        .get('/api/user/surveys/compare')
        .query({ userPlanId: plan.id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.psychologicalChanges).toEqual({
        confidenceChange: 3, // 8 - 5
        worryChange: -3,    // 2 - 5
        difficultyChange: -2, // 3 - 5
      })
    })

    it('只有基线时仍 psychologicalChanges 为 null', async () => {
      const plan = await createPlan(userId)
      await request(app)
        .post('/api/user/surveys/baseline')
        .set('Authorization', `Bearer ${userToken}`)
        .send(baselineData(plan.id))

      const res = await request(app)
        .get('/api/user/surveys/compare')
        .query({ userPlanId: plan.id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.baselineSurvey).not.toBeNull()
      expect(res.body.data.finalSurvey).toBeNull()
      expect(res.body.data.psychologicalChanges).toBeNull()
    })
  })
})
