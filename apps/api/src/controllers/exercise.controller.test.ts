import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import exercisesRoutes from '../routes/exercises.routes.js'
import authRoutes from '../routes/auth.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/admin/exercises', exercisesRoutes)

describe('Exercise Controller', () => {
  let adminToken: string
  let userToken: string
  let adminId: string
  let userId: string

  beforeAll(async () => {
    // 清理测试数据
    await prisma.user.deleteMany({
      where: { email: { in: ['admin-test@example.com', 'user-test@example.com'] } },
    })

    // 创建测试 admin 用户
    const admin = await prisma.user.create({
      data: {
        email: 'admin-test@example.com',
        passwordHash: 'fake-hash',
        role: 'ADMIN',
      },
    })
    adminId = admin.id
    adminToken = generateToken({ userId: admin.id, email: admin.email, role: 'ADMIN' })

    // 创建测试普通用户
    const user = await prisma.user.create({
      data: {
        email: 'user-test@example.com',
        passwordHash: 'fake-hash',
        role: 'USER',
      },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })
  })

  afterAll(async () => {
    await prisma.exercise.deleteMany({
      where: { nameZh: { startsWith: '测试' } },
    })
    await prisma.user.deleteMany({
      where: { id: { in: [adminId, userId] } },
    })
  })

  beforeEach(async () => {
    // 清理 exercise 表，避免上一轮残留干扰
    await prisma.exercise.deleteMany({
      where: { nameZh: { startsWith: '测试' } },
    })
  })

  describe('权限校验', () => {
    it('GET 无 token 应返回 401', async () => {
      const res = await request(app).get('/api/admin/exercises')
      expect(res.status).toBe(401)
    })

    it('GET 普通用户 token 应返回 403', async () => {
      const res = await request(app)
        .get('/api/admin/exercises')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(403)
    })

    it('GET 管理员 token 应通过', async () => {
      const res = await request(app)
        .get('/api/admin/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
      expect(res.status).toBe(200)
    })
  })

  describe('GET /api/admin/exercises', () => {
    it('应返回动作列表', async () => {
      await prisma.exercise.create({
        data: {
          nameZh: '测试动作 1',
          nameEn: 'Test Exercise 1',
          type: 'REHAB',
          descriptionZh: '描述',
          descriptionEn: 'Desc',
        },
      })
      const res = await request(app)
        .get('/api/admin/exercises')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(Array.isArray(res.body.exercises)).toBe(true)
      expect(res.body.exercises.find((e: any) => e.nameZh === '测试动作 1')).toBeDefined()
    })

    it('应按 type 过滤', async () => {
      await prisma.exercise.createMany({
        data: [
          { nameZh: '测试康复', nameEn: 'TestR', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
          { nameZh: '测试健身', nameEn: 'TestF', type: 'FITNESS', descriptionZh: 'd', descriptionEn: 'd' },
        ],
      })
      const res = await request(app)
        .get('/api/admin/exercises?type=REHAB')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      const names = res.body.exercises.filter((e: any) => e.nameZh.startsWith('测试')).map((e: any) => e.nameZh)
      expect(names).toContain('测试康复')
      expect(names).not.toContain('测试健身')
    })

    it('应支持搜索', async () => {
      await prisma.exercise.create({
        data: { nameZh: '测试搜索', nameEn: 'TestSearch', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
      })
      const res = await request(app)
        .get('/api/admin/exercises')
        .query({ search: '搜索' })
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body.exercises.some((e: any) => e.nameZh === '测试搜索')).toBe(true)
    })
  })

  describe('GET /api/admin/exercises/:id', () => {
    it('应返回动作详情', async () => {
      const ex = await prisma.exercise.create({
        data: { nameZh: '测试详情', nameEn: 'TestDetail', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
      })
      const res = await request(app)
        .get(`/api/admin/exercises/${ex.id}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body.exercise.nameZh).toBe('测试详情')
    })

    it('不存在的 id 返回 404', async () => {
      const res = await request(app)
        .get('/api/admin/exercises/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
      expect(res.status).toBe(404)
      expect(res.body.error).toBe('动作不存在')
    })
  })

  describe('POST /api/admin/exercises', () => {
    it('应创建新动作', async () => {
      const res = await request(app)
        .post('/api/admin/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nameZh: '测试创建',
          nameEn: 'TestCreate',
          type: 'REHAB',
          descriptionZh: '描述',
          descriptionEn: 'Desc',
        })

      expect(res.status).toBe(201)
      expect(res.body.exercise.nameZh).toBe('测试创建')
      expect(res.body.message).toBe('动作创建成功')
    })

    it('缺少必填字段返回 400', async () => {
      const res = await request(app)
        .post('/api/admin/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: '只有中文名' })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('缺少必填字段')
    })
  })

  describe('PUT /api/admin/exercises/:id', () => {
    it('应更新动作', async () => {
      const ex = await prisma.exercise.create({
        data: { nameZh: '测试更新前', nameEn: 'Before', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
      })
      const res = await request(app)
        .put(`/api/admin/exercises/${ex.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: '测试更新后' })

      expect(res.status).toBe(200)
      expect(res.body.exercise.nameZh).toBe('测试更新后')
    })

    it('不存在的 id 返回 404', async () => {
      const res = await request(app)
        .put('/api/admin/exercises/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: 'X' })
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /api/admin/exercises/:id', () => {
    it('应删除未被使用的动作', async () => {
      const ex = await prisma.exercise.create({
        data: { nameZh: '测试删除', nameEn: 'TestDel', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
      })
      const res = await request(app)
        .delete(`/api/admin/exercises/${ex.id}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body.message).toBe('动作删除成功')

      const after = await prisma.exercise.findUnique({ where: { id: ex.id } })
      expect(after).toBeNull()
    })

    it('不存在的 id 返回 404', async () => {
      const res = await request(app)
        .delete('/api/admin/exercises/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /api/admin/exercises (批量)', () => {
    it('应批量删除', async () => {
      const e1 = await prisma.exercise.create({
        data: { nameZh: '测试批1', nameEn: 'B1', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
      })
      const e2 = await prisma.exercise.create({
        data: { nameZh: '测试批2', nameEn: 'B2', type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd' },
      })
      const res = await request(app)
        .delete('/api/admin/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ids: [e1.id, e2.id] })

      expect(res.status).toBe(200)
      expect(res.body.message).toContain('2')
    })

    it('空 ids 返回 400', async () => {
      const res = await request(app)
        .delete('/api/admin/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ids: [] })
      expect(res.status).toBe(400)
    })

    it('非数组 ids 返回 400', async () => {
      const res = await request(app)
        .delete('/api/admin/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ids: 'not-array' })
      expect(res.status).toBe(400)
    })
  })
})
