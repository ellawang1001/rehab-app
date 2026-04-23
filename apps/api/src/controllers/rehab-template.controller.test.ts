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

describe('RehabTemplate Controller', () => {
  let adminToken: string
  let userToken: string
  let adminId: string
  let userId: string
  let exerciseId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['rtpl-admin@test.com', 'rtpl-user@test.com'] } },
    })

    const admin = await prisma.user.create({
      data: { email: 'rtpl-admin@test.com', passwordHash: 'fake', role: 'ADMIN' },
    })
    adminId = admin.id
    adminToken = generateToken({ userId: admin.id, email: admin.email, role: 'ADMIN' })

    const user = await prisma.user.create({
      data: { email: 'rtpl-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    // 创建一个 Exercise 用于"添加动作到模板"
    const e = await prisma.exercise.create({
      data: {
        nameZh: 'RtplTestExercise', nameEn: 'RtplTestExercise',
        type: 'REHAB', descriptionZh: 'd', descriptionEn: 'd',
      },
    })
    exerciseId = e.id
  })

  afterAll(async () => {
    // 清理顺序：先描述/动作关联，再模板，再 exercise，再 user
    await prisma.rehabTemplateDescription.deleteMany({
      where: { template: { nameZh: { startsWith: 'RtplTest' } } },
    })
    await prisma.rehabTemplateExercise.deleteMany({
      where: { exerciseId },
    })
    await prisma.rehabTemplate.deleteMany({
      where: { nameZh: { startsWith: 'RtplTest' } },
    })
    await prisma.exercise.deleteMany({ where: { id: exerciseId } })
    await prisma.user.deleteMany({ where: { id: { in: [adminId, userId] } } })
  })

  beforeEach(async () => {
    // 清掉本测试创建的模板（注意：descriptions/exercises 通过 onDelete: Cascade 自动级联）
    await prisma.rehabTemplate.deleteMany({
      where: { nameZh: { startsWith: 'RtplTest' } },
    })
  })

  describe('权限校验', () => {
    it('GET 无 token 返回 401', async () => {
      const res = await request(app).get('/api/admin/rehab-templates')
      expect(res.status).toBe(401)
    })

    it('GET 普通用户返回 403', async () => {
      const res = await request(app)
        .get('/api/admin/rehab-templates')
        .set('Authorization', `Bearer ${userToken}`)
      expect(res.status).toBe(403)
    })
  })

  describe('GET /rehab-templates', () => {
    it('应返回所有模板（含 inactive）', async () => {
      await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTest1', nameEn: 'RT1', rehabType: 'REHAB', totalWeeks: 12, isActive: true },
      })
      await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTest2', nameEn: 'RT2', rehabType: 'REHAB', totalWeeks: 12, isActive: false },
      })

      const res = await request(app)
        .get('/api/admin/rehab-templates')
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      const ours = res.body.templates.filter((t: any) => t.nameZh.startsWith('RtplTest'))
      expect(ours.length).toBe(2)
    })
  })

  describe('POST /rehab-templates', () => {
    it('应创建模板', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          nameZh: 'RtplTestCreate', nameEn: 'RTC', rehabType: 'REHAB',
          descriptionZh: '说明', recoveryLevel: 80, bodyPart: 'knee',
        })

      expect(res.status).toBe(201)
      expect(res.body.template.nameZh).toBe('RtplTestCreate')
      expect(res.body.template.recoveryLevel).toBe(80)
      expect(res.body.template.bodyPart).toBe('knee')
    })

    it('未传 nameEn 时用 nameZh 兜底', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: 'RtplTestFallback', rehabType: 'REHAB' })

      expect(res.status).toBe(201)
      expect(res.body.template.nameEn).toBe('RtplTestFallback')
    })

    it('缺 nameZh 返回 400', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ rehabType: 'REHAB' })
      expect(res.status).toBe(400)
    })

    it('缺 rehabType 返回 400', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-templates')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ nameZh: 'RtplTest' })
      expect(res.status).toBe(400)
    })
  })

  describe('GET /rehab-templates/:id', () => {
    it('返回模板详情含 exercises/descriptions/creator', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestDetail', nameEn: 'RTD', rehabType: 'REHAB', totalWeeks: 12, createdBy: adminId },
      })

      const res = await request(app)
        .get(`/api/admin/rehab-templates/${t.id}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body.template.id).toBe(t.id)
      expect(res.body.template).toHaveProperty('exercises')
      expect(res.body.template).toHaveProperty('descriptions')
      expect(res.body.template).toHaveProperty('creator')
      expect(res.body.template.creator.id).toBe(adminId)
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .get('/api/admin/rehab-templates/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('PUT /rehab-templates/:id', () => {
    it('应更新指定字段，未传字段不变', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestUpd', nameEn: 'RTU', rehabType: 'REHAB', totalWeeks: 12, recoveryLevel: 50 },
      })

      const res = await request(app)
        .put(`/api/admin/rehab-templates/${t.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ recoveryLevel: 90 })

      expect(res.status).toBe(200)
      expect(res.body.template.recoveryLevel).toBe(90)
      expect(res.body.template.nameZh).toBe('RtplTestUpd') // 未传保持
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .put('/api/admin/rehab-templates/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ recoveryLevel: 80 })
      expect(res.status).toBe(404)
    })
  })

  describe('PUT /rehab-templates/:id/status', () => {
    it('应切换 isActive', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestStatus', nameEn: 'RTS', rehabType: 'REHAB', totalWeeks: 12, isActive: false },
      })

      const res = await request(app)
        .put(`/api/admin/rehab-templates/${t.id}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: true })

      expect(res.status).toBe(200)
      expect(res.body.template.isActive).toBe(true)
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .put('/api/admin/rehab-templates/non-existent/status')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ isActive: true })
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /rehab-templates/:id', () => {
    it('应删除空模板', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestDel', nameEn: 'RTD', rehabType: 'REHAB', totalWeeks: 12 },
      })

      const res = await request(app)
        .delete(`/api/admin/rehab-templates/${t.id}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      const after = await prisma.rehabTemplate.findUnique({ where: { id: t.id } })
      expect(after).toBeNull()
    })

    it('被用户计划使用时返回 400', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestUsed', nameEn: 'RTU2', rehabType: 'REHAB', totalWeeks: 12 },
      })
      const plan = await prisma.userPlan.create({
        data: {
          userId, templateId: t.id, planType: 'REHAB', status: 'ACTIVE',
          startDate: new Date(), expectedEndDate: new Date(),
        },
      })

      const res = await request(app)
        .delete(`/api/admin/rehab-templates/${t.id}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(400)
      expect(res.body.error).toContain('已有 1 个用户计划')

      // cleanup
      await prisma.userPlan.delete({ where: { id: plan.id } })
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .delete('/api/admin/rehab-templates/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
      expect(res.status).toBe(404)
    })
  })

  describe('POST /rehab-templates/:id/exercises (添加动作)', () => {
    it('应添加动作到模板', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestExAdd', nameEn: 'RTEA', rehabType: 'REHAB', totalWeeks: 12 },
      })

      const res = await request(app)
        .post(`/api/admin/rehab-templates/${t.id}/exercises`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ exerciseId, startWeek: 1, endWeek: 4, dailyFrequencyZh: '每天 3 次' })

      expect(res.status).toBe(201)
      expect(res.body.templateExercise.exerciseId).toBe(exerciseId)
      expect(res.body.templateExercise.startWeek).toBe(1)
      expect(res.body.templateExercise.endWeek).toBe(4)
    })

    it('intervalDays 时应自动生成 dailyFrequency 文案', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestInterval', nameEn: 'RTI', rehabType: 'REHAB', totalWeeks: 12 },
      })

      const res = await request(app)
        .post(`/api/admin/rehab-templates/${t.id}/exercises`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ exerciseId, startWeek: 1, endWeek: 4, intervalDays: 2 })

      expect(res.status).toBe(201)
      expect(res.body.templateExercise.dailyFrequencyZh).toBe('每2天一次')
      expect(res.body.templateExercise.dailyFrequencyEn).toBe('Every 2 days')
    })

    it('缺 exerciseId 返回 400', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestMissing', nameEn: 'RTM', rehabType: 'REHAB', totalWeeks: 12 },
      })
      const res = await request(app)
        .post(`/api/admin/rehab-templates/${t.id}/exercises`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ startWeek: 1, endWeek: 4 })
      expect(res.status).toBe(400)
    })

    it('startWeek > endWeek 返回 400', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestBadWeek', nameEn: 'RTB', rehabType: 'REHAB', totalWeeks: 12 },
      })
      const res = await request(app)
        .post(`/api/admin/rehab-templates/${t.id}/exercises`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ exerciseId, startWeek: 10, endWeek: 5 })
      expect(res.status).toBe(400)
      expect(res.body.error).toBe('开始周数不能大于结束周数')
    })

    it('endWeek > 52 返回 400', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestOver', nameEn: 'RTO', rehabType: 'REHAB', totalWeeks: 12 },
      })
      const res = await request(app)
        .post(`/api/admin/rehab-templates/${t.id}/exercises`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ exerciseId, startWeek: 0, endWeek: 100 })
      expect(res.status).toBe(400)
    })

    it('模板不存在返回 404', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-templates/non-existent/exercises')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ exerciseId, startWeek: 1, endWeek: 4 })
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /rehab-templates/:templateId/exercises/:exerciseId', () => {
    it('应删除模板下的指定动作', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestExDel', nameEn: 'RTED', rehabType: 'REHAB', totalWeeks: 12 },
      })
      await prisma.rehabTemplateExercise.create({
        data: { templateId: t.id, exerciseId, startWeek: 1, endWeek: 4 },
      })

      const res = await request(app)
        .delete(`/api/admin/rehab-templates/${t.id}/exercises/${exerciseId}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      const after = await prisma.rehabTemplateExercise.findFirst({
        where: { templateId: t.id, exerciseId },
      })
      expect(after).toBeNull()
    })

    it('动作不存在时也返回 200（deleteMany 不报错）', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestExEmpty', nameEn: 'RTEE', rehabType: 'REHAB', totalWeeks: 12 },
      })

      const res = await request(app)
        .delete(`/api/admin/rehab-templates/${t.id}/exercises/${exerciseId}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
    })
  })

  describe('POST /rehab-templates/:id/descriptions', () => {
    it('应添加描述', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestDesc', nameEn: 'RTDC', rehabType: 'REHAB', totalWeeks: 12 },
      })

      const res = await request(app)
        .post(`/api/admin/rehab-templates/${t.id}/descriptions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ titleZh: '注意事项', contentZh: '不要剧烈运动', sortOrder: 1 })

      expect(res.status).toBe(201)
      expect(res.body.description.titleZh).toBe('注意事项')
      expect(res.body.description.contentZh).toBe('不要剧烈运动')
      expect(res.body.description.titleEn).toBe('注意事项') // 兜底
    })

    it('缺 titleZh 返回 400', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestNoTitle', nameEn: 'RTNT', rehabType: 'REHAB', totalWeeks: 12 },
      })
      const res = await request(app)
        .post(`/api/admin/rehab-templates/${t.id}/descriptions`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ contentZh: '说明' })
      expect(res.status).toBe(400)
    })

    it('模板不存在返回 404', async () => {
      const res = await request(app)
        .post('/api/admin/rehab-templates/non-existent/descriptions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ titleZh: '说明' })
      expect(res.status).toBe(404)
    })
  })

  describe('PUT /rehab-templates/descriptions/:id', () => {
    it('应更新描述', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestDescUpd', nameEn: 'RTDU', rehabType: 'REHAB', totalWeeks: 12 },
      })
      const d = await prisma.rehabTemplateDescription.create({
        data: { templateId: t.id, titleZh: '原标题', titleEn: 'Original' },
      })

      const res = await request(app)
        .put(`/api/admin/rehab-templates/descriptions/${d.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ titleZh: '新标题', contentZh: '新内容' })

      expect(res.status).toBe(200)
      expect(res.body.description.titleZh).toBe('新标题')
      expect(res.body.description.contentZh).toBe('新内容')
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .put('/api/admin/rehab-templates/descriptions/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ titleZh: 'x' })
      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /rehab-templates/descriptions/:id', () => {
    it('应删除描述', async () => {
      const t = await prisma.rehabTemplate.create({
        data: { nameZh: 'RtplTestDescDel', nameEn: 'RTDD', rehabType: 'REHAB', totalWeeks: 12 },
      })
      const d = await prisma.rehabTemplateDescription.create({
        data: { templateId: t.id, titleZh: '待删', titleEn: 'ToDel' },
      })

      const res = await request(app)
        .delete(`/api/admin/rehab-templates/descriptions/${d.id}`)
        .set('Authorization', `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      const after = await prisma.rehabTemplateDescription.findUnique({ where: { id: d.id } })
      expect(after).toBeNull()
    })

    it('不存在返回 404', async () => {
      const res = await request(app)
        .delete('/api/admin/rehab-templates/descriptions/non-existent')
        .set('Authorization', `Bearer ${adminToken}`)
      expect(res.status).toBe(404)
    })
  })
})
