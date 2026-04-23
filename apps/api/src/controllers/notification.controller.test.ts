import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import notificationRoutes from '../routes/notifications.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/user/notifications', notificationRoutes)

describe('Notification Controller', () => {
  let userToken: string
  let otherToken: string
  let userId: string
  let otherId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['notif-user@test.com', 'notif-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'notif-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'notif-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id
    otherToken = generateToken({ userId: other.id, email: other.email, role: 'USER' })
  })

  afterAll(async () => {
    await prisma.notification.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userNotificationPreference.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.user.deleteMany({
      where: { id: { in: [userId, otherId] } },
    })
  })

  beforeEach(async () => {
    await prisma.notification.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userNotificationPreference.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
  })

  describe('权限校验', () => {
    it('GET 无 token 返回 401', async () => {
      const res = await request(app).get('/api/user/notifications/preferences')
      expect(res.status).toBe(401)
    })
  })

  describe('GET /preferences', () => {
    it('首次访问应创建默认配置（全部关闭）', async () => {
      const res = await request(app)
        .get('/api/user/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.preferences.emailEnabled).toBe(false)
      expect(res.body.preferences.checkinReminderTime).toBe('09:00')
      expect(res.body.preferences.missedCheckinAlert).toBe(false)
      expect(res.body.preferences.weeklySummary).toBe(false)
      expect(res.body.preferences.planCompletion).toBe(false)
    })

    it('再次访问应返回已存在的配置', async () => {
      // 第一次（创建默认）
      await request(app)
        .get('/api/user/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)

      // 改一下
      await prisma.userNotificationPreference.update({
        where: { userId },
        data: { emailEnabled: true, checkinReminderTime: '08:30' },
      })

      // 第二次取
      const res = await request(app)
        .get('/api/user/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.preferences.emailEnabled).toBe(true)
      expect(res.body.preferences.checkinReminderTime).toBe('08:30')
    })
  })

  describe('PUT /preferences', () => {
    it('应 upsert 创建配置', async () => {
      const res = await request(app)
        .put('/api/user/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ emailEnabled: true, checkinReminderTime: '07:00', weeklySummary: true })

      expect(res.status).toBe(200)
      expect(res.body.preferences.emailEnabled).toBe(true)
      expect(res.body.preferences.checkinReminderTime).toBe('07:00')
      expect(res.body.preferences.weeklySummary).toBe(true)
      expect(res.body.message).toBe('通知配置更新成功')
    })

    it('应支持部分字段更新（其他字段保持）', async () => {
      // 先创建
      await prisma.userNotificationPreference.create({
        data: { userId, emailEnabled: true, checkinReminderTime: '08:00', missedCheckinAlert: true },
      })

      // 只改 emailEnabled
      const res = await request(app)
        .put('/api/user/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ emailEnabled: false })

      expect(res.status).toBe(200)
      expect(res.body.preferences.emailEnabled).toBe(false)
      expect(res.body.preferences.checkinReminderTime).toBe('08:00') // 未传保持
      expect(res.body.preferences.missedCheckinAlert).toBe(true) // 未传保持
    })

    it('emailEnabled=false 应该被正确写入（非 falsy bug 检测）', async () => {
      await prisma.userNotificationPreference.create({
        data: { userId, emailEnabled: true },
      })

      const res = await request(app)
        .put('/api/user/notifications/preferences')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ emailEnabled: false })

      expect(res.status).toBe(200)
      expect(res.body.preferences.emailEnabled).toBe(false)
    })
  })

  describe('POST /check-missed', () => {
    it('用户无活跃计划时返回 0', async () => {
      const res = await request(app)
        .post('/api/user/notifications/check-missed')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.message).toBe('缺失打卡检查完成')
      expect(res.body.checkedPlans).toBe(0)
    })
  })

  describe('GET /', () => {
    it('返回当前用户的通知列表（按时间倒序）', async () => {
      // 创建两个通知，时间间隔避免相同时间戳
      const n1 = await prisma.notification.create({
        data: { userId, type: 'EMAIL_CHECKIN_REMINDER' },
      })
      // 让 n2 比 n1 晚 1 秒
      await new Promise(r => setTimeout(r, 1100))
      const n2 = await prisma.notification.create({
        data: { userId, type: 'EMAIL_CHECKIN_REMINDER' },
      })

      const res = await request(app)
        .get('/api/user/notifications/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.notifications.length).toBe(2)
      // 倒序：n2 在前
      expect(res.body.notifications[0].id).toBe(n2.id)
      expect(res.body.notifications[1].id).toBe(n1.id)
    })

    it('应按 status 筛选', async () => {
      await prisma.notification.create({
        data: { userId, type: 'EMAIL_CHECKIN_REMINDER', status: 'SENT' },
      })
      await prisma.notification.create({
        data: { userId, type: 'EMAIL_CHECKIN_REMINDER', status: 'PENDING' },
      })

      const res = await request(app)
        .get('/api/user/notifications/')
        .query({ status: 'SENT' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.notifications.length).toBe(1)
      expect(res.body.notifications[0].status).toBe('SENT')
    })

    it('应支持 limit 参数', async () => {
      for (let i = 0; i < 5; i++) {
        await prisma.notification.create({
          data: { userId, type: 'EMAIL_CHECKIN_REMINDER' },
        })
      }
      const res = await request(app)
        .get('/api/user/notifications/')
        .query({ limit: 2 })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.notifications.length).toBe(2)
    })

    it('不应返回其他用户的通知', async () => {
      await prisma.notification.create({
        data: { userId: otherId, type: 'EMAIL_CHECKIN_REMINDER' },
      })

      const res = await request(app)
        .get('/api/user/notifications/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.notifications.length).toBe(0)
    })
  })

  describe('PUT /:id/read', () => {
    it('应标记通知为已读', async () => {
      const n = await prisma.notification.create({
        data: { userId, type: 'EMAIL_CHECKIN_REMINDER', status: 'PENDING' },
      })

      const res = await request(app)
        .put(`/api/user/notifications/${n.id}/read`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.message).toBe('通知已标记为已读')

      const after = await prisma.notification.findUnique({ where: { id: n.id } })
      expect(after?.status).toBe('SENT')
    })

    it('不存在的通知返回 404', async () => {
      const res = await request(app)
        .put('/api/user/notifications/non-existent/read')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(404)
    })

    it('不应能标记别人的通知（返回 404）', async () => {
      const n = await prisma.notification.create({
        data: { userId: otherId, type: 'EMAIL_CHECKIN_REMINDER' },
      })

      const res = await request(app)
        .put(`/api/user/notifications/${n.id}/read`)
        .set('Authorization', `Bearer ${userToken}`)

      // 隐私保护：返回 404 而不是 403，避免泄漏存在性
      expect(res.status).toBe(404)
    })
  })
})
