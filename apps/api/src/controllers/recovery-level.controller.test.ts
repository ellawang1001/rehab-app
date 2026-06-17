import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import { recoveryLevelRouter } from '../routes/recovery-level.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/user/recovery-levels', recoveryLevelRouter)

describe('RecoveryLevel Controller', () => {
  let userToken: string
  let otherToken: string
  let userId: string
  let otherId: string
  let templateId: string

  beforeAll(async () => {
    // 清理可能的残留
    await prisma.user.deleteMany({
      where: { email: { in: ['recov-user@test.com', 'recov-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'recov-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'recov-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id
    otherToken = generateToken({ userId: other.id, email: other.email, role: 'USER' })

    // 创建测试模板
    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh: '测试康复模板 Recov',
        nameEn: 'Test Recov Template',
        rehabType: 'REHAB',
        recoveryLevel: 80,
        totalWeeks: 12,
      },
    })
    templateId = template.id
  })

  afterAll(async () => {
    // 清理顺序：先级联依赖
    await prisma.userRecoveryLevel.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userPlan.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.rehabTemplate.deleteMany({
      where: { id: templateId },
    })
    await prisma.user.deleteMany({
      where: { id: { in: [userId, otherId] } },
    })
  })

  beforeEach(async () => {
    // 每个用例前清干净
    await prisma.userRecoveryLevel.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userPlan.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
  })

  // 工具：创建一个 REHAB 计划
  async function createPlan(uid: string, status: 'ACTIVE' | 'COMPLETED' = 'COMPLETED') {
    return prisma.userPlan.create({
      data: {
        userId: uid,
        templateId,
        planType: 'REHAB',
        status,
        startDate: new Date('2026-01-01'),
        expectedEndDate: new Date('2026-04-01'),
        completedAt: status === 'COMPLETED' ? new Date('2026-04-01') : null,
      },
    })
  }

  describe('权限校验', () => {
    it('GET 无 token 返回 401', async () => {
      const res = await request(app).get('/api/user/recovery-levels/overview')
      expect(res.status).toBe(401)
    })
  })

  describe('GET /overview', () => {
    it('无计划时返回 NO_PLANS', async () => {
      const res = await request(app)
        .get('/api/user/recovery-levels/overview')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('NO_PLANS')
      expect(res.body.activePlans).toEqual([])
      expect(res.body.pendingPlans).toEqual([])
      expect(res.body.stats.totalRecorded).toBe(0)
    })

    it('有 ACTIVE 计划时返回 HAS_ACTIVE', async () => {
      await createPlan(userId, 'ACTIVE')

      const res = await request(app)
        .get('/api/user/recovery-levels/overview')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('HAS_ACTIVE')
      expect(res.body.activePlans.length).toBe(1)
    })

    it('已完成但未填恢复度时返回 HAS_PENDING', async () => {
      await createPlan(userId, 'COMPLETED')

      const res = await request(app)
        .get('/api/user/recovery-levels/overview')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('HAS_PENDING')
      expect(res.body.pendingPlans.length).toBe(1)
    })

    it('已填恢复度时计入 stats.totalRecorded + 给出等级', async () => {
      const plan = await createPlan(userId, 'COMPLETED')
      await prisma.userRecoveryLevel.create({
        data: { userId, userPlanId: plan.id, recoveryLevel: 92 },
      })

      const res = await request(app)
        .get('/api/user/recovery-levels/overview')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.status).toBe('ALL_COMPLETED')
      expect(res.body.completedWithRecovery.length).toBe(1)
      expect(res.body.completedWithRecovery[0].userRecoveryLevel).toBe(92)
      expect(res.body.completedWithRecovery[0].recoveryGrade).toBe('优秀')
      expect(res.body.stats.totalRecorded).toBe(1)
    })
  })

  describe('GET / (列表)', () => {
    it('返回当前用户的恢复度记录', async () => {
      const plan = await createPlan(userId, 'COMPLETED')
      await prisma.userRecoveryLevel.create({
        data: { userId, userPlanId: plan.id, recoveryLevel: 75 },
      })
      // 别人的不应返回
      const otherPlan = await createPlan(otherId, 'COMPLETED')
      await prisma.userRecoveryLevel.create({
        data: { userId: otherId, userPlanId: otherPlan.id, recoveryLevel: 60 },
      })

      const res = await request(app)
        .get('/api/user/recovery-levels/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.recoveryLevels.length).toBe(1)
      expect(res.body.recoveryLevels[0].recoveryLevel).toBe(75)
    })
  })

  describe('GET /compare', () => {
    it('已完成无记录的计划 hasUserInput 为 false', async () => {
      await createPlan(userId, 'COMPLETED')

      const res = await request(app)
        .get('/api/user/recovery-levels/compare')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.compareData.length).toBe(1)
      expect(res.body.compareData[0].hasUserInput).toBe(false)
      expect(res.body.compareData[0].userRecoveryLevel).toBeNull()
    })

    it('有记录时计算差值', async () => {
      const plan = await createPlan(userId, 'COMPLETED')
      await prisma.userRecoveryLevel.create({
        data: { userId, userPlanId: plan.id, recoveryLevel: 90 },
      })

      const res = await request(app)
        .get('/api/user/recovery-levels/compare')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.compareData[0].userRecoveryLevel).toBe(90)
      expect(res.body.compareData[0].templateRecoveryLevel).toBe(80)
      expect(res.body.compareData[0].difference).toBe(10) // 90 - 80
      expect(res.body.compareData[0].hasUserInput).toBe(true)
    })
  })

  describe('POST / (创建/更新)', () => {
    it('应为已完成计划创建恢复度记录', async () => {
      const plan = await createPlan(userId, 'COMPLETED')
      const res = await request(app)
        .post('/api/user/recovery-levels/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ userPlanId: plan.id, recoveryLevel: 85, notes: '感觉良好' })

      expect(res.status).toBe(200)
      expect(res.body.recoveryLevel.recoveryLevel).toBe(85)
      expect(res.body.recoveryLevel.notes).toBe('感觉良好')
      expect(res.body.message).toBe('恢复程度记录已创建')
    })

    it('再次提交应更新现有记录', async () => {
      const plan = await createPlan(userId, 'COMPLETED')
      // 第一次创建
      await request(app)
        .post('/api/user/recovery-levels/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ userPlanId: plan.id, recoveryLevel: 70 })

      // 第二次更新
      const res = await request(app)
        .post('/api/user/recovery-levels/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ userPlanId: plan.id, recoveryLevel: 95 })

      expect(res.status).toBe(200)
      expect(res.body.recoveryLevel.recoveryLevel).toBe(95)
      expect(res.body.message).toBe('恢复程度已更新')

      // DB 里只剩一条记录
      const count = await prisma.userRecoveryLevel.count({
        where: { userPlanId: plan.id },
      })
      expect(count).toBe(1)
    })

    it('缺 userPlanId 返回 400', async () => {
      const res = await request(app)
        .post('/api/user/recovery-levels/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ recoveryLevel: 80 })
      expect(res.status).toBe(400)
    })

    it('缺 recoveryLevel 返回 400', async () => {
      const plan = await createPlan(userId, 'COMPLETED')
      const res = await request(app)
        .post('/api/user/recovery-levels/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ userPlanId: plan.id })
      expect(res.status).toBe(400)
    })

    it('为别人的计划提交返回 404', async () => {
      const otherPlan = await createPlan(otherId, 'COMPLETED')
      const res = await request(app)
        .post('/api/user/recovery-levels/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ userPlanId: otherPlan.id, recoveryLevel: 80 })
      expect(res.status).toBe(404)
    })

    it('为 ACTIVE 计划提交返回 400', async () => {
      const plan = await createPlan(userId, 'ACTIVE')
      const res = await request(app)
        .post('/api/user/recovery-levels/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ userPlanId: plan.id, recoveryLevel: 80 })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('只能为已完成的训练计划输入恢复程度')
    })
  })

  describe('GET /:planId', () => {
    it('返回该计划所有恢复度记录（按时间倒序）', async () => {
      const plan = await createPlan(userId, 'COMPLETED')
      const r1 = await prisma.userRecoveryLevel.create({
        data: { userId, userPlanId: plan.id, recoveryLevel: 70 },
      })
      await new Promise(r => setTimeout(r, 1100))
      const r2 = await prisma.userRecoveryLevel.create({
        data: { userId, userPlanId: plan.id, recoveryLevel: 85 },
      })

      const res = await request(app)
        .get(`/api/user/recovery-levels/${plan.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.recoveryLevels.length).toBe(2)
      expect(res.body.recoveryLevels[0].id).toBe(r2.id) // 最新在前
      expect(res.body.recoveryLevels[1].id).toBe(r1.id)
    })

    it('别人的计划返回 404', async () => {
      const otherPlan = await createPlan(otherId, 'COMPLETED')
      const res = await request(app)
        .get(`/api/user/recovery-levels/${otherPlan.id}`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /:id', () => {
    it('应删除自己的记录', async () => {
      const plan = await createPlan(userId, 'COMPLETED')
      const r = await prisma.userRecoveryLevel.create({
        data: { userId, userPlanId: plan.id, recoveryLevel: 80 },
      })

      const res = await request(app)
        .delete(`/api/user/recovery-levels/${r.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const after = await prisma.userRecoveryLevel.findUnique({ where: { id: r.id } })
      expect(after).toBeNull()
    })

    it('别人的记录返回 404', async () => {
      const otherPlan = await createPlan(otherId, 'COMPLETED')
      const r = await prisma.userRecoveryLevel.create({
        data: { userId: otherId, userPlanId: otherPlan.id, recoveryLevel: 70 },
      })

      const res = await request(app)
        .delete(`/api/user/recovery-levels/${r.id}`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .delete('/api/user/recovery-levels/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })
})
