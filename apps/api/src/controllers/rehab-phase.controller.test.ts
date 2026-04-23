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

describe('RehabPhase Controller', () => {
  let adminToken: string
  let userToken: string
  let adminId: string
  let userId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['phase-admin@test.com', 'phase-user@test.com'] } },
    })

    const admin = await prisma.user.create({
      data: { email: 'phase-admin@test.com', passwordHash: 'fake', role: 'ADMIN' },
    })
    adminId = admin.id
    adminToken = generateToken({ userId: admin.id, email: admin.email, role: 'ADMIN' })

    const user = await prisma.user.create({
      data: { email: 'phase-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })
  })

  afterAll(async () => {
    await prisma.rehabPhase.deleteMany({
      where: { nameZh: { startsWith: '测试阶段' } },
    })
    await prisma.user.deleteMany({
      where: { id: { in: [adminId, userId] } },
    })
  })

  beforeEach(async () => {
    await prisma.rehabPhase.deleteMany({
      where: { nameZh: { startsWith: '测试阶段' } },
    })
  })

  describe('权限校验', () => {
    it('GET 无 token 返回 401', async () => {
      const res = await request(app).get('/api/admin/rehab-phases')
      expect(res.status).toBe(401)
    })

    it('GET 普通用户返回 403', async () => {
      const res = await request(app)
        .get('/api/admin/rehab-phases')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(403)
    })
  })

  describe('GET /api/admin/rehab-phases', () => {
    it('应返回阶段列表（按 startWeek 升序）', async () => {
      await prisma.rehabPhase.createMany({
        data: [
          { nameZh: '测试阶段 B', nameEn: 'TestB', startWeek: 4, endWeek: 8 },
          { nameZh: '测试阶段 A', nameEn: 'TestA', startWeek: 0, endWeek: 4 },
        ],
      })
      const res = await request(app)
        .get('/api/admin/rehab-phases')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      const testPhases = res.body.phases.filter((p: any) => p.nameZh.startsWith('测试阶段'))
      expect(testPhases.length).toBe(2)
      // 验证按 startWeek 升序
      expect(testPhases[0].nameZh).toBe('测试阶段 A')
      expect(testPhases[1].nameZh).toBe('测试阶段 B')
    })
  })

  describe('POST /api/admin/rehab-phases', () => {
    it('应创建新阶段', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-phases')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nameZh: '测试阶段创建',
          nameEn: 'TestCreate',
          startWeek: 0,
          endWeek: 4,
          descriptionZh: '说明',
          precautionsZh: '注意',
        })

      expect(res.status).toBe(201)
      expect(res.body.phase.nameZh).toBe('测试阶段创建')
      expect(res.body.phase.startWeek).toBe(0)
      expect(res.body.phase.endWeek).toBe(4)
    })

    it('未传 nameEn 时应使用 nameZh 兜底', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-phases')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: '测试阶段兜底', startWeek: 0, endWeek: 2 })

      expect(res.status).toBe(201)
      expect(res.body.phase.nameEn).toBe('测试阶段兜底')
    })

    it('缺少 nameZh 返回 400', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-phases')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ startWeek: 0, endWeek: 4 })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('缺少必填字段')
    })

    it('缺少 startWeek 返回 400', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-phases')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: '测试阶段', endWeek: 4 })

      expect(res.status).toBe(400)
    })

    it('缺少 endWeek 返回 400', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-phases')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: '测试阶段', startWeek: 0 })

      expect(res.status).toBe(400)
    })

    it('startWeek=0 应被接受（边界值）', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-phases')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: '测试阶段零周', startWeek: 0, endWeek: 2 })

      expect(res.status).toBe(201)
    })
  })

  describe('PUT /api/admin/rehab-phases/:id', () => {
    it('应更新阶段', async () => {
      const phase = await prisma.rehabPhase.create({
        data: { nameZh: '测试阶段更新前', nameEn: 'Before', startWeek: 0, endWeek: 4 },
      })
      const res = await request(app)
        .put(`/api/admin/rehab-phases/${phase.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: '测试阶段更新后', endWeek: 6 })

      expect(res.status).toBe(200)
      expect(res.body.phase.nameZh).toBe('测试阶段更新后')
      expect(res.body.phase.endWeek).toBe(6)
      expect(res.body.phase.startWeek).toBe(0) // 未传字段保持不变
    })

    it('应支持把 description 设为 null（显式清空）', async () => {
      const phase = await prisma.rehabPhase.create({
        data: { nameZh: '测试阶段清空', nameEn: 'Clear', startWeek: 0, endWeek: 4, descriptionZh: '原说明' },
      })
      const res = await request(app)
        .put(`/api/admin/rehab-phases/${phase.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ descriptionZh: null })

      expect(res.status).toBe(200)
      expect(res.body.phase.descriptionZh).toBeNull()
    })

    it('不存在的 id 返回 404', async () => {
      const res = await request(app)
        .put('/api/admin/rehab-phases/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: '测试阶段' })

      expect(res.status).toBe(404)
      expect(res.body.error).toBe('康复阶段不存在')
    })
  })

  describe('DELETE /api/admin/rehab-phases/:id', () => {
    it('应删除阶段', async () => {
      const phase = await prisma.rehabPhase.create({
        data: { nameZh: '测试阶段删除', nameEn: 'Del', startWeek: 0, endWeek: 4 },
      })
      const res = await request(app)
        .delete(`/api/admin/rehab-phases/${phase.id}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body.message).toBe('康复阶段删除成功')

      const after = await prisma.rehabPhase.findUnique({ where: { id: phase.id } })
      expect(after).toBeNull()
    })

    it('不存在的 id 返回 404', async () => {
      const res = await request(app)
        .delete('/api/admin/rehab-phases/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(404)
    })
  })
})
