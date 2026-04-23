import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { toUserTimezoneUtc, getTodayStr, getDayInPlan, hasTaskToday, getCurrentWeek } from '../lib/date.js'

/**
 * 获取 Dashboard 概览数据（仅今日打卡数据）
 * GET /api/user/checkins/dashboard/overview
 */
export async function getDashboardOverview(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // Get user's timezone from active plans (use first plan's timezone or default)
    const activePlans = await prisma.userPlan.findFirst({
      where: { userId, status: 'ACTIVE' },
      select: { userTimezone: true },
    })
    const timezone = activePlans?.userTimezone || 'Asia/Shanghai'

    // Get today's date in user's timezone
    const todayStr = getTodayStr(timezone)
    const today = toUserTimezoneUtc(todayStr, timezone)
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

    // Get active plans with exercises
    const plans = await prisma.userPlan.findMany({
      where: {
        userId,
        status: 'ACTIVE',
      },
      include: {
        template: {
          select: {
            id: true,
            nameZh: true,
            nameEn: true,
            rehabType: true,
          },
        },
        planExercises: {
          where: {
            isActive: true,
          },
          select: {
            exerciseId: true,
            scheduledDays: true,
            intervalDays: true,
            startWeek: true,
            endWeek: true,
          },
        },
      },
      take: 20,
    })

    // Get completed checkins for today
    const completedCheckins = await prisma.dailyCheckin.findMany({
      where: {
        userId,
        scheduledDate: {
          gte: today,
          lt: tomorrow,
        },
        status: 'COMPLETED',
      },
      select: {
        userPlanId: true,
      },
    })

    const completedTaskPlanIds = new Set<string>()
    completedCheckins.forEach((checkin: any) => {
      if (checkin.userPlanId) completedTaskPlanIds.add(checkin.userPlanId)
    })

    const pendingTasks: any[] = []

    for (const plan of plans) {
      // Calculate dayInPlan using user's timezone
      const startDate = plan.surgeryDate || plan.startDate
      const startDateStr = startDate.toISOString().split('T')[0]
      const dayInPlan = getDayInPlan(startDateStr, timezone, todayStr)
      const currentWeek = getCurrentWeek(dayInPlan)

      // Check if any exercise is scheduled for today
      let hasTodayTask = false
      for (const pe of plan.planExercises) {
        if (currentWeek >= pe.startWeek && currentWeek <= pe.endWeek) {
          if (hasTaskToday(dayInPlan, pe)) {
            hasTodayTask = true
            break
          }
        }
      }

      if (hasTodayTask && !completedTaskPlanIds.has(plan.id)) {
        pendingTasks.push({
          planId: plan.id,
          planType: plan.planType,
          planName: plan.template.nameZh,
          nameZh: plan.template.nameZh,
          nameEn: plan.template.nameEn,
        })
      }
      if (hasTodayTask && completedTaskPlanIds.has(plan.id)) {
        completedTaskPlanIds.add(plan.id)
      }
    }

    const completedTasks: any[] = []
    plans.forEach((plan: any) => {
      if (completedTaskPlanIds.has(plan.id)) {
        completedTasks.push({
          planId: plan.id,
          planType: plan.planType,
          planName: plan.template.nameZh,
          nameZh: plan.template.nameZh,
          nameEn: plan.template.nameEn,
        })
      }
    })

    res.json({
      todayCheckins: {
        date: todayStr,
        pendingTasks,
        completedTasks,
        total: pendingTasks.length,
      },
    })
  } catch (error) {
    console.error('获取 Dashboard 概览失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取 Dashboard 概览失败' })
  }
}

/**
 * 获取今日打卡任务（合并 pending 和 completed）
 * GET /api/user/checkins/today/all
 */
export async function getTodayCheckinsAll(req: Request, res: Response): Promise<void> {
  const userId = (req as any).user?.userId

  try {
    // Get user's timezone from active plans
    const activePlan = await prisma.userPlan.findFirst({
      where: { userId, status: 'ACTIVE' },
      select: { userTimezone: true },
    })
    const timezone = activePlan?.userTimezone || 'Asia/Shanghai'

    // Get today's date in user's timezone
    const todayStr = getTodayStr(timezone)
    const today = toUserTimezoneUtc(todayStr, timezone)
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

    // Get user's active plans
    const [activePlans, completedCheckins] = await Promise.all([
      prisma.userPlan.findMany({
        where: {
          userId,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          planType: true,
          startDate: true,
          surgeryDate: true,
          userTimezone: true,
          template: {
            select: {
              nameZh: true,
              nameEn: true,
            },
          },
          planExercises: {
            where: {
              isActive: true,
            },
            select: {
              scheduledDays: true,
              intervalDays: true,
              startWeek: true,
              endWeek: true,
            },
          },
        },
        take: 20,
      }),
      prisma.dailyCheckin.findMany({
        where: {
          userId,
          scheduledDate: {
            gte: today,
            lt: tomorrow,
          },
          status: 'COMPLETED',
        },
        select: {
          userPlanId: true,
        },
      }),
    ])

    // Build set of completed plan IDs
    const completedPlanIds = new Set(
      completedCheckins.map(c => c.userPlanId)
    )

    // Generate today's tasks using interval mode
    const allTasks = activePlans
      .filter((plan) => {
        const planTimezone = plan.userTimezone || timezone
        const startDate = plan.surgeryDate || plan.startDate
        const startDateStr = startDate.toISOString().split('T')[0]
        const dayInPlan = getDayInPlan(startDateStr, planTimezone, todayStr)
        if (dayInPlan < 0) return false

        const currentWeek = getCurrentWeek(dayInPlan)

        // Check if any exercise is scheduled for today
        return plan.planExercises.some((pe: any) => {
          if (pe.startWeek > currentWeek || pe.endWeek < currentWeek) return false
          return hasTaskToday(dayInPlan, pe)
        })
      })
      .map((plan) => ({
        planId: plan.id,
        planType: plan.planType,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
      }))

    // Filter into pending and completed
    const pendingTasks = allTasks.filter(task => !completedPlanIds.has(task.planId))
    const completedTasks = allTasks.filter(task => completedPlanIds.has(task.planId))

    res.json({
      date: todayStr,
      pendingTasks,
      completedTasks,
      total: allTasks.length,
    })
  } catch (error) {
    console.error('获取今日打卡任务失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
      userId,
    })
    res.status(500).json({ error: '获取今日打卡任务失败', details: error instanceof Error ? error.message : '未知错误' })
  }
}

