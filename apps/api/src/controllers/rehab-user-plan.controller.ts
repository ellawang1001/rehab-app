import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { checkAndSendPlanCompletion } from '../lib/scheduler.js'
import { toUserTimezoneUtc, getTodayStr, getDayInPlan, hasTaskToday, getCurrentWeek } from '../lib/date.js'

/**
 * 生成训练计划
 * POST /api/user/rehab-plans/generate
 */
export async function generateRehabPlan(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { surgeryDate, templateId, startDate, userTimezone, side } = req.body

    if (!surgeryDate || !templateId) {
      res.status(400).json({ error: '恢复起始日和模板 ID 是必填项' })
      return
    }

    // Validate template exists
    const template = await prisma.rehabTemplate.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      res.status(404).json({ error: '训练计划模板不存在' })
      return
    }

    // Check if user already has an active plan with the same template
    const existingPlan = await prisma.userPlan.findFirst({
      where: {
        userId,
        planType: 'REHAB',
        templateId,
        status: 'ACTIVE',
      },
    })

    if (existingPlan) {
      res.status(400).json({
        error: 'DUPLICATE_REHAB_PLAN',
        message: '您已有进行中的同一训练计划，无法重复创建'
      })
      return
    }

    // Get max endWeek from template exercises
    const templateExercises = await prisma.rehabTemplateExercise.findMany({
      where: { templateId },
      select: { endWeek: true, intervalDays: true },
    })

    // Calculate total weeks: take the max endWeek value
    const maxEndWeek = templateExercises.length > 0
      ? Math.max(...templateExercises.map((te: any) => te.endWeek))
      : template.totalWeeks

    // Use user's timezone or default to Asia/Shanghai
    const timezone = userTimezone || 'Asia/Shanghai'

    // Validate surgery date: plan start date cannot exceed surgery date + total weeks
    const surgeryDateObj = new Date(surgeryDate)
    const todayStr = getTodayStr(timezone)
    const today = toUserTimezoneUtc(todayStr, timezone)
    const maxStartDate = new Date(surgeryDateObj)
    maxStartDate.setDate(maxStartDate.getDate() + (maxEndWeek * 7))

    if (today > maxStartDate) {
      res.status(400).json({
        error: 'SURGERY_DATE_TOO_EARLY',
        message: '恢复起始日过早',
        details: {
          maxEndWeek,
          maxStartDate: maxStartDate.toISOString().split('T')[0]
        }
      })
      return
    }

    // Calculate expected end date using interval mode logic
    const start = surgeryDateObj
    const expectedEndDate = new Date(start)
    expectedEndDate.setDate(expectedEndDate.getDate() + (maxEndWeek * 7))

    // Use transaction to ensure atomicity
    const userPlan = await prisma.$transaction(async (tx) => {
      // Create user rehab plan
      const userPlan = await tx.userPlan.create({
        data: {
          userId,
          planType: 'REHAB',
          surgeryDate: surgeryDateObj,
          templateId,
          startDate: start,
          currentWeek: 1,
          expectedEndDate,
          status: 'ACTIVE',
          userTimezone: timezone,
          side: side || null,
        },
        include: {
          template: true,
        },
      })

      // Get all template exercises
      const allTemplateExercises = await tx.rehabTemplateExercise.findMany({
        where: { templateId },
        include: {
          exercise: true,
        },
      })

      // Get user language preference
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { languagePreference: true },
      })
      const isEnglish = user?.languagePreference === 'EN'

      // Create UserPlanExercise records
      for (const te of allTemplateExercises) {
        // 排班频次：优先用复核好的 weeklyFrequency；
        // 缺省再尝试从频次文字解析；都没有则按"每天"(7)兜底。
        let weeklyFreq: number | null = (te as any).weeklyFrequency ?? null
        if ((weeklyFreq === null || weeklyFreq <= 0) && te.dailyFrequencyZh) {
          const parsed = parseInt(te.dailyFrequencyZh.replace(/[^0-9]/g, ''))
          weeklyFreq = isNaN(parsed) ? null : parsed
        }
        if (weeklyFreq === null || weeklyFreq <= 0) weeklyFreq = 7 // 兜底：每天

        // Calculate scheduledDays（7→每天、4→[0,1,3,4]、3→[0,2,4]）
        const scheduledDays: number[] = calculateScheduledDays(weeklyFreq)

        // Select fields based on language preference
        const reps = isEnglish ? (te.setsRepsEn || te.setsRepsZh) : te.setsRepsZh
        let frequency = isEnglish ? (te.dailyFrequencyEn || te.dailyFrequencyZh) : te.dailyFrequencyZh

        if (isEnglish && !te.dailyFrequencyEn && te.dailyFrequencyZh) {
          const match = te.dailyFrequencyZh.match(/每周 (\d+) 次/)
          if (match) {
            const count = match[1]
            frequency = `${count} time${count !== '1' ? 's' : ''} per week`
          }
        }

        await tx.userPlanExercise.create({
          data: {
            userPlanId: userPlan.id,
            planType: 'REHAB',
            exerciseId: te.exerciseId,
            reps,
            frequency,
            notes: null,
            startWeek: te.startWeek,
            endWeek: te.endWeek,
            weeklyFrequency: weeklyFreq ?? undefined,
            scheduledDays: scheduledDays ?? undefined,
            intervalDays: te.intervalDays ?? null,
          },
        })
      }

      return userPlan
    })

    res.json({
      plan: userPlan,
      message: '训练计划生成成功',
    })
  } catch (error) {
    console.error('生成训练计划失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '生成训练计划失败' })
  }
}

