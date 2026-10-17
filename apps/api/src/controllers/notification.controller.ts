import { validReminderTime } from '../lib/reminder-time.js'
import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取用户通知配置
 * GET /api/user/notification-preferences
 */
export async function getNotificationPreferences(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    let preferences = await prisma.userNotificationPreference.findUnique({
      where: { userId },
    })

    // 如果没有配置，创建默认配置（所有通知默认关闭）
    if (!preferences) {
      preferences = await prisma.userNotificationPreference.create({
        data: {
          userId,
          emailEnabled: false,
          checkinReminderTime: '09:00',
          missedCheckinAlert: false,
          weeklySummary: false,
          planCompletion: false,
        },
      })
    }

    res.json({ preferences })
  } catch (error) {
    console.error('获取通知配置失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取通知配置失败' })
  }
}

/**
 * 更新用户通知配置
 * PUT /api/user/notification-preferences
 */
export async function updateNotificationPreferences(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const {
      emailEnabled,
      checkinReminderTime,
      missedCheckinAlert,
      weeklySummary,
      planCompletion,
    } = req.body

    if (checkinReminderTime !== undefined && checkinReminderTime !== null && !validReminderTime(checkinReminderTime)) {
      res.status(400).json({ error: 'Reminder time must use HH:mm (00:00–23:59).' })
      return
    }
    const preferences = await prisma.userNotificationPreference.upsert({
      where: { userId },
      create: {
        userId,
        emailEnabled: emailEnabled ?? false,
        checkinReminderTime: checkinReminderTime ?? '09:00',
        missedCheckinAlert: missedCheckinAlert ?? false,
        weeklySummary: weeklySummary ?? false,
        planCompletion: planCompletion ?? false,
      },
      update: {
        ...(emailEnabled !== undefined && { emailEnabled }),
        ...(checkinReminderTime !== undefined && { checkinReminderTime }),
        ...(missedCheckinAlert !== undefined && { missedCheckinAlert }),
        ...(weeklySummary !== undefined && { weeklySummary }),
        ...(planCompletion !== undefined && { planCompletion }),
      },
    })

    res.json({ preferences, message: '通知配置更新成功' })
  } catch (error) {
    console.error('更新通知配置失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新通知配置失败' })
  }
}

/**
 * 检查并记录缺失打卡
 * POST /api/user/checkins/check-missed
 */
export async function checkMissedCheckins(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 获取用户所有进行中的计划
    const activePlans = await prisma.userPlan.findMany({
      where: {
        userId,
        status: 'ACTIVE',
      },
      include: {
        planExercises: {
          where: { isActive: true },
        },
      },
    })

    // 获取今天的日期范围
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // 一次性批量查询所有计划的今日打卡，避免 N+1
    const planIds = activePlans.map((p) => p.id)
    const allTodayCheckins = await prisma.userCheckin.findMany({
      where: {
        userId,
        userPlanId: { in: planIds },
        scheduledDate: {
          gte: today,
          lt: tomorrow,
        },
      },
    })
    const checkinsByPlan = new Map<string, typeof allTodayCheckins>()
    for (const c of allTodayCheckins) {
      if (!c.userPlanId) continue
      const arr = checkinsByPlan.get(c.userPlanId) || []
      arr.push(c)
      checkinsByPlan.set(c.userPlanId, arr)
    }

    // 检查每个计划的今日打卡情况
    for (const plan of activePlans) {
      const todayCheckins = checkinsByPlan.get(plan.id) || []

      // 如果有计划动作但没有完成打卡
      if (plan.planExercises.length > 0 && todayCheckins.length < plan.planExercises.length) {
        // 创建缺失打卡记录
        for (const exercise of plan.planExercises) {
          const existingCheckin = todayCheckins.find(c => c.exerciseId === exercise.exerciseId)
          if (!existingCheckin) {
            // 创建缺失打卡记录
            await prisma.userCheckin.create({
              data: {
                userId,
                userPlanId: plan.id,
                planType: plan.planType,
                exerciseId: exercise.exerciseId,
                scheduledDate: today,
                status: 'MISSED',
              },
            })
          } else if (existingCheckin.status === 'MISSED') {
            // 更新现有记录
            await prisma.userCheckin.update({
              where: { id: existingCheckin.id },
              data: {
                status: 'MISSED',
              },
            })
          }
        }
      }
    }

    res.json({
      message: '缺失打卡检查完成',
      checkedPlans: activePlans.length,
    })
  } catch (error) {
    console.error('检查缺失打卡失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '检查缺失打卡失败' })
  }
}

/**
 * 获取用户通知列表
 * GET /api/user/notifications
 */
export async function getNotifications(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { limit = 50, status } = req.query

    const where: any = { userId }
    if (status) {
      where.status = status
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit as string),
    })

    res.json({ notifications })
  } catch (error) {
    console.error('获取通知列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取通知列表失败' })
  }
}

/**
 * 标记通知为已读
 * PUT /api/user/notifications/:id/read
 */
export async function markNotificationAsRead(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { id } = req.params

    const notification = await prisma.notification.findFirst({
      where: { id, userId },
    })

    if (!notification) {
      res.status(404).json({ error: '通知不存在' })
      return
    }

    await prisma.notification.update({
      where: { id },
      data: { status: 'SENT' },
    })

    res.json({ message: '通知已标记为已读' })
  } catch (error) {
    console.error('标记通知失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '标记通知失败' })
  }
}