/**
 * 获取今日打卡任务（按计划级别）
 * GET /api/user/checkins/today
 */
export async function getTodayCheckins(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // Get user's timezone from active plans
    const activePlan = await prisma.userPlan.findFirst({
      where: { userId, status: 'ACTIVE' },
      select: { userTimezone: true },
    })
    const timezone = activePlan?.userTimezone || 'Asia/Shanghai'

    // Get today's date in user's timezone
    const todayStr = getTodayStr(timezone)
    const today = toUserTimezoneUtc(todayStr, timezone)
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

    // Get user's active plans
    const [activePlans, completedCheckins] = await Promise.all([
      prisma.userPlan.findMany({
        where: {
          userId,
          status: 'ACTIVE',
        },
        include: {
          template: {
            select: {
              id: true,
              nameZh: true,
              nameEn: true,
              rehabType: true,
            },
          },
          planExercises: {
            where: {
              isActive: true,
            },
            select: {
              exerciseId: true,
              scheduledDays: true,
              intervalDays: true,
              startWeek: true,
              endWeek: true,
            },
          },
        },
        take: 20,
      }),
      prisma.dailyCheckin.findMany({
        where: {
          userId,
          scheduledDate: {
            gte: today,
            lt: tomorrow,
          },
          status: 'COMPLETED',
        },
        select: {
          userPlanId: true,
        },
      }),
    ])

    // Generate today's tasks
    const todayTasks = activePlans
      .filter((plan) => {
        const startDate = plan.surgeryDate || plan.startDate
        const startDateStr = startDate.toISOString().split('T')[0]
        const dayInPlan = getDayInPlan(startDateStr, timezone, todayStr)
        if (dayInPlan < 0) return false

        const currentWeek = getCurrentWeek(dayInPlan)

        // Check if any exercise is scheduled for today
        return plan.planExercises.some((pe: any) => {
          if (pe.startWeek > currentWeek || pe.endWeek < currentWeek) return false
          return hasTaskToday(dayInPlan, pe)
        })
      })
      .map((plan) => ({
        planId: plan.id,
        planType: plan.planType,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
      }))

    // Build set of completed plan IDs
    const completedPlanIds = new Set(
      completedCheckins.map(c => c.userPlanId)
    )

    // Filter out completed plans
    const filteredTasks = todayTasks.filter(task => {
      return !completedPlanIds.has(task.planId)
    })

    res.json({
      date: todayStr,
      tasks: filteredTasks,
      total: filteredTasks.length,
    })
  } catch (error) {
    console.error('获取今日打卡任务失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取今日打卡任务失败' })
  }
}

/**
 * 获取今日已完成打卡的计划
 * GET /api/user/checkins/today/completed
 */
export async function getTodayCompletedCheckins(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 获取当地日期的字符串（避免时区问题）
    const now = new Date()
    const todayStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })

    // 创建当天 0 点和明天的 Date 对象用于查询
    const today = new Date(todayStr + 'T00:00:00')
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // 获取今天已完成的打卡记录
    const completedCheckins = await prisma.dailyCheckin.findMany({
      where: {
        userId,
        scheduledDate: {
          gte: today,
          lt: tomorrow,
        },
        status: 'COMPLETED',
      },
      include: {
        userPlan: {
          include: {
            template: true,
          },
        },
      },
    })

    // 转换为任务列表
    const completedTasks = completedCheckins.map((checkin) => ({
      planId: checkin.userPlanId!,
      planType: checkin.planType as 'REHAB' | 'FITNESS',
      planName: checkin.userPlan?.template.nameZh || '未知计划',
      nameZh: checkin.userPlan?.template.nameZh || '未知计划',
      nameEn: checkin.userPlan?.template.nameEn,
    }))

    res.json({
      date: todayStr,
      tasks: completedTasks,
      total: completedTasks.length,
    })
  } catch (error) {
    console.error('获取今日已完成打卡任务失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取今日已完成打卡任务失败' })
  }
}
