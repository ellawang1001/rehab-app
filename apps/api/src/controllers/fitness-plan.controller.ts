import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { checkAndSendPlanCompletion } from '../lib/scheduler.js'

/**
 * 获取用户的健身计划列表
 * GET /api/fitness-plans
 */
export async function getUserFitnessPlans(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    const plans = await prisma.userFitnessPlan.findMany({
      where: {
        userId,
        status: 'ACTIVE', // 只返回进行中的计划
      },
      include: {
        template: {
          select: {
            id: true,
            nameZh: true,
            nameEn: true,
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
          },
          take: 50, // 限制每个计划最多 50 个动作
        },
      },
      take: 10, // 最多 10 个计划
      orderBy: {
        createdAt: 'desc',
      },
    })

    // 动态计算每个计划的当前周数
    const now = new Date()
    const plansWithCalculatedWeek = plans.map(plan => {
      const startDate = new Date(plan.startDate)
      const diffDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
      const calculatedCurrentWeek = Math.max(1, Math.floor(diffDays / 7) + 1)
      const totalWeeks = Math.round((new Date(plan.expectedEndDate).getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))

      return {
        ...plan,
        currentWeek: calculatedCurrentWeek,
        totalWeeks,
      }
    })

    res.json({ plans: plansWithCalculatedWeek })
  } catch (error) {
    console.error('获取健身计划列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取健身计划列表失败' })
  }
}

/**
 * 获取单个健身计划详情
 * GET /api/fitness-plans/:id
 */
export async function getUserFitnessPlan(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId

    const plan = await prisma.userFitnessPlan.findUnique({
      where: { id },
      include: {
        template: true,
        planExercises: {
          include: {
            exercise: true,
          },
        },
      },
    })

    if (!plan) {
      res.status(404).json({ error: '健身计划不存在' })
      return
    }

    if (plan.userId !== userId) {
      res.status(403).json({ error: '无权访问此计划' })
      return
    }

    // 动态计算当前周数：基于计划创建时间
    const now = new Date()
    const startDate = new Date(plan.startDate)
    const diffDays = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
    const calculatedCurrentWeek = Math.max(1, Math.floor(diffDays / 7) + 1)

    // 计算总周数（基于 expectedEndDate 和 startDate）
    const totalWeeks = Math.round((new Date(plan.expectedEndDate).getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000))

    // 按周和天组织训练内容
    const exercisesByWeek = organizeExercisesByWeekAndDay(
      plan.planExercises || [],
      startDate,
      calculatedCurrentWeek
    )

    // 返回 planExercises 为空数组如果没有数据
    res.json({ plan: {
      ...plan,
      currentWeek: calculatedCurrentWeek,
      totalWeeks,
      planExercises: plan.planExercises || [],
      exercisesByWeek,
    } })
  } catch (error) {
    console.error('获取健身计划详情失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取健身计划详情失败' })
  }
}

/**
 * 按周和天组织训练内容
 */
function organizeExercisesByWeekAndDay(
  exercises: any[],
  startDate: Date,
  currentWeek: number
): Record<string, Record<string, any[]>> {
  const result: Record<string, Record<string, any[]>> = {}
  let globalSessionCount = 0 // 全局训练次数计数器

  // 按周分组
  for (let week = 1; week <= 52; week++) {
    const weekExercises = exercises.filter(
      (ex) => ex.startWeek <= week && week <= ex.endWeek
    )

    if (weekExercises.length === 0) continue

    result[`week${week}`] = {}

    // 计算这一周的起始日期（基于计划开始日期）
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
          date: dateStr, // 添加具体日期
          sessionNumber: globalSessionCount, // 添加全局训练次数
        }))
      }
    }
  }

  return result
}

/**
 * 更新健身计划状态
 * PUT /api/fitness-plans/:id/status
 */
export async function updateFitnessPlanStatus(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId
    const { status, currentWeek } = req.body

    const plan = await prisma.userFitnessPlan.findFirst({
      where: { id, userId },
    })

    if (!plan) {
      res.status(404).json({ error: '健身计划不存在' })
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

    const updatedPlan = await prisma.userFitnessPlan.update({
      where: { id },
      data: updateData,
    })

    // 如果计划状态变为 COMPLETED，触发完成通知
    if (targetStatus === 'COMPLETED' || updatedPlan.status === 'COMPLETED') {
      await checkAndSendPlanCompletion(id, 'FITNESS')
    }

    res.json({ plan: updatedPlan, message: '健身计划更新成功' })
  } catch (error) {
    console.error('更新健身计划状态失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新健身计划状态失败' })
  }
}

