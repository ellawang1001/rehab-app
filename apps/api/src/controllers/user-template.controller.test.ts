import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import rehabPlansRoutes from '../routes/rehab-plans.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/rehab-plans', rehabPlansRoutes)

describe('UserTemplate Controller', () => {
  let userToken: string
  let userId: string
  let rehabActiveId: string
  let rehabInactiveId: string
  let fitnessActiveId: string
  let exerciseId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: 'usertpl-user@test.com' },
    })

    const user = await prisma.user.create({
      data: { email: 'usertpl-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    // Exercise（用于挂到模板下做 detail 验证）
    const exercise = await prisma.exercise.create({
      data: {
        nameZh: 'UserTplExercise',
        nameEn: 'UserTplExercise',
        type: 'REHAB',
        descriptionZh: 'd',
        descriptionEn: 'd',
      },
    })
    exerciseId = exercise.id

    // 3 个模板：active REHAB / inactive REHAB / active FITNESS
    const r1 = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'UserTplRehabActive',
        nameEn: 'UTRA',
        rehabType: 'REHAB',
        totalWeeks: 12,
        isActive: true,
        descriptionZh: '康复 active 描述',
      },
    })
    rehabActiveId = r1.id

    const r2 = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'UserTplRehabInactive',
        nameEn: 'UTRI',
        rehabType: 'REHAB',
        totalWeeks: 12,
        isActive: false,
      },
    })
    rehabInactiveId = r2.id

    const f1 = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'UserTplFitnessActive',
        nameEn: 'UTFA',
        rehabType: 'FITNESS',
        totalWeeks: 8,
        isActive: true,
      },
    })
    fitnessActiveId = f1.id

    // 给 r1 挂一个 exercise（用于 detail 测试）
    await prisma.rehabTemplateExercise.create({
      data: {
        templateId: r1.id,
        exerciseId,
        startWeek: 1,
        endWeek: 4,
      },
    })
  })

  afterAll(async () => {
    await prisma.rehabTemplateExercise.deleteMany({
      where: { templateId: { in: [rehabActiveId, rehabInactiveId, fitnessActiveId] } },
    })
    await prisma.rehabTemplate.deleteMany({
      where: { id: { in: [rehabActiveId, rehabInactiveId, fitnessActiveId] } },
    })
    await prisma.exercise.deleteMany({ where: { id: exerciseId } })
    await prisma.user.deleteMany({ where: { id: userId } })
  })

  describe('权限校验', () => {
    it('GET 无 token 也可浏览（模板对游客公开）', async () => {
      const res = await request(app).get('/api/rehab-plans/templates')
      expect(res.status).toBe(200)
      expect(Array.isArray(res.body.templates)).toBe(true)
    })
  })

  describe('GET /templates (统一接口)', () => {
    it('应返回所有 active 模板（不含 inactive）', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/templates')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const ours = res.body.templates.filter((t: any) =>
        t.id === rehabActiveId || t.id === rehabInactiveId || t.id === fitnessActiveId
      )
      // 仅 2 个 active 应出现
      expect(ours.length).toBe(2)
      expect(ours.find((t: any) => t.id === rehabInactiveId)).toBeUndefined()
    })

    it('type=REHAB 时只返回康复模板', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/templates')
        .query({ type: 'REHAB' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const ours = res.body.templates.filter((t: any) =>
        [rehabActiveId, fitnessActiveId].includes(t.id)
      )
      expect(ours.length).toBe(1)
      expect(ours[0].id).toBe(rehabActiveId)
      expect(ours[0].rehabType).toBe('REHAB')
    })

    it('type=FITNESS 时只返回健身模板', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/templates')
        .query({ type: 'FITNESS' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const ours = res.body.templates.filter((t: any) =>
        [rehabActiveId, fitnessActiveId].includes(t.id)
      )
      expect(ours.length).toBe(1)
      expect(ours[0].id).toBe(fitnessActiveId)
    })

    it('type=all 等价于无 type', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/templates')
        .query({ type: 'all' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const ours = res.body.templates.filter((t: any) =>
        [rehabActiveId, fitnessActiveId].includes(t.id)
      )
      expect(ours.length).toBe(2)
    })

    it('返回字段精简（不含 createdAt 等内部字段）', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/templates')
        .set('Authorization', `Bearer ${userToken}`)

      const ours = res.body.templates.find((t: any) => t.id === rehabActiveId)
      expect(ours).toBeDefined()
      expect(ours).toHaveProperty('id')
      expect(ours).toHaveProperty('nameZh')
      expect(ours).toHaveProperty('nameEn')
      expect(ours).toHaveProperty('descriptionZh')
      expect(ours).toHaveProperty('rehabType')
      // 列表卡片展示用字段（按新设计加入）
      expect(ours).toHaveProperty('totalWeeks')
      expect(ours).toHaveProperty('bodyPart')
      // 内部字段仍不外泄
      expect(ours).not.toHaveProperty('createdAt')
    })
  })

  describe('GET /templates/:id (详情)', () => {
    it('应返回模板详情（含 exercises + descriptions + creator）', async () => {
      const res = await request(app)
        .get(`/api/rehab-plans/templates/${rehabActiveId}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.template.id).toBe(rehabActiveId)
      expect(res.body.template.exercises.length).toBe(1)
      expect(res.body.template.exercises[0].exercise.id).toBe(exerciseId)
      expect(res.body.template).toHaveProperty('descriptions')
      expect(res.body.template).toHaveProperty('creator')
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/templates/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('GET /user-templates (deprecated)', () => {
    it('返回 active REHAB 模板', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/user-templates')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const ours = res.body.templates.filter((t: any) =>
        [rehabActiveId, fitnessActiveId, rehabInactiveId].includes(t.id)
      )
      expect(ours.length).toBe(1)
      expect(ours[0].id).toBe(rehabActiveId)
      expect(ours[0].rehabType).toBe('REHAB')
    })
  })

  describe('GET /fitness-templates', () => {
    it('返回 active FITNESS 模板', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/fitness-templates')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const ours = res.body.templates.filter((t: any) =>
        [rehabActiveId, fitnessActiveId, rehabInactiveId].includes(t.id)
      )
      expect(ours.length).toBe(1)
      expect(ours[0].id).toBe(fitnessActiveId)
      expect(ours[0].rehabType).toBe('FITNESS')
    })
  })

  describe('GET /available', () => {
    it('返回所有 active 模板（不含 inactive）', async () => {
      const res = await request(app)
        .get('/api/rehab-plans/available')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const ours = res.body.templates.filter((t: any) =>
        [rehabActiveId, fitnessActiveId, rehabInactiveId].includes(t.id)
      )
      expect(ours.length).toBe(2)
      // inactive 不应出现
      expect(ours.find((t: any) => t.id === rehabInactiveId)).toBeUndefined()
    })
  })
})
