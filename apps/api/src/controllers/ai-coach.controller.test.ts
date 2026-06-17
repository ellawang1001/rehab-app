import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import aiCoachRoutes from '../routes/ai-coach.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/ai-coach', aiCoachRoutes)

describe('AiCoach Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let config1Id: string // SHOULDER
  let config2Id: string // KNEE
  let configInactiveId: string
  let phaseStandardW4Id: string
  let aiExId1: string // 关联 c1 的动作
  let aiExId2: string // 关联 c2 的动作

  const anyPrisma = prisma as any

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['aicoach-user@test.com', 'aicoach-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'aicoach-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'aicoach-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    // 创建 3 个 AI Coach 配置
    const c1 = await anyPrisma.aiCoachExerciseConfig.create({
      data: {
        exerciseNameZh: 'AiShoulderFlex', exerciseNameEn: 'AiShoulderFlex',
        bodyPart: 'SHOULDER', isActive: true,
        aiTargetJoints: { joints: ['shoulder'] },
        aiAngleConfig: { min: 0, max: 180 },
        aiRepDetectionConfig: { threshold: 10 },
        aiCompensationConfig: { checks: [] },
      },
    })
    config1Id = c1.id

    const c2 = await anyPrisma.aiCoachExerciseConfig.create({
      data: {
        exerciseNameZh: 'AiKneeExt', exerciseNameEn: 'AiKneeExt',
        bodyPart: 'KNEE', isActive: true,
        aiTargetJoints: { joints: ['knee'] },
        aiAngleConfig: { min: 0, max: 150 },
        aiRepDetectionConfig: { threshold: 10 },
        aiCompensationConfig: { checks: [] },
      },
    })
    config2Id = c2.id

    // 关联动作（新契约：/exercises 只返回被动作引用的配置）
    const ex1 = await prisma.exercise.create({
      data: { nameZh: 'AiShoulderFlexEx', nameEn: 'AiShoulderFlexEx', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd', aiCoachConfigId: c1.id },
    })
    const ex2 = await prisma.exercise.create({
      data: { nameZh: 'AiKneeExtEx', nameEn: 'AiKneeExtEx', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd', aiCoachConfigId: c2.id },
    })
    aiExId1 = ex1.id
    aiExId2 = ex2.id

    const cInactive = await anyPrisma.aiCoachExerciseConfig.create({
      data: {
        exerciseNameZh: 'AiInactive', exerciseNameEn: 'AiInactive',
        bodyPart: 'SHOULDER', isActive: false,
        aiTargetJoints: {}, aiAngleConfig: {},
        aiRepDetectionConfig: {}, aiCompensationConfig: {},
      },
    })
    configInactiveId = cInactive.id

    // 给 c1 加两个 phase standard：week 4 通用 + week 8 通用
    const w4 = await anyPrisma.aiCoachPhaseStandard.create({
      data: {
        configId: c1.id, templateId: null, weekNumber: 4,
        aiStandardAngle: { target: 120 },
        aiTempoConfig: { tempo: '2-0-2' },
      },
    })
    phaseStandardW4Id = w4.id
    await anyPrisma.aiCoachPhaseStandard.create({
      data: {
        configId: c1.id, templateId: null, weekNumber: 8,
        aiStandardAngle: { target: 150 },
      },
    })
  })

  afterAll(async () => {
    await anyPrisma.aiCoachExerciseSession.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await anyPrisma.aiCoachPhaseStandard.deleteMany({
      where: { configId: { in: [config1Id, config2Id, configInactiveId] } },
    })
    // 先删关联动作（FK），再删配置
    await prisma.exercise.deleteMany({ where: { id: { in: [aiExId1, aiExId2] } } })
    await anyPrisma.aiCoachExerciseConfig.deleteMany({
      where: { id: { in: [config1Id, config2Id, configInactiveId] } },
    })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await anyPrisma.aiCoachExerciseSession.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
  })

  describe('GET /exercises (公开)', () => {
    it('无 token 可访问，按 bodyPart 分组返回 active 配置', async () => {
      const res = await request(app).get('/api/ai-coach/exercises')

      expect(res.status).toBe(200)
      // 我们创建的 2 个 active 配置应出现
      const shoulders = res.body.exercises.SHOULDER || []
      const knees = res.body.exercises.KNEE || []
      expect(shoulders.find((c: any) => c.id === config1Id)).toBeDefined()
      expect(knees.find((c: any) => c.id === config2Id)).toBeDefined()
      // inactive 不应出现
      expect(shoulders.find((c: any) => c.id === configInactiveId)).toBeUndefined()
    })

    it('bodyPart=SHOULDER 筛选生效', async () => {
      const res = await request(app).get('/api/ai-coach/exercises?bodyPart=SHOULDER')

      expect(res.status).toBe(200)
      // 只应有 SHOULDER 键
      const keys = Object.keys(res.body.exercises)
      expect(keys.every(k => k === 'SHOULDER')).toBe(true)
    })
  })

  describe('GET /config (公开)', () => {
    it('缺 configId 返回 400', async () => {
      const res = await request(app).get('/api/ai-coach/config')
      expect(res.status).toBe(400)
    })

    it('configId 不存在返回 404', async () => {
      const res = await request(app).get('/api/ai-coach/config?configId=non-existent')
      expect(res.status).toBe(404)
    })

    it('返回完整配置 + 匹配 weekNumber 的 phase standard', async () => {
      const res = await request(app)
        .get('/api/ai-coach/config')
        .query({ configId: config1Id, weekNumber: 4 })

      expect(res.status).toBe(200)
      expect(res.body.configId).toBe(config1Id)
      expect(res.body.exerciseNameZh).toBe('AiShoulderFlex')
      expect(res.body.bodyPart).toBe('SHOULDER')
      expect(res.body.standardAngle).toEqual({ target: 120 })
      expect(res.body.tempoConfig).toEqual({ tempo: '2-0-2' })
      expect(res.body.weekNumber).toBe(4)
    })

    it('weekNumber 没精确匹配时返回最接近的 standard', async () => {
      // week 6：最接近 week 4 和 week 8，距离相等 → 取 sort 结果里的第一个
      const res = await request(app)
        .get('/api/ai-coach/config')
        .query({ configId: config1Id, weekNumber: 6 })

      expect(res.status).toBe(200)
      // 应返回某个 standard（week 4 或 week 8）
      expect([4, 8]).toContain(res.body.weekNumber)
    })

    it('config 无 phase standards 时返回 null standardAngle', async () => {
      const res = await request(app)
        .get('/api/ai-coach/config')
        .query({ configId: config2Id, weekNumber: 4 })

      expect(res.status).toBe(200)
      expect(res.body.standardAngle).toBeNull()
    })
  })

  describe('POST /sessions (需登录)', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app)
        .post('/api/ai-coach/sessions')
        .send({})
      expect(res.status).toBe(401)
    })

    it('应创建训练会话', async () => {
      const now = new Date()
      const earlier = new Date(now.getTime() - 10 * 60 * 1000)

      const res = await request(app)
        .post('/api/ai-coach/sessions')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          configId: config1Id,
          startTime: earlier.toISOString(),
          endTime: now.toISOString(),
          durationSeconds: 600,
          totalReps: 12, totalSets: 3,
          avgScore: 85, maxRomAngle: 110, targetRomAngle: 120,
          weekNumber: 4,
        })

      expect(res.status).toBe(201)
      expect(res.body.session.configId).toBe(config1Id)
      expect(res.body.session.durationSeconds).toBe(600)
      expect(res.body.session.totalReps).toBe(12)
      expect(res.body.session.maxRomAngle).toBe(110)
    })

    it('缺必要参数返回 400', async () => {
      const res = await request(app)
        .post('/api/ai-coach/sessions')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ configId: config1Id }) // 缺 startTime/endTime/durationSeconds
      expect(res.status).toBe(400)
    })
  })

  describe('GET /sessions (需登录)', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app).get('/api/ai-coach/sessions')
      expect(res.status).toBe(401)
    })

    it('返回当前用户的训练历史（倒序 + 分页）', async () => {
      const now = new Date()
      // 创建 5 个会话
      for (let i = 0; i < 5; i++) {
        const start = new Date(now.getTime() - (5 - i) * 60 * 60 * 1000) // i 小时前
        const end = new Date(start.getTime() + 10 * 60 * 1000)
        await anyPrisma.aiCoachExerciseSession.create({
          data: {
            userId, configId: config1Id,
            startTime: start, endTime: end, durationSeconds: 600,
            totalReps: i * 2, totalSets: 1,
          },
        })
      }

      const res = await request(app)
        .get('/api/ai-coach/sessions')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.sessions.length).toBe(5)
      // 倒序：最新（i=4 最后创建）startTime 最大 → 应在前
      expect(res.body.sessions[0].totalReps).toBe(8)
      expect(res.body.pagination.total).toBe(5)
      expect(res.body.pagination.page).toBe(1)
    })

    it('configId 筛选生效', async () => {
      const now = new Date()
      await anyPrisma.aiCoachExerciseSession.create({
        data: {
          userId, configId: config1Id,
          startTime: now, endTime: now, durationSeconds: 60,
        },
      })
      await anyPrisma.aiCoachExerciseSession.create({
        data: {
          userId, configId: config2Id,
          startTime: now, endTime: now, durationSeconds: 60,
        },
      })

      const res = await request(app)
        .get('/api/ai-coach/sessions')
        .query({ configId: config1Id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.sessions.length).toBe(1)
      expect(res.body.sessions[0].configId).toBe(config1Id)
    })

    it('limit + page 分页生效', async () => {
      const now = new Date()
      for (let i = 0; i < 5; i++) {
        await anyPrisma.aiCoachExerciseSession.create({
          data: {
            userId, configId: config1Id,
            startTime: new Date(now.getTime() - i * 1000), endTime: now,
            durationSeconds: 60,
          },
        })
      }

      const res = await request(app)
        .get('/api/ai-coach/sessions')
        .query({ limit: 2, page: 1 })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.sessions.length).toBe(2)
      expect(res.body.pagination.totalPages).toBe(3) // 5 / 2 = 3 pages
    })

    it('不返回别人的会话', async () => {
      const now = new Date()
      await anyPrisma.aiCoachExerciseSession.create({
        data: {
          userId: otherId, configId: config1Id,
          startTime: now, endTime: now, durationSeconds: 60,
        },
      })

      const res = await request(app)
        .get('/api/ai-coach/sessions')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.sessions.length).toBe(0)
    })
  })

  describe('GET /trends/rom (需登录)', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app).get('/api/ai-coach/trends/rom')
      expect(res.status).toBe(401)
    })

    it('无数据时 dataPoints=[] improvement=0', async () => {
      const res = await request(app)
        .get('/api/ai-coach/trends/rom')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.dataPoints).toEqual([])
      expect(res.body.improvement).toBe(0)
    })

    it('多天数据应按日期聚合 + 计算 improvement', async () => {
      const now = new Date()
      // Day 1：maxRom=80
      const day1 = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)
      // Day 10：maxRom=120
      const day10 = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000)

      await anyPrisma.aiCoachExerciseSession.create({
        data: {
          userId, configId: config1Id,
          startTime: day1, endTime: day1,
          durationSeconds: 60, maxRomAngle: 80, totalReps: 10,
        },
      })
      await anyPrisma.aiCoachExerciseSession.create({
        data: {
          userId, configId: config1Id,
          startTime: day10, endTime: day10,
          durationSeconds: 60, maxRomAngle: 120, totalReps: 15,
        },
      })

      const res = await request(app)
        .get('/api/ai-coach/trends/rom')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.dataPoints.length).toBe(2)
      expect(res.body.improvement).toBe(40) // 120 - 80
      expect(res.body.improvementPercent).toBe(50) // 40 / 80 = 50%
    })

    it('同一天多个会话，取 maxRom 最大的', async () => {
      const now = new Date()
      await anyPrisma.aiCoachExerciseSession.create({
        data: {
          userId, configId: config1Id,
          startTime: now, endTime: now, durationSeconds: 60,
          maxRomAngle: 90, totalReps: 10,
        },
      })
      await anyPrisma.aiCoachExerciseSession.create({
        data: {
          userId, configId: config1Id,
          startTime: new Date(now.getTime() + 1000), endTime: new Date(now.getTime() + 2000),
          durationSeconds: 60, maxRomAngle: 110, totalReps: 12,
        },
      })

      const res = await request(app)
        .get('/api/ai-coach/trends/rom')
        .set('Authorization', `Bearer ${userToken}`)

      // 同一天聚合成 1 个点
      expect(res.body.dataPoints.length).toBe(1)
      // 取最大的 110
      expect(res.body.dataPoints[0].maxRom).toBe(110)
    })
  })
})
