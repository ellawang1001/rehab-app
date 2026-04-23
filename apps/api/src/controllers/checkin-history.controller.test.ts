import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import checkinsRoutes from '../routes/checkins.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/user/checkins', checkinsRoutes)

describe('CheckinHistory Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let templateId: string
  let planId: string
  let otherPlanId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['hist-user@test.com', 'hist-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'hist-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'hist-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'HistTpl', nameEn: 'HistTpl', rehabType: 'REHAB', totalWeeks: 12,
      },
    })
    templateId = template.id
  })

  afterAll(async () => {
    await prisma.dailyCheckin.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.rehabTemplate.deleteMany({ where: { id: templateId } })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await prisma.dailyCheckin.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })

    // 给当前用户创建一个 ACTIVE 计划
    const plan = await prisma.userPlan.create({
      data: {
        userId, templateId, planType: 'REHAB', status: 'ACTIVE',
        startDate: new Date('2026-01-01'),
        expectedEndDate: new Date('2026-04-01'),
      },
    })
    planId = plan.id

    // 给 other 用户也创建一个计划，用于隔离测试
    const otherPlan = await prisma.userPlan.create({
      data: {
        userId: otherId, templateId, planType: 'REHAB', status: 'ACTIVE',
        startDate: new Date('2026-01-01'),
        expectedEndDate: new Date('2026-04-01'),
      },
    })
    otherPlanId = otherPlan.id
  })

  describe('权限校验', () => {
    it('GET / 无 token 返回 401', async () => {
      const res = await request(app).get('/api/user/checkins/')
      expect(res.status).toBe(401)
    })
  })

  describe('GET / (列表)', () => {
    it('返回当前用户全部打卡（按 scheduledDate desc，最多 100）', async () => {
      const today = new Date()
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)

      const c1 = await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: yesterday, checkinDate: yesterday, status: 'COMPLETED',
        },
      })
      const c2 = await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: today, checkinDate: today, status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.checkins.length).toBe(2)
      // desc：今天在前
      expect(res.body.checkins[0].id).toBe(c2.id)
      expect(res.body.checkins[1].id).toBe(c1.id)
    })

    it('planId 筛选生效', async () => {
      // 第二个计划
      const plan2 = await prisma.userPlan.create({
        data: {
          userId, templateId, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(), expectedEndDate: new Date(),
        },
      })

      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: new Date(), status: 'COMPLETED',
        },
      })
      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: plan2.id,
          scheduledDate: new Date(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/')
        .query({ planId, planType: 'REHAB' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.checkins.length).toBe(1)
      expect(res.body.checkins[0].userPlanId).toBe(planId)
    })

    it('日期范围筛选生效', async () => {
      const todayUtc = new Date()
      todayUtc.setUTCHours(0, 0, 0, 0)
      // 5 天历史打卡
      for (let i = 0; i < 5; i++) {
        const d = new Date(todayUtc)
        d.setUTCDate(d.getUTCDate() - i)
        await prisma.dailyCheckin.create({
          data: {
            userId, planType: 'REHAB', userPlanId: planId,
            scheduledDate: d, status: 'COMPLETED',
          },
        })
      }

      const start = new Date(todayUtc)
      start.setUTCDate(start.getUTCDate() - 1)

      const res = await request(app)
        .get('/api/user/checkins/')
        .query({
          startDate: start.toISOString().split('T')[0],
          endDate: todayUtc.toISOString().split('T')[0],
        })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.checkins.length).toBe(2) // today + yesterday
    })

    it('不返回别人的打卡', async () => {
      await prisma.dailyCheckin.create({
        data: {
          userId: otherId, planType: 'REHAB', userPlanId: otherPlanId,
          scheduledDate: new Date(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.checkins.length).toBe(0)
    })
  })

  describe('POST / (创建)', () => {
    it('应创建打卡记录（显式 status=COMPLETED）', async () => {
      const res = await request(app)
        .post('/api/user/checkins/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          planId, planType: 'REHAB',
          scheduledDate: new Date('2026-04-22').toISOString(),
          status: 'COMPLETED',
          notes: '今天感觉不错', rating: 4, painLevel: 2,
        })

      expect(res.status).toBe(201)
      expect(res.body.checkin.status).toBe('COMPLETED')
      expect(res.body.checkin.notes).toBe('今天感觉不错')
      expect(res.body.checkin.rating).toBe(4)
      expect(res.body.checkin.painLevel).toBe(2)
      expect(res.body.checkin.checkinDate).not.toBeNull()
    })

    it('默认 status (无传) 时 status 和 checkinDate 应一致（都按 COMPLETED 处理）', async () => {
      const res = await request(app)
        .post('/api/user/checkins/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          planId, planType: 'REHAB',
          scheduledDate: new Date().toISOString(),
          // 不传 status
        })

      expect(res.status).toBe(201)
      expect(res.body.checkin.status).toBe('COMPLETED')
      expect(res.body.checkin.checkinDate).not.toBeNull() // 修复后两个字段都按 COMPLETED 走
    })

    it('显式 status=SKIPPED 时 checkinDate 为 null', async () => {
      const res = await request(app)
        .post('/api/user/checkins/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          planId, planType: 'REHAB',
          scheduledDate: new Date().toISOString(),
          status: 'SKIPPED',
        })

      expect(res.status).toBe(201)
      expect(res.body.checkin.status).toBe('SKIPPED')
      expect(res.body.checkin.checkinDate).toBeNull()
    })

    it('缺 planId 返回 400', async () => {
      const res = await request(app)
        .post('/api/user/checkins/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ planType: 'REHAB', scheduledDate: new Date().toISOString() })
      expect(res.status).toBe(400)
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .post('/api/user/checkins/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          planId: 'non-existent', planType: 'REHAB',
          scheduledDate: new Date().toISOString(),
        })
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404', async () => {
      const res = await request(app)
        .post('/api/user/checkins/')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          planId: otherPlanId, planType: 'REHAB',
          scheduledDate: new Date().toISOString(),
        })
      expect(res.status).toBe(404)
    })
  })

  describe('PUT /:id (更新)', () => {
    it('应更新打卡记录的 notes/rating/painLevel', async () => {
      const c = await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: new Date(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .put(`/api/user/checkins/${c.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ notes: '感觉好多了', rating: 5, painLevel: 1 })

      expect(res.status).toBe(200)
      expect(res.body.checkin.notes).toBe('感觉好多了')
      expect(res.body.checkin.rating).toBe(5)
      expect(res.body.checkin.painLevel).toBe(1)
    })

    it('从非 COMPLETED 改为 COMPLETED 时应自动填 checkinDate', async () => {
      const c = await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: new Date(), status: 'SKIPPED', checkinDate: null,
        },
      })

      const res = await request(app)
        .put(`/api/user/checkins/${c.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ status: 'COMPLETED' })

      expect(res.status).toBe(200)
      expect(res.body.checkin.checkinDate).not.toBeNull()
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .put('/api/user/checkins/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ notes: 'x' })
      expect(res.status).toBe(404)
    })

    it('别人的记录返回 404', async () => {
      const c = await prisma.dailyCheckin.create({
        data: {
          userId: otherId, planType: 'REHAB', userPlanId: otherPlanId,
          scheduledDate: new Date(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .put(`/api/user/checkins/${c.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ notes: 'x' })
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /:id', () => {
    it('应删除自己的打卡记录', async () => {
      const c = await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: new Date(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .delete(`/api/user/checkins/${c.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const after = await prisma.dailyCheckin.findUnique({ where: { id: c.id } })
      expect(after).toBeNull()
    })

    it('别人的记录返回 404', async () => {
      const c = await prisma.dailyCheckin.create({
        data: {
          userId: otherId, planType: 'REHAB', userPlanId: otherPlanId,
          scheduledDate: new Date(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .delete(`/api/user/checkins/${c.id}`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .delete('/api/user/checkins/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('GET /plan/:planId', () => {
    it('返回 { dateStr: status } map', async () => {
      const todayUtc = new Date()
      todayUtc.setUTCHours(0, 0, 0, 0)
      const yesterdayUtc = new Date(todayUtc)
      yesterdayUtc.setUTCDate(yesterdayUtc.getUTCDate() - 1)

      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: todayUtc, status: 'COMPLETED',
        },
      })
      await prisma.dailyCheckin.create({
        data: {
          userId, planType: 'REHAB', userPlanId: planId,
          scheduledDate: yesterdayUtc, status: 'SKIPPED',
        },
      })

      const res = await request(app)
        .get(`/api/user/checkins/plan/${planId}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(typeof res.body.checkins).toBe('object')
      const todayKey = todayUtc.toISOString().split('T')[0]
      const yesterdayKey = yesterdayUtc.toISOString().split('T')[0]
      expect(res.body.checkins[todayKey]).toBe('COMPLETED')
      expect(res.body.checkins[yesterdayKey]).toBe('SKIPPED')
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .get('/api/user/checkins/plan/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404', async () => {
      const res = await request(app)
        .get(`/api/user/checkins/plan/${otherPlanId}`)
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })
})