/**
 * 根据每周频率计算需要执行的日期
 * 0=计划第 1 天，1=第 2 天，...，6=第 7 天
 * 例如：每周 3 次 -> [0, 2, 4] (第 1 天、第 3 天、第 5 天)
 */
function calculateScheduledDays(weeklyFrequency: number): number[] {
  const days: number[] = []

  switch (weeklyFrequency) {
    case 1:
      days.push(0) // 第 1 天
      break
    case 2:
      days.push(0, 3) // 第 1 天、第 4 天
      break
    case 3:
      days.push(0, 2, 4) // 第 1 天、第 3 天、第 5 天
      break
    case 4:
      days.push(0, 1, 3, 4) // 第 1 天、第 2 天、第 4 天、第 5 天
      break
    case 5:
      days.push(0, 1, 2, 3, 4) // 第 1 天到第 5 天
      break
    case 6:
    case 7:
      days.push(0, 1, 2, 3, 4, 5, 6) // 每天都执行
      break
    default:
      days.push(0, 2, 4) // 默认第 1 天、第 3 天、第 5 天
  }

  return days
}

/**
 * 获取用户的训练计划列表
 * GET /api/user/rehab-plans
 */
export async function getUserRehabPlans(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    const plans = await prisma.userPlan.findMany({
      where: {
        userId,
        planType: 'REHAB',
        status: 'ACTIVE',
      },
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
      take: 10,
      orderBy: {
        createdAt: 'desc',
      },
    })

    res.json({ plans })
  } catch (error) {
    console.error('获取训练计划列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取训练计划列表失败' })
  }
}

/**
 * 获取单个训练计划详情
 * GET /api/user/rehab-plans/:id
 */
export async function getUserRehabPlan(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId

    const plan = await prisma.userPlan.findFirst({
      where: { id, userId, planType: 'REHAB' },
      include: {
        template: true,
        planExercises: {
          include: {
            exercise: true,
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    })

    if (!plan) {
      res.status(404).json({ error: '训练计划不存在' })
      return
    }

    // 使用时区计算当前周数
    const timezone = plan.userTimezone || 'Asia/Shanghai'
    const todayStr = getTodayStr(timezone)
    const startDate = plan.surgeryDate || plan.startDate
    const startDateStr = startDate.toISOString().split('T')[0]
    const dayInPlan = getDayInPlan(startDateStr, timezone, todayStr)
    const calculatedCurrentWeek = getCurrentWeek(dayInPlan)
    const totalWeeks = Math.round((new Date(plan.expectedEndDate).getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))

    // 按周和天组织训练内容
    const exercisesByWeek = organizeExercisesByWeekAndDay(
      plan.planExercises || [],
      startDate,
      calculatedCurrentWeek,
      timezone
    )

    res.json({
      plan: {
        ...plan,
        currentWeek: calculatedCurrentWeek,
        totalWeeks,
        exercisesByWeek,
      },
    })
  } catch (error) {
    console.error('获取训练计划详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取训练计划详情失败' })
  }
}

/**
 * 按周和天组织训练内容
 */
function organizeExercisesByWeekAndDay(
  exercises: any[],
  startDate: Date,
  currentWeek: number,
  timezone: string = 'Asia/Shanghai'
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
          // Interval mode priority
          if (ex.intervalDays && ex.intervalDays > 0) {
            const dayInPlan = (week - 1) * 7 + day
            return dayInPlan % ex.intervalDays === 0
          }
          // Fallback to weekly mode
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
          intervalDays: ex.intervalDays,
          date: dateStr,
          sessionNumber: globalSessionCount,
        }))
      }
    }
  }

  return result
}

/**
 * 更新训练计划状态
 * PUT /api/user/rehab-plans/:id/status
 */
export async function updateRehabPlanStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId
    const { status, currentWeek } = req.body

    const plan = await prisma.userPlan.findFirst({
      where: { id, userId, planType: 'REHAB' },
    })

    if (!plan) {
      res.status(404).json({ error: '训练计划不存在' })
      return
    }

    // 将 ABANDONED/PAUSED 转为 COMPLETED
    const targetStatus = (status === 'ABANDONED' || status === 'PAUSED') ? 'COMPLETED' : status

    // 构建更新数据
    const updateData: any = {}
    if (targetStatus) {
      updateData.status = targetStatus
      // 当状态变为 COMPLETED 时，设置 completedAt
      if (targetStatus === 'COMPLETED' && plan.status !== 'COMPLETED') {
        updateData.completedAt = new Date()
      }
      // 当状态从 COMPLETED 变为其他状态时，清除 completedAt
      if (targetStatus !== 'COMPLETED' && plan.status === 'COMPLETED') {
        updateData.completedAt = null
      }
    }
    if (currentWeek !== undefined) {
      updateData.currentWeek = currentWeek
    }

    const updatedPlan = await prisma.userPlan.update({
      where: { id },
      data: updateData,
    })

    // 如果计划状态变为 COMPLETED，触发完成通知
    if (targetStatus === 'COMPLETED' || updatedPlan.status === 'COMPLETED') {
      await checkAndSendPlanCompletion(id, 'REHAB')
    }

    res.json({ plan: updatedPlan, message: '训练计划更新成功' })
  } catch (error) {
    console.error('更新训练计划状态失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新训练计划状态失败' })
  }
}
