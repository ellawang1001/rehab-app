import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 按周和天组织训练内容
 */
function organizeExercisesByWeekAndDay(
  exercises: any[],
  startDate: Date,
  currentWeek: number
): Record<string, Record<string, any[]>> {
  const result: Record<string, Record<string, any[]>> = {}
  let globalSessionCount = 0

  // 按周分组
  for (let week = 1; week <= 52; week++) {
    const weekExercises = exercises.filter(
      (ex) => ex.startWeek <= week && week <= ex.endWeek
    )

    if (weekExercises.length === 0) continue

    result[`week${week}`] = {}

    // 计算这一周的起始日期
    const weekStart = new Date(startDate)
    weekStart.setDate(weekStart.getDate() + (week - 1) * 7)

    // 按天分组 (0-6 代表这一周的第 0 天到第 6 天)
    for (let day = 0; day <= 6; day++) {
      const dayExercises = weekExercises.filter(
        (ex) => {
          if (!ex.scheduledDays) return false
          const days = typeof ex.scheduledDays === 'string'
            ? JSON.parse(ex.scheduledDays)
            : ex.scheduledDays
          return days.includes(day)
        }
      )

      if (dayExercises.length > 0) {
        // 计算具体日期
        const specificDate = new Date(weekStart)
        specificDate.setDate(weekStart.getDate() + day)
        const dateStr = specificDate.toISOString().split('T')[0]

        globalSessionCount++

        result[`week${week}`][`day${day}`] = dayExercises.map(ex => ({
          ...ex,
          scheduledDays: typeof ex.scheduledDays === 'string'
            ? JSON.parse(ex.scheduledDays)
            : ex.scheduledDays,
          date: dateStr,
          sessionNumber: globalSessionCount,
        }))
      }
    }
  }

  return result
}

/**
 * 获取单个用户计划详情（统一接口）
 * GET /api/user-plans/:id
 */
export async function getUserPlan(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId

    const plan = await prisma.userPlan.findFirst({
      where: { id, userId },
      select: {
        id: true,
        planType: true,
        status: true,
        startDate: true,
        surgeryDate: true,
        expectedEndDate: true,
        template: {
          select: {
            nameZh: true,
            nameEn: true,
            rehabType: true,
            totalWeeks: true,
          },
        },
        planExercises: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
            exerciseId: true,
            startWeek: true,
            endWeek: true,
            scheduledDays: true,
            weeklyFrequency: true,
            sets: true,
            reps: true,
            notes: true,
            sortOrder: true,
            exercise: {
              select: {
                id: true,
                nameZh: true,
                nameEn: true,
                descriptionZh: true,
                descriptionEn: true,
                mediaUrl: true,
                videoUrl: true,
              },
            },
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    })

    if (!plan) {
      res.status(404).json({ error: '计划不存在' })
      return
    }

    // 动态计算当前周数
    const now = new Date()
    const startDate = new Date(plan.surgeryDate || plan.startDate)
    const diffDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
    const calculatedCurrentWeek = Math.max(1, Math.floor(diffDays / 7) + 1)

    // 按周和天组织训练内容
    const exercisesByWeek = organizeExercisesByWeekAndDay(
      plan.planExercises || [],
      startDate,
      calculatedCurrentWeek
    )

    const result = {
      id: plan.id,
      planType: plan.planType,
      status: plan.status,
      startDate: plan.startDate,
      surgeryDate: plan.surgeryDate,
      expectedEndDate: plan.expectedEndDate,
      template: plan.template,
      currentWeek: calculatedCurrentWeek,
      exercisesByWeek,
    }

    res.json({ plan: result })
  } catch (error) {
    console.error('获取用户计划详情失败:', error)
    res.status(500).json({ error: '获取用户计划详情失败' })
  }
}

/**
 * 获取当天的训练内容（Today 视图专用 - 轻量级接口）
 * GET /api/user-plans/:id/today
 */
export async function getTodayTraining(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId
    const today = new Date().toISOString().split('T')[0]

    // 获取计划基本信息
    const plan = await prisma.userPlan.findFirst({
      where: { id, userId },
      select: {
        id: true,
        planType: true,
        status: true,
        startDate: true,
        surgeryDate: true,
        template: {
          select: {
            nameZh: true,
            nameEn: true,
            totalWeeks: true,
          },
        },
      },
    })

    if (!plan) {
      res.status(404).json({ error: '计划不存在' })
      return
    }

    // 计算当前是第几周（从手术日/开始日起算）
    const startDate = new Date(plan.surgeryDate || plan.startDate)
    const diffDays = Math.floor((new Date().getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
    const currentWeek = Math.max(1, Math.floor(diffDays / 7) + 1)

    // 计算今天是这周的第几天（0=周日，1=周一，...，6=周六）
    const currentDayOfWeek = new Date().getDay()

    // 查询可能包含今天训练的动作（先按周过滤）
    const potentialExercises = await prisma.userPlanExercise.findMany({
      where: {
        userPlanId: id,
        isActive: true,
        startWeek: { lte: currentWeek },
        endWeek: { gte: currentWeek },
      },
      include: {
        exercise: {
          select: {
            id: true,
            nameZh: true,
            nameEn: true,
            descriptionZh: true,
            descriptionEn: true,
            videoUrl: true,
            mediaUrl: true,
          },
        },
      },
      orderBy: { sortOrder: 'asc' },
    })

    // 应用层过滤：只保留今天（currentDayOfWeek）有训练的动作
    const todayExercises = potentialExercises.filter(ex => {
      if (!ex.scheduledDays) return false
      const days = typeof ex.scheduledDays === 'string'
        ? JSON.parse(ex.scheduledDays)
        : ex.scheduledDays
      return days.includes(currentDayOfWeek)
    })

    res.json({
      date: today,
      week: currentWeek,
      dayOfWeek: currentDayOfWeek,
      planType: plan.planType,
      status: plan.status,
      template: plan.template,
      exercises: todayExercises.map(ex => ({
        id: ex.id,
        exerciseId: ex.exerciseId,
        reps: ex.reps,
        sets: ex.sets,
        notes: ex.notes,
        exercise: ex.exercise,
      })),
    })
  } catch (error) {
    console.error('获取当天训练失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取当天训练失败' })
  }
}

/**
 * 获取用户计划列表（统一接口）
 * GET /api/user-plans
 */
export async function getUserPlans(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { status, planType } = req.query as {
      status?: 'all' | 'ACTIVE' | 'COMPLETED'
      planType?: 'all' | 'REHAB' | 'FITNESS'
    }

    // 构建 where 条件
    const where: any = { userId }
    if (status && status !== 'all') {
      where.status = status
    }
    if (planType && planType !== 'all') {
      where.planType = planType
    }

    // 查询计划列表 - 只返回前端需要的字段
    const plans = await prisma.userPlan.findMany({
      where,
      select: {
        id: true,
        planType: true,
        status: true,
        startDate: true,
        surgeryDate: true,
        expectedEndDate: true,
        createdAt: true,
        template: {
          select: {
            nameZh: true,
            nameEn: true,
          },
        },
      },
      orderBy: [
        // 进行中的计划优先（ACTIVE < COMPLETED）
        { status: 'asc' },
        // 康复计划优先（REHAB < FITNESS 字母顺序）
        { planType: 'asc' },
        // 同状态同类型内，创建时间新的在前
        { createdAt: 'desc' },
      ],
    })

    res.json({ plans })
  } catch (error) {
    console.error('获取用户计划列表失败:', error)
    res.status(500).json({ error: '获取用户计划列表失败' })
  }
}
