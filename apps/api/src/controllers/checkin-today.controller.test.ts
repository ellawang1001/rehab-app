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

// 今日窗口内的安全时间点：用户时区(Asia/Shanghai)当天正午。
// 控制器的"今天"窗口按用户时区计算，直接用 new Date() 在本地午夜边界会落到窗口外。
const todayWindowDate = () => {
  const sh = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }) // YYYY-MM-DD
  return new Date(`${sh}T12:00:00+08:00`)
}

describe('CheckinToday Controller', () => {
  let userToken: string
  let userId: string
  let otherId: string
  let templateId: string
  let exerciseId: string

  beforeAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: ['today-user@test.com', 'today-other@test.com'] } },
    })

    const user = await prisma.user.create({
      data: { email: 'today-user@test.com', passwordHash: 'fake', role: 'USER' },
    })
    userId = user.id
    userToken = generateToken({ userId: user.id, email: user.email, role: 'USER' })

    const other = await prisma.user.create({
      data: { email: 'today-other@test.com', passwordHash: 'fake', role: 'USER' },
    })
    otherId = other.id

    const template = await prisma.rehabTemplate.create({
      data: {
        nameZh: 'TodayTpl', nameEn: 'TT', rehabType: 'REHAB', totalWeeks: 12,
      },
    })
    templateId = template.id

    const e = await prisma.exercise.create({
      data: {
        nameZh: 'TodayExercise', nameEn: 'TE', type: 'REHAB',
        descriptionZh: 'd', descriptionEn: 'd',
      },
    })
    exerciseId = e.id
  })

  afterAll(async () => {
    await prisma.userPlanExercise.deleteMany({ where: { exerciseId } })
    await prisma.dailyCheckin.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.exercise.deleteMany({ where: { id: exerciseId } })
    await prisma.rehabTemplate.deleteMany({ where: { id: templateId } })
    await prisma.user.deleteMany({ where: { id: { in: [userId, otherId] } } })
  })

  beforeEach(async () => {
    await prisma.dailyCheckin.deleteMany({ where: { userId: { in: [userId, otherId] } } })
    await prisma.userPlan.deleteMany({ where: { userId: { in: [userId, otherId] } } })
  })

  /**
   * Helper：创建一个从 90 天前开始的计划（确保"今天"在计划期内），
   * 并给它挂一个"每天都训练"(intervalDays=1) 的 planExercise，
   * 确保 hasTaskToday 始终返回 true，便于 dashboard/today 测试看到任务。
   */
  async function createActivePlanWithDailyExercise(uid: string = userId) {
    const ninetyDaysAgo = new Date()
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)
    const plan = await prisma.userPlan.create({
      data: {
        userId: uid, templateId, planType: 'REHAB', status: 'ACTIVE',
        startDate: ninetyDaysAgo,
        expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        userTimezone: 'Asia/Shanghai',
      },
    })
    await prisma.userPlanExercise.create({
      data: {
        userPlanId: plan.id, planType: 'REHAB', exerciseId,
        startWeek: 1, endWeek: 52,
        intervalDays: 1, // 每天都训练
        isActive: true,
      },
    })
    return plan
  }

  async function createActivePlanWithoutTodayTask(uid: string = userId) {
    // 计划存在但 planExercise 没有今天的任务（endWeek=1，已过）
    const start = new Date()
    start.setDate(start.getDate() - 365) // 1 年前开始
    const plan = await prisma.userPlan.create({
      data: {
        userId: uid, templateId, planType: 'REHAB', status: 'ACTIVE',
        startDate: start,
        expectedEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        userTimezone: 'Asia/Shanghai',
      },
    })
    await prisma.userPlanExercise.create({
      data: {
        userPlanId: plan.id, planType: 'REHAB', exerciseId,
        startWeek: 1, endWeek: 1, // 只第一周有任务，早过了
        scheduledDays: [0], // 只周日
        isActive: true,
      },
    })
    return plan
  }

  describe('权限校验', () => {
    it('无 token 返回 401', async () => {
      const res = await request(app).get('/api/user/checkins/today')
      expect(res.status).toBe(401)
    })
  })

  describe('GET /dashboard/overview', () => {
    it('无计划时返回空 dashboard', async () => {
      const res = await request(app)
        .get('/api/user/checkins/dashboard/overview')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.todayCheckins.pendingTasks).toEqual([])
      expect(res.body.todayCheckins.completedTasks).toEqual([])
      expect(res.body.todayCheckins.total).toBe(0)
    })

    it('有活跃计划且今天有任务未打卡时 pendingTasks 有内容', async () => {
      const plan = await createActivePlanWithDailyExercise()

      const res = await request(app)
        .get('/api/user/checkins/dashboard/overview')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.todayCheckins.pendingTasks.length).toBe(1)
      expect(res.body.todayCheckins.pendingTasks[0].planId).toBe(plan.id)
    })

    it('今天已打卡后该计划移到 completedTasks', async () => {
      const plan = await createActivePlanWithDailyExercise()
      // 创建今天的已完成 dailyCheckin
      await prisma.dailyCheckin.create({
        data: {
          userId, userPlanId: plan.id, planType: 'REHAB',
          scheduledDate: todayWindowDate(), checkinDate: new Date(),
          status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/dashboard/overview')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      // 已完成应在 completedTasks，不在 pendingTasks
      expect(res.body.todayCheckins.pendingTasks.find((t: any) => t.planId === plan.id)).toBeUndefined()
      expect(res.body.todayCheckins.completedTasks.find((t: any) => t.planId === plan.id)).toBeDefined()
    })
  })

  describe('GET /today/all', () => {
    it('无计划时返回空', async () => {
      const res = await request(app)
        .get('/api/user/checkins/today/all')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.pendingTasks).toEqual([])
      expect(res.body.completedTasks).toEqual([])
      expect(res.body.total).toBe(0)
    })

    it('每天训练的计划应进入 pendingTasks', async () => {
      await createActivePlanWithDailyExercise()

      const res = await request(app)
        .get('/api/user/checkins/today/all')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.pendingTasks.length).toBe(1)
      expect(res.body.total).toBe(1)
    })

    it('打卡后移到 completedTasks', async () => {
      const plan = await createActivePlanWithDailyExercise()
      await prisma.dailyCheckin.create({
        data: {
          userId, userPlanId: plan.id, planType: 'REHAB',
          scheduledDate: todayWindowDate(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/today/all')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.pendingTasks.length).toBe(0)
      expect(res.body.completedTasks.length).toBe(1)
      expect(res.body.total).toBe(1)
    })

    it('今天无任务的计划不在列表中', async () => {
      await createActivePlanWithoutTodayTask()

      const res = await request(app)
        .get('/api/user/checkins/today/all')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.pendingTasks.length).toBe(0)
      expect(res.body.completedTasks.length).toBe(0)
    })
  })

  describe('GET /today', () => {
    it('无计划时返回空任务列表', async () => {
      const res = await request(app)
        .get('/api/user/checkins/today')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.tasks).toEqual([])
      expect(res.body.total).toBe(0)
    })

    it('待打卡计划应出现', async () => {
      const plan = await createActivePlanWithDailyExercise()

      const res = await request(app)
        .get('/api/user/checkins/today')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.tasks.length).toBe(1)
      expect(res.body.tasks[0].planId).toBe(plan.id)
      expect(res.body.tasks[0].planType).toBe('REHAB')
    })

    it('打卡后 tasks 应为空', async () => {
      const plan = await createActivePlanWithDailyExercise()
      await prisma.dailyCheckin.create({
        data: {
          userId, userPlanId: plan.id, planType: 'REHAB',
          scheduledDate: todayWindowDate(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/today')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.tasks.length).toBe(0)
      expect(res.body.total).toBe(0)
    })

    it('不串别人的任务', async () => {
      await createActivePlanWithDailyExercise(otherId)

      const res = await request(app)
        .get('/api/user/checkins/today')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.tasks.length).toBe(0)
    })
  })

  describe('GET /today/completed', () => {
    it('无打卡时返回空', async () => {
      const res = await request(app)
        .get('/api/user/checkins/today/completed')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.status).toBe(200)
      expect(res.body.tasks).toEqual([])
      expect(res.body.total).toBe(0)
    })

    it('有今天 COMPLETED 打卡时返回对应任务', async () => {
      const plan = await createActivePlanWithDailyExercise()
      await prisma.dailyCheckin.create({
        data: {
          userId, userPlanId: plan.id, planType: 'REHAB',
          scheduledDate: todayWindowDate(), checkinDate: new Date(),
          status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/today/completed')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.tasks.length).toBe(1)
      expect(res.body.tasks[0].planId).toBe(plan.id)
      expect(res.body.total).toBe(1)
    })

    it('SKIPPED 打卡不应返回（只看 COMPLETED）', async () => {
      const plan = await createActivePlanWithDailyExercise()
      await prisma.dailyCheckin.create({
        data: {
          userId, userPlanId: plan.id, planType: 'REHAB',
          scheduledDate: todayWindowDate(), status: 'SKIPPED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/today/completed')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.tasks.length).toBe(0)
    })

    it('不串别人', async () => {
      const otherPlan = await createActivePlanWithDailyExercise(otherId)
      await prisma.dailyCheckin.create({
        data: {
          userId: otherId, userPlanId: otherPlan.id, planType: 'REHAB',
          scheduledDate: todayWindowDate(), status: 'COMPLETED',
        },
      })

      const res = await request(app)
        .get('/api/user/checkins/today/completed')
        .set('Authorization', `Bearer ${userToken}`)

      expect(res.body.tasks.length).toBe(0)
    })
  })
})