/**
 * 创建健身计划
 * POST /api/fitness-plans/generate
 */
export async function generateFitnessPlan(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { templateId, startDate } = req.body

    if (!templateId) {
      res.status(400).json({ error: '模板 ID 是必填项' })
      return
    }

    // 检查用户是否已有进行中的同一模板的计划
    const existingActivePlan = await prisma.userFitnessPlan.findFirst({
      where: {
        userId,
        templateId,
        status: 'ACTIVE',
      },
    })

    if (existingActivePlan) {
      res.status(409).json({ error: '您已有进行中的此健身计划，无法重复创建' })
      return
    }

    // 验证模板存在（健身模板使用 RehabTemplate 模型，rehabType='FITNESS'）
    const template = await prisma.rehabTemplate.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      res.status(404).json({ error: '健身计划模板不存在' })
      return
    }

    if (template.rehabType !== 'FITNESS') {
      res.status(400).json({ error: '这不是一个健身计划模板' })
      return
    }

    // 获取模板中所有练习的最大 endWeek
    const templateExercises = await prisma.rehabTemplateExercise.findMany({
      where: { templateId },
      select: { endWeek: true },
    })

    // 计算总周数：取模板中最大的 endWeek 值
    const maxEndWeek = templateExercises.length > 0
      ? Math.max(...templateExercises.map(te => te.endWeek))
      : template.totalWeeks // 如果没有练习，使用模板默认的 totalWeeks

    // 计算预期结束日期
    const start = startDate ? new Date(startDate) : new Date()
    const expectedEndDate = new Date(start)
    expectedEndDate.setDate(expectedEndDate.getDate() + (maxEndWeek * 7))

    // 创建用户健身计划
    const userPlan = await prisma.userFitnessPlan.create({
      data: {
        userId,
        templateId,
        startDate: start,
        currentWeek: 1,
        expectedEndDate,
        status: 'ACTIVE',
      },
      include: {
        template: true,
      },
    })

    // 根据模板创建计划中的动作（使用 RehabTemplateExercise）
    const allTemplateExercises = await prisma.rehabTemplateExercise.findMany({
      where: { templateId },
      include: {
        exercise: true,
      },
    })

    // 获取用户语言偏好，根据偏好存储对应的字段
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { languagePreference: true },
    })
    const isEnglish = user?.languagePreference === 'EN'

    // 为每个动作创建 UserPlanExercise 记录，包含完整的周数和频率信息
    for (const te of allTemplateExercises) {
      // 解析每周频率，转换为数字
      const weeklyFreq = te.dailyFrequencyZh ? parseInt(te.dailyFrequencyZh.replace(/[^0-9]/g, '')) : null

      // 根据每周频率计算需要执行的日期（0=计划第 1 天，1=第 2 天，...，6=第 7 天）
      const scheduledDays = weeklyFreq ? calculateScheduledDays(weeklyFreq) : null

      // 根据用户语言偏好选择存储的字段
      const reps = isEnglish ? (te.setsRepsEn || te.setsRepsZh) : te.setsRepsZh
      let frequency = isEnglish ? (te.dailyFrequencyEn || te.dailyFrequencyZh) : te.dailyFrequencyZh

      // 如果英文用户但没有英文频率字段，从中文格式转换
      if (isEnglish && !te.dailyFrequencyEn && te.dailyFrequencyZh) {
        const match = te.dailyFrequencyZh.match(/每周 (\d+) 次/)
        if (match) {
          const count = match[1]
          frequency = `${count} time${count !== '1' ? 's' : ''} per week`
        }
      }

      await prisma.userPlanExercise.create({
        data: {
          fitnessPlanId: userPlan.id,
          planType: 'FITNESS',
          exerciseId: te.exerciseId,
          reps,
          frequency,
          notes: null,
          startWeek: te.startWeek,
          endWeek: te.endWeek,
          weeklyFrequency: weeklyFreq,
          scheduledDays: scheduledDays ? scheduledDays : undefined, // 使用 undefined 而不是 null
        },
      })
    }

    res.json({
      plan: userPlan,
      message: '健身计划创建成功',
    })
  } catch (error) {
    console.error('创建健身计划失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建健身计划失败' })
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
