import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import request from 'supertest'
import express from 'express'
import authRoutes from '../routes/auth.routes.js'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

// 创建测试 app
const app = express()
app.use(express.json())
app.use('/api/auth', authRoutes)

describe('Auth Routes', () => {
  beforeEach(async () => {
    // 清理本测试集创建的用户（按 email 域名过滤，不影响其他测试）
    await prisma.user.deleteMany({
      where: { email: { endsWith: '@example.com' } },
    })
  })

  afterEach(async () => {
    // 清理本测试集创建的用户（按 email 域名过滤，不影响其他测试）
    await prisma.user.deleteMany({
      where: { email: { endsWith: '@example.com' } },
    })
  })

  describe('POST /api/auth/register', () => {
    it('应该成功注册新用户', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
          name: 'Test User',
        })

      expect(res.status).toBe(201)
      expect(res.body.message).toBe('注册成功')
      expect(res.body.user).toHaveProperty('id')
      expect(res.body.user.email).toBe('test@example.com')
      expect(res.body.token).toBeDefined()
    })

    it('应该拒绝缺少邮箱的注册', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ password: 'Password123!' })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('邮箱和密码是必填项')
    })

    it('应该拒绝缺少密码的注册', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com' })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('邮箱和密码是必填项')
    })

    it('应该拒绝格式错误的邮箱', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'invalid-email', password: 'Password123!' })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('邮箱格式不正确')
    })

    it('应该拒绝密码长度不足的注册', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: '1234' })

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('密码长度至少为 5 位')
    })

    it('应该拒绝重复邮箱注册', async () => {
      // 第一次注册
      await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: 'Password123!' })

      // 第二次注册
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: 'Password123!' })

      expect(res.status).toBe(409)
      expect(res.body.error).toBe('该邮箱已被注册')
    })
  })

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // 创建测试用户
      await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@example.com', password: 'Password123!', name: 'Test User' })
    })

    it('应该成功登录', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'Password123!' })

      expect(res.status).toBe(200)
      expect(res.body.message).toBe('登录成功')
      expect(res.body.user.email).toBe('test@example.com')
      expect(res.body.token).toBeDefined()
    })

    it('应该拒绝错误的密码', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com', password: 'WrongPassword!' })

      expect(res.status).toBe(401)
      expect(res.body.error).toBe('邮箱或密码错误')
    })

    it('应该拒绝不存在的用户', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nonexistent@example.com', password: 'Password123!' })

      expect(res.status).toBe(401)
      expect(res.body.error).toBe('邮箱或密码错误')
    })
  })

  describe('GET /api/auth/me', () => {
    let token: string

    beforeEach(async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ email: 'me@example.com', password: 'Password123!', name: 'Me' })
      token = reg.body.token
    })

    it('应该返回当前登录用户信息', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.user.email).toBe('me@example.com')
      expect(res.body.user.name).toBe('Me')
      expect(res.body.user).not.toHaveProperty('passwordHash')
    })

    it('应该拒绝无 token 请求', async () => {
      const res = await request(app).get('/api/auth/me')
      expect(res.status).toBe(401)
    })

    it('应该拒绝无效 token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.token.here')
      expect(res.status).toBe(401)
    })
  })

  describe('POST /api/auth/logout', () => {
    let token: string

    beforeEach(async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ email: 'logout@example.com', password: 'Password123!' })
      token = reg.body.token
    })

    it('应该成功登出', async () => {
      const res = await request(app)
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.message).toBe('登出成功')
    })

    it('应该拒绝无 token 登出', async () => {
      const res = await request(app).post('/api/auth/logout')
      expect(res.status).toBe(401)
    })
  })

  describe('PUT /api/auth/profile', () => {
    let token: string

    beforeEach(async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ email: 'profile@example.com', password: 'Password123!', name: 'Old Name' })
      token = reg.body.token
    })

    it('应该成功更新姓名', async () => {
      const res = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'New Name' })

      expect(res.status).toBe(200)
      expect(res.body.user.name).toBe('New Name')
    })

    it('应该成功更新语言偏好', async () => {
      const res = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({ languagePreference: 'EN' })

      expect(res.status).toBe(200)
      expect(res.body.user.languagePreference).toBe('EN')
    })

    it('应该忽略未传字段不变', async () => {
      const res = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', `Bearer ${token}`)
        .send({})

      expect(res.status).toBe(200)
      expect(res.body.user.name).toBe('Old Name')
    })

    it('应该拒绝未授权请求', async () => {
      const res = await request(app)
        .put('/api/auth/profile')
        .send({ name: 'X' })
      expect(res.status).toBe(401)
    })
  })

  describe('POST /api/auth/refresh', () => {
    let token: string

    beforeEach(async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ email: 'refresh@example.com', password: 'Password123!' })
      token = reg.body.token
    })

    it('应该成功刷新 token', async () => {
      const res = await request(app)
        .post('/api/auth/refresh')
        .set('Authorization', `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.token).toBeDefined()
      expect(typeof res.body.token).toBe('string')
    })

    it('新 token 应该可用于访问 /me', async () => {
      const refresh = await request(app)
        .post('/api/auth/refresh')
        .set('Authorization', `Bearer ${token}`)

      const newToken = refresh.body.token
      const me = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${newToken}`)

      expect(me.status).toBe(200)
      expect(me.body.user.email).toBe('refresh@example.com')
    })

    it('应该拒绝无 token 刷新', async () => {
      const res = await request(app).post('/api/auth/refresh')
      expect(res.status).toBe(401)
    })
  })

  describe('DELETE /api/auth/account', () => {
    it('应该成功删除账号（正确密码）', async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ email: 'del-ok@example.com', password: 'Password123!' })
      const token = reg.body.token

      const res = await request(app)
        .delete('/api/auth/account')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'Password123!' })

      expect(res.status).toBe(200)
      expect(res.body.message).toBe('账号已删除')

      // 验证用户确实从库中删除
      const gone = await prisma.user.findUnique({ where: { email: 'del-ok@example.com' } })
      expect(gone).toBeNull()
    })

    it('应该拒绝错误密码', async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ email: 'del-wrongpw@example.com', password: 'Password123!' })
      const token = reg.body.token

      const res = await request(app)
        .delete('/api/auth/account')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'WrongPassword!' })

      expect(res.status).toBe(401)
      expect(res.body.error).toBe('密码错误')

      // 用户应仍然存在
      const still = await prisma.user.findUnique({ where: { email: 'del-wrongpw@example.com' } })
      expect(still).not.toBeNull()
    })

    it('应该拒绝缺少密码', async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ email: 'del-nopw@example.com', password: 'Password123!' })
      const token = reg.body.token

      const res = await request(app)
        .delete('/api/auth/account')
        .set('Authorization', `Bearer ${token}`)
        .send({})

      expect(res.status).toBe(400)
      expect(res.body.error).toBe('请输入密码以确认删除')
    })

    it('应该拒绝未授权请求', async () => {
      const res = await request(app)
        .delete('/api/auth/account')
        .send({ password: 'Password123!' })

      expect(res.status).toBe(401)
    })

    it('应该拒绝管理员自删', async () => {
      const reg = await request(app)
        .post('/api/auth/register')
        .send({ email: 'del-admin@example.com', password: 'Password123!' })
      const token = reg.body.token

      // 将该用户提升为 ADMIN（控制器按库中 role 判断）
      await prisma.user.update({
        where: { email: 'del-admin@example.com' },
        data: { role: 'ADMIN' },
      })

      const res = await request(app)
        .delete('/api/auth/account')
        .set('Authorization', `Bearer ${token}`)
        .send({ password: 'Password123!' })

      expect(res.status).toBe(403)
      expect(res.body.error).toBe('管理员账号不能自助删除')

      // 管理员账号应仍然存在
      const still = await prisma.user.findUnique({ where: { email: 'del-admin@example.com' } })
      expect(still).not.toBeNull()
    })
  })
})
