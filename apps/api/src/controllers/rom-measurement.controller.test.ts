import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import request from 'supertest'
import express from 'express'
import { PrismaClient } from '@prisma/client'
import romRoutes from '../routes/rom-measurement.routes.js'
import { generateToken } from '../utils/token.js'

const prisma = new PrismaClient()

const app = express()
app.use(express.json())
app.use('/api/user/rom-measurements', romRoutes)

describe('RomMeasurement Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let templateId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['rom-user@test.com', 'rom-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'rom-user@test.com', passwordHash: 'fake', role: 'USER', languagePreference: 'ZH' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'rom-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh: '测试 ROM 模板',
        nameEn: 'Test ROM Tpl',
        rehabType: 'REHAB',
        totalWeeks: 12,
        standardImageZh: 'https://cdn.example.com/zh.png',
        standardImageEn: 'https://cdn.example.com/en.png',
      },
    })
    templateId = template.id
  })

  afterAll(async () => {
    await prisma.userRomMeasurement.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.userPlan.deleteMany({
      where: { userId: { in: [userId, otherId] } },
    })
    await prisma.rehabTemplate.deleteMany({ where: { id: templateId } })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await prisma.userRomMeasurement.deleteMany({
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

  describe('权限校验', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app).get('/api/user/rom-measurements/')
      expect(res.status).toBe(401)
    })
  })

  describe('GET /weeks', () => {
    it('返回该用户测量过的周列表（去重 + 升序）', async () => {
      const plan = await createPlan(userId)
      // 创建多条记录：周 1 + 周 4，混合 bodyPart
      await prisma.userRomMeasurement.createMany({
        data: [
          { userId, userPlanId: plan.id, week: 4, bodyPart: 'knee', item: 'flexion', value: 90 },
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'flexion', value: 60 },
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'extension', value: 0 },
        ],
      })

      const res = await request(app)
        .get('/api/user/rom-measurements/weeks')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      // distinct week + bodyPart 共 2 条（week 1 knee, week 4 knee）
      expect(res.body.data.length).toBe(2)
      expect(res.body.data[0].week).toBe(1) // 升序
      expect(res.body.data[1].week).toBe(4)
    })

    it('userPlanId 筛选时仅返回指定计划的周', async () => {
      const plan1 = await createPlan(userId)
      const plan2 = await createPlan(userId)
      await prisma.userRomMeasurement.create({
        data: { userId, userPlanId: plan1.id, week: 1, bodyPart: 'knee', item: 'flexion', value: 60 },
      })
      await prisma.userRomMeasurement.create({
        data: { userId, userPlanId: plan2.id, week: 8, bodyPart: 'knee', item: 'flexion', value: 100 },
      })

      const res = await request(app)
        .get('/api/user/rom-measurements/weeks')
        .query({ userPlanId: plan1.id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
      expect(res.body.data[0].week).toBe(1)
    })
  })

  describe('GET /', () => {
    it('返回当前用户的全部测量数据（按 week/bodyPart/item 排序）', async () => {
      const plan = await createPlan(userId)
      await prisma.userRomMeasurement.createMany({
        data: [
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'flexion', value: 60 },
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'extension', value: 0 },
          { userId, userPlanId: plan.id, week: 4, bodyPart: 'knee', item: 'flexion', value: 90 },
        ],
      })

      const res = await request(app)
        .get('/api/user/rom-measurements/')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(3)
      // 排序：week asc, bodyPart asc, item asc
      // week 1 + extension (e<f), week 1 + flexion, week 4 + flexion
      expect(res.body.data[0].week).toBe(1)
      expect(res.body.data[0].item).toBe('extension')
      expect(res.body.data[1].item).toBe('flexion')
      expect(res.body.data[2].week).toBe(4)
    })

    it('week 筛选生效', async () => {
      const plan = await createPlan(userId)
      await prisma.userRomMeasurement.createMany({
        data: [
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'flexion', value: 60 },
          { userId, userPlanId: plan.id, week: 4, bodyPart: 'knee', item: 'flexion', value: 90 },
        ],
      })

      const res = await request(app)
        .get('/api/user/rom-measurements/')
        .query({ week: 1 })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
      expect(res.body.data[0].week).toBe(1)
    })

    it('bodyPart 筛选生效', async () => {
      const plan = await createPlan(userId)
      await prisma.userRomMeasurement.createMany({
        data: [
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'flexion', value: 60 },
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'shoulder', item: 'abduction', value: 100 },
        ],
      })

      const res = await request(app)
        .get('/api/user/rom-measurements/')
        .query({ bodyPart: 'shoulder' })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
      expect(res.body.data[0].bodyPart).toBe('shoulder')
    })
  })

  describe('POST /batch', () => {
    it('应批量插入测量数据', async () => {
      const plan = await createPlan(userId)
      const res = await request(app)
        .post('/api/user/rom-measurements/batch')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          userPlanId: plan.id,
          week: 4,
          bodyPart: 'knee',
          measurements: [
            { item: 'flexion', value: 90 },
            { item: 'extension', value: 0, notes: '无受限' },
          ],
        })

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(2)
      expect(res.body.data.find((m: any) => m.item === 'flexion').value).toBe(90)
      expect(res.body.data.find((m: any) => m.item === 'extension').notes).toBe('无受限')
    })

    it('再次 batch 同样 (week,bodyPart,item) 应 upsert 更新而非新增', async () => {
      const plan = await createPlan(userId)
      // 第一次
      await request(app)
        .post('/api/user/rom-measurements/batch')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          userPlanId: plan.id, week: 4, bodyPart: 'knee',
          measurements: [{ item: 'flexion', value: 80 }],
        })
      // 第二次（同 week+bodyPart+item，新值）
      await request(app)
        .post('/api/user/rom-measurements/batch')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          userPlanId: plan.id, week: 4, bodyPart: 'knee',
          measurements: [{ item: 'flexion', value: 95 }],
        })

      const records = await prisma.userRomMeasurement.findMany({
        where: { userPlanId: plan.id, week: 4, bodyPart: 'knee', item: 'flexion' },
      })
      expect(records.length).toBe(1)
      expect(records[0].value).toBe(95)
    })

    it('value 为 null 的项应被跳过', async () => {
      const plan = await createPlan(userId)
      const res = await request(app)
        .post('/api/user/rom-measurements/batch')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          userPlanId: plan.id, week: 4, bodyPart: 'knee',
          measurements: [
            { item: 'flexion', value: 90 },
            { item: 'extension', value: null }, // 跳过
            { item: 'rotation' }, // value undefined，跳过
          ],
        })

      expect(res.status).toBe(200)
      expect(res.body.data.length).toBe(1)
      expect(res.body.data[0].item).toBe('flexion')
    })

    it('缺必要参数返回 400', async () => {
      const res = await request(app)
        .post('/api/user/rom-measurements/batch')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ userPlanId: 'x' }) // 缺 week/bodyPart/measurements

      expect(res.status).toBe(400)
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .post('/api/user/rom-measurements/batch')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          userPlanId: 'non-existent', week: 4, bodyPart: 'knee',
          measurements: [{ item: 'flexion', value: 90 }],
        })

      expect(res.status).toBe(404)
    })

    it('别人的计划返回 404', async () => {
      const otherPlan = await createPlan(otherId)
      const res = await request(app)
        .post('/api/user/rom-measurements/batch')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          userPlanId: otherPlan.id, week: 4, bodyPart: 'knee',
          measurements: [{ item: 'flexion', value: 90 }],
        })

      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /:id', () => {
    it('应删除自己的记录', async () => {
      const plan = await createPlan(userId)
      const m = await prisma.userRomMeasurement.create({
        data: { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'flexion', value: 60 },
      })

      const res = await request(app)
        .delete(`/api/user/rom-measurements/${m.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      const after = await prisma.userRomMeasurement.findUnique({ where: { id: m.id } })
      expect(after).toBeNull()
    })

    it('别人的记录返回 404', async () => {
      const otherPlan = await createPlan(otherId)
      const m = await prisma.userRomMeasurement.create({
        data: { userId: otherId, userPlanId: otherPlan.id, week: 1, bodyPart: 'knee', item: 'flexion', value: 60 },
      })

      const res = await request(app)
        .delete(`/api/user/rom-measurements/${m.id}`)
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(404)
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .delete('/api/user/rom-measurements/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('GET /compare', () => {
    it('缺 userPlanId 返回 400', async () => {
      const res = await request(app)
        .get('/api/user/rom-measurements/compare')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(400)
    })

    it('计划不存在返回 404', async () => {
      const res = await request(app)
        .get('/api/user/rom-measurements/compare')
        .query({ userPlanId: 'non-existent' })
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(404)
    })

    it('应按 week+bodyPart 组织 + 返回中文标准图（用户语言为 ZH）', async () => {
      const plan = await createPlan(userId)
      await prisma.userRomMeasurement.createMany({
        data: [
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'flexion', value: 60 },
          { userId, userPlanId: plan.id, week: 1, bodyPart: 'knee', item: 'extension', value: 0 },
          { userId, userPlanId: plan.id, week: 4, bodyPart: 'knee', item: 'flexion', value: 90 },
        ],
      })

      const res = await request(app)
        .get('/api/user/rom-measurements/compare')
        .query({ userPlanId: plan.id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.measurements.length).toBe(3)
      expect(res.body.data.organizedData.length).toBe(2) // 1-knee 和 4-knee 两组
      const w1 = res.body.data.organizedData.find((g: any) => g.week === 1 && g.bodyPart === 'knee')
      expect(w1.items.flexion.value).toBe(60)
      expect(w1.items.extension.value).toBe(0)
      // languagePreference=ZH → 用 standardImageZh
      expect(res.body.data.standardImage).toBe('https://cdn.example.com/zh.png')
    })

    it('用户语言为 EN 时返回英文标准图', async () => {
      // 临时把用户语言改为 EN
      await prisma.user.update({
        where: { id: userId },
        data: { languagePreference: 'EN' },
      })

      const plan = await createPlan(userId)

      const res = await request(app)
        .get('/api/user/rom-measurements/compare')
        .query({ userPlanId: plan.id })
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.data.standardImage).toBe('https://cdn.example.com/en.png')

      // 恢复 ZH 避免影响后续测试
      await prisma.user.update({
        where: { id: userId },
        data: { languagePreference: 'ZH' },
      })
    })
  })
})
