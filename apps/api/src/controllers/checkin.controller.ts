import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'

/**
 * 获取 Dashboard 概览数据（合并今日打卡和康复效果统计）
 * GET /api/user/dashboard/overview
 */
export async function getDashboardOverview(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 获取今日打卡数据
    const now = new Date()
    const todayStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })
    const today = new Date(todayStr + 'T00:00:00')
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // 并行获取打卡数据和康复效果数据
    const [activeRehabPlans, activeFitnessPlans, completedCheckins, allRehabPlans] = await Promise.all([
      // 今日待打卡的康复计划
      prisma.userRehabPlan.findMany({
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
              startWeek: true,
              endWeek: true,
            },
          },
        },
        take: 20,
      }),
      // 今日待打卡的健身计划
      prisma.userFitnessPlan.findMany({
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
              startWeek: true,
              endWeek: true,
            },
          },
        },
        take: 20,
      }),
      // 今日已完成打卡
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
          rehabPlanId: true,
          fitnessPlanId: true,
        },
      }),
      // 康复计划（用于计算康复效果统计）
      prisma.userRehabPlan.findMany({
        where: { userId },
        include: {
          template: {
            select: {
              id: true,
              nameZh: true,
              nameEn: true,
              totalWeeks: true,
              recoveryLevel: true,
            },
          },
          recoveryLevels: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { completedAt: 'desc' },
      }),
    ])

    // 构建今日打卡数据
    const getDayInPlan = (startDate: Date) => {
      const start = new Date(startDate)
      const diffTime = now.getTime() - start.getTime()
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
      return Math.max(0, diffDays)
    }

    const checkIsScheduledToday = (plan: any, dayInPlan: number) => {
      const scheduledDays = plan.planExercises?.[0]?.scheduledDays
      if (!scheduledDays || scheduledDays.length === 0) return false
      const dayOfWeek = dayInPlan % 7
      return scheduledDays.includes(dayOfWeek)
    }

    const pendingTasks: any[] = []
    const completedTaskPlanIds = new Set<string>()

    completedCheckins.forEach((checkin: any) => {
      if (checkin.rehabPlanId) completedTaskPlanIds.add(checkin.rehabPlanId)
      if (checkin.fitnessPlanId) completedTaskPlanIds.add(checkin.fitnessPlanId)
    })

    activeRehabPlans.forEach((plan: any) => {
      const dayInPlan = getDayInPlan(plan.surgeryDate || plan.startDate)
      const isScheduledToday = checkIsScheduledToday(plan, dayInPlan)
      if (isScheduledToday && !completedTaskPlanIds.has(plan.id)) {
        pendingTasks.push({
          planId: plan.id,
          planType: 'REHAB' as const,
          planName: plan.template.nameZh,
          nameZh: plan.template.nameZh,
          nameEn: plan.template.nameEn,
        })
      }
      if (isScheduledToday && completedTaskPlanIds.has(plan.id)) {
        completedTaskPlanIds.add(plan.id)
      }
    })

    activeFitnessPlans.forEach((plan: any) => {
      const dayInPlan = getDayInPlan(plan.startDate)
      const scheduledDays = plan.planExercises?.[0]?.scheduledDays
      if (!scheduledDays || scheduledDays.length === 0) return
      const dayOfWeek = dayInPlan % 7
      const isScheduledToday = scheduledDays.includes(dayOfWeek)
      if (isScheduledToday && !completedTaskPlanIds.has(plan.id)) {
        pendingTasks.push({
          planId: plan.id,
          planType: 'FITNESS' as const,
          planName: plan.template.nameZh,
          nameZh: plan.template.nameZh,
          nameEn: plan.template.nameEn,
        })
      }
    })

    const completedTasks: any[] = []
    activeRehabPlans.forEach((plan: any) => {
      if (completedTaskPlanIds.has(plan.id)) {
        completedTasks.push({
          planId: plan.id,
          planType: 'REHAB' as const,
          planName: plan.template.nameZh,
          nameZh: plan.template.nameZh,
          nameEn: plan.template.nameEn,
        })
      }
    })
    activeFitnessPlans.forEach((plan: any) => {
      if (completedTaskPlanIds.has(plan.id)) {
        completedTasks.push({
          planId: plan.id,
          planType: 'FITNESS' as const,
          planName: plan.template.nameZh,
          nameZh: plan.template.nameZh,
          nameEn: plan.template.nameEn,
        })
      }
    })

    // 构建康复效果统计数据
    const completedWithRecovery = allRehabPlans.filter(
      p => p.status === 'COMPLETED' && p.recoveryLevels.length > 0
    )

    const recoveryData = completedWithRecovery.map((plan) => {
      const userRecovery = plan.recoveryLevels[0]?.recoveryLevel || null
      const templateRecovery = plan.template.recoveryLevel || 0
      return {
        userRecoveryLevel: userRecovery,
        templateRecoveryLevel: templateRecovery,
        difference: userRecovery !== null ? userRecovery - templateRecovery : null,
      }
    })

    const avgDifference = recoveryData.length > 0
      ? recoveryData.reduce((sum, item) => sum + (item.difference || 0), 0) / recoveryData.length
      : 0

    res.json({
      todayCheckins: {
        date: todayStr,
        pendingTasks,
        completedTasks,
        total: pendingTasks.length,
      },
      recoveryOverview: {
        stats: {
          totalRecorded: completedWithRecovery.length,
          avgDifference: parseFloat(avgDifference.toFixed(1)),
        },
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
  try {
    const userId = (req as any).user?.userId

    // 获取当地日期的字符串（避免时区问题）
    const now = new Date()
    const todayStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })

    // 创建当天 0 点和明天的 Date 对象用于查询
    const today = new Date(todayStr + 'T00:00:00')
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // 获取今天是周几 (0-6, 0=周日)
    const currentDayOfWeek = today.getDay()

    // 并行获取用户进行中的康复计划、健身计划和今日已完成打卡
    const [activeRehabPlans, activeFitnessPlans, completedCheckins] = await Promise.all([
      prisma.userRehabPlan.findMany({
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
              startWeek: true,
              endWeek: true,
            },
          },
        },
        take: 20,
      }),
      prisma.userFitnessPlan.findMany({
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
          rehabPlanId: true,
          fitnessPlanId: true,
        },
      }),
    ])

    // 计算今天是计划的第几天（基于计划开始日期）
    const getDayInPlan = (startDate: Date) => {
      const start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      const diffDays = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
      return diffDays >= 0 ? diffDays : 0
    }

    // 检查某个计划练习是否应该今天执行
    const shouldExecuteToday = (pe: any, dayInPlan: number) => {
      if (!pe.scheduledDays) return false

      const scheduledDays = Array.isArray(pe.scheduledDays)
        ? pe.scheduledDays
        : JSON.parse(pe.scheduledDays)

      return scheduledDays.includes(currentDayOfWeek)
    }

    // 检查计划今天是否有训练任务
    const hasTodayTasks = (plan: any, currentWeek: number) => {
      return plan.planExercises.some((pe: any) => {
        if (pe.startWeek > currentWeek || pe.endWeek < currentWeek) return false
        return shouldExecuteToday(pe, 0)
      })
    }

    // 生成康复计划今日打卡任务（计划级别）
    const rehabTasks = activeRehabPlans
      .filter((plan) => {
        const dayInPlan = getDayInPlan(plan.startDate)
        if (dayInPlan < 0) return false
        const currentWeek = Math.floor(dayInPlan / 7) + 1
        return hasTodayTasks(plan, currentWeek)
      })
      .map((plan) => ({
        planId: plan.id,
        planType: 'REHAB' as const,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
      }))

    // 生成健身计划今日打卡任务（计划级别）
    const fitnessTasks = activeFitnessPlans
      .filter((plan) => {
        const dayInPlan = getDayInPlan(plan.startDate)
        if (dayInPlan < 0) return false
        const currentWeek = Math.floor(dayInPlan / 7) + 1
        return hasTodayTasks(plan, currentWeek)
      })
      .map((plan) => ({
        planId: plan.id,
        planType: 'FITNESS' as const,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
      }))

    // 合并两种计划的任务
    const allTasks = [...rehabTasks, ...fitnessTasks]

    // 构建已完成打卡的计划 ID 集合
    const completedPlanIds = new Set(
      completedCheckins.map(c => c.rehabPlanId || c.fitnessPlanId)
    )

    // 过滤出待打卡和已完成的任务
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
    })
    res.status(500).json({ error: '获取今日打卡任务失败' })
  }
}

/**
 * 获取用户的打卡列表（按天）
 * GET /api/user/checkins
 */
export async function getUserCheckins(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { planId, planType, startDate, endDate } = req.query

    const where: any = { userId }

    if (planId && planType) {
      if (planType === 'REHAB') {
        where.rehabPlanId = planId
      } else {
        where.fitnessPlanId = planId
      }
    }

    if (startDate || endDate) {
      where.scheduledDate = {}
      if (startDate) {
        where.scheduledDate.gte = new Date(startDate as string)
      }
      if (endDate) {
        where.scheduledDate.lte = new Date(endDate as string)
      }
    }

    const checkins = await prisma.dailyCheckin.findMany({
      where,
      orderBy: {
        scheduledDate: 'desc',
      },
      take: 100,
    })

    res.json({ checkins })
  } catch (error) {
    console.error('获取打卡列表失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取打卡列表失败' })
  }
}

/**
 * 创建按天打卡记录
 * POST /api/user/checkins
 */
export async function createCheckin(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const {
      planId,
      planType,
      scheduledDate,
      status,
      notes,
      rating,
      painLevel,
    } = req.body

    // 验证必填字段
    if (!planId || !planType || !scheduledDate) {
      res.status(400).json({ error: '缺少必填字段' })
      return
    }

    // 验证康复计划属于当前用户
    if (planType === 'REHAB') {
      const plan = await prisma.userRehabPlan.findFirst({
        where: { id: planId, userId },
      })
      if (!plan) {
        res.status(404).json({ error: '康复计划不存在' })
        return
      }
    } else {
      const plan = await prisma.userFitnessPlan.findFirst({
        where: { id: planId, userId },
      })
      if (!plan) {
        res.status(404).json({ error: '锻炼计划不存在' })
        return
      }
    }

    // 创建按天打卡记录
    const checkin = await prisma.dailyCheckin.create({
      data: {
        userId,
        rehabPlanId: planType === 'REHAB' ? planId : null,
        fitnessPlanId: planType === 'FITNESS' ? planId : null,
        planType,
        scheduledDate: new Date(scheduledDate),
        status: status || 'COMPLETED',
        notes: notes || null,
        rating: rating || null,
        painLevel: painLevel || null,
        checkinDate: status === 'COMPLETED' ? new Date() : null,
      },
    })

    // 如果是完成打卡，检查是否是计划的最后一个打卡，如果是则自动完成计划
    if (status === 'COMPLETED' || status === undefined) {
      await checkAndAutoCompletePlan(planId, new Date(scheduledDate), planType)
    }

    res.status(201).json({ checkin, message: '打卡成功' })
  } catch (error) {
    console.error('创建打卡记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '创建打卡记录失败' })
  }
}

/**
 * 检查并自动完成计划（当完成最后一个打卡时）
 */
async function checkAndAutoCompletePlan(
  planId: string,
  checkinDate: Date,
  planType: 'REHAB' | 'FITNESS'
) {
  try {
    // 1. 获取计划
    const plan = planType === 'REHAB'
      ? await prisma.userRehabPlan.findUnique({
          where: { id: planId },
          include: { planExercises: { where: { isActive: true } } }
        })
      : await prisma.userFitnessPlan.findUnique({
          where: { id: planId },
          include: { planExercises: { where: { isActive: true } } }
        })

    if (!plan || plan.status === 'COMPLETED') return

    // 2. 计算最后一个应打卡日期
    const maxEndWeek = Math.max(...plan.planExercises.map(pe => pe.endWeek))

    // 获取所有动作在最后一周的训练日期（周几）
    const lastWeekDays = plan.planExercises
      .filter(pe => pe.endWeek === maxEndWeek)
      .flatMap(pe => {
        let days: number[]
        if (Array.isArray(pe.scheduledDays)) {
          days = pe.scheduledDays as number[]
        } else {
          try {
            const parsed = JSON.parse((pe.scheduledDays as any) || '[]')
            days = Array.isArray(parsed) ? parsed : []
          } catch {
            days = []
          }
        }
        return days
      })

    if (lastWeekDays.length === 0) return

    const maxDayOfWeek = Math.max(...lastWeekDays)

    // 计算最后打卡日期 = 开始日期 + (maxEndWeek-1)*7 + maxDayOfWeek
    const startDate = new Date(plan.startDate)
    const lastCheckinDate = new Date(startDate)
    lastCheckinDate.setDate(lastCheckinDate.getDate() + (maxEndWeek - 1) * 7 + maxDayOfWeek)
    lastCheckinDate.setHours(0, 0, 0, 0)

    const today = new Date(checkinDate)
    today.setHours(0, 0, 0, 0)

    // 3. 判断是否完成最后一个打卡
    if (today >= lastCheckinDate) {
      if (planType === 'REHAB') {
        await prisma.userRehabPlan.update({
          where: { id: planId },
          data: {
            status: 'COMPLETED',
            completedAt: new Date()
          }
        })
      } else {
        await prisma.userFitnessPlan.update({
          where: { id: planId },
          data: {
            status: 'COMPLETED',
            completedAt: new Date()
          }
        })
      }
    }
  } catch (error) {
    console.error('检查自动完成计划失败:', error)
  }
}

/**
 * 更新打卡记录
 * PUT /api/user/checkins/:id
 */
export async function updateCheckin(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId
    const { notes, rating, painLevel, status } = req.body

    // 验证打卡记录属于当前用户
    const existing = await prisma.dailyCheckin.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '打卡记录不存在' })
      return
    }

    const checkin = await prisma.dailyCheckin.update({
      where: { id },
      data: {
        ...(notes !== undefined && { notes }),
        ...(rating !== undefined && { rating }),
        ...(painLevel !== undefined && { painLevel }),
        ...(status !== undefined && {
          status,
          checkinDate: status === 'COMPLETED' && !existing.checkinDate ? new Date() : existing.checkinDate,
        }),
      },
    })

    res.json({ checkin, message: '打卡记录更新成功' })
  } catch (error) {
    console.error('更新打卡记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '更新打卡记录失败' })
  }
}

/**
 * 删除打卡记录
 * DELETE /api/user/checkins/:id
 */
export async function deleteCheckin(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params
    const userId = (req as any).user?.userId

    // 验证打卡记录属于当前用户
    const existing = await prisma.dailyCheckin.findFirst({
      where: { id, userId },
    })

    if (!existing) {
      res.status(404).json({ error: '打卡记录不存在' })
      return
    }

    await prisma.dailyCheckin.delete({
      where: { id },
    })

    res.json({ message: '打卡记录删除成功' })
  } catch (error) {
    console.error('删除打卡记录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '删除打卡记录失败' })
  }
}

/**
 * 获取打卡统计
 * GET /api/user/checkins/stats
 */
export async function getCheckinStats(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId
    const { startDate, endDate } = req.query
    const planId = req.query.planId as string | undefined
    const planType = req.query.planType as string | undefined

    // 1. 获取实际打卡记录
    const where: any = { userId }

    // 如果传了 planId，则只统计该计划的数据
    if (planId && planType) {
      if (planType === 'REHAB') {
        where.rehabPlanId = planId
      } else {
        where.fitnessPlanId = planId
      }
    }

    if (startDate || endDate) {
      where.scheduledDate = {}
      if (startDate) {
        where.scheduledDate.gte = new Date(startDate as string)
      }
      if (endDate) {
        where.scheduledDate.lte = new Date(endDate as string)
      }
    }

    // 获取总数
    const totalCheckins = await prisma.dailyCheckin.count({
      where: { ...where, status: 'COMPLETED' },
    })

    // 获取按状态分类的统计（基于已有记录）
    const statusStats = await prisma.dailyCheckin.groupBy({
      by: ['status'],
      where,
      _count: true,
    })

    const completedCount = statusStats.find((s) => s.status === 'COMPLETED')?._count || 0
    const skippedCount = statusStats.find((s) => s.status === 'SKIPPED')?._count || 0
    const markedMissedCount = statusStats.find((s) => s.status === 'MISSED')?._count || 0

    // 2. 计算应该打卡的天数
    // 如果按 planId 筛选，只处理该计划；否则处理所有计划
    let plansToProcess: any[] = []

    if (planId && planType) {
      // 按单个计划统计
      const plan = planType === 'REHAB'
        ? await prisma.userRehabPlan.findFirst({
            where: { id: planId, userId },
            include: {
              planExercises: {
                where: { isActive: true },
                select: { scheduledDays: true, startWeek: true, endWeek: true },
              },
            },
          })
        : await prisma.userFitnessPlan.findFirst({
            where: { id: planId, userId },
            include: {
              planExercises: {
                where: { isActive: true },
                select: { scheduledDays: true, startWeek: true, endWeek: true },
              },
            },
          })

      if (plan) {
        plansToProcess = [{ ...plan, planType }]
      }
    } else {
      // 统计所有计划
      const activeRehabPlans = await prisma.userRehabPlan.findMany({
        where: { userId },
        include: {
          planExercises: {
            where: { isActive: true },
            select: { scheduledDays: true, startWeek: true, endWeek: true },
          },
        },
      })

      const activeFitnessPlans = await prisma.userFitnessPlan.findMany({
        where: { userId },
        include: {
          planExercises: {
            where: { isActive: true },
            select: { scheduledDays: true, startWeek: true, endWeek: true },
          },
        },
      })

      plansToProcess = [
        ...activeRehabPlans.map(p => ({ ...p, planType: 'REHAB' as const })),
        ...activeFitnessPlans.map(p => ({ ...p, planType: 'FITNESS' as const })),
      ]
    }

    // 确定统计日期范围（默认最近 6 个月，180 天）
    const SIX_MONTHS_MS = 180 * 24 * 60 * 60 * 1000
    const queryStartDate = startDate
      ? new Date(startDate as string)
      : new Date(Date.now() - SIX_MONTHS_MS)
    const queryEndDate = endDate ? new Date(endDate as string) : new Date()

    // 3. 计算应该打卡的日期集合
    const expectedCheckinDates = new Set<string>()

    const processPlan = (plan: any, planType: 'REHAB' | 'FITNESS') => {
      const planStart = new Date(plan.startDate)
      planStart.setHours(0, 0, 0, 0)

      // 确定计划的结束日期：已完成的用 completedAt，否则用 expectedEndDate
      let planEnd: Date
      if (plan.completedAt) {
        planEnd = new Date(plan.completedAt)
      } else {
        planEnd = new Date(plan.expectedEndDate)
      }
      planEnd.setHours(23, 59, 59, 999)

      // 遍历从计划开始到计划结束的每一天（受查询范围限制）
      for (
        let d = new Date(planStart);
        d <= planEnd && d >= queryStartDate && d <= queryEndDate;
        d.setDate(d.getDate() + 1)
      ) {
        // 计算这是计划的第几天
        const diffDays = Math.floor((d.getTime() - planStart.getTime()) / (1000 * 60 * 60 * 24))
        if (diffDays < 0) continue

        const currentWeek = Math.floor(diffDays / 7) + 1
        const dayOfWeek = d.getDay() // 0-6, 0=周日

        // 检查这一天是否有训练任务
        const hasTaskToday = plan.planExercises.some((pe: any) => {
          if (!pe.scheduledDays) return false
          if (currentWeek < pe.startWeek || currentWeek > pe.endWeek) return false

          const scheduledDays = Array.isArray(pe.scheduledDays)
            ? pe.scheduledDays
            : JSON.parse(pe.scheduledDays)

          return scheduledDays.includes(dayOfWeek)
        })

        if (hasTaskToday) {
          expectedCheckinDates.add(d.toISOString().split('T')[0])
        }
      }
    }

    plansToProcess.forEach(plan => processPlan(plan, plan.planType))

    // 4. 获取实际已打卡的日期集合
    const actualCheckinsWhere: any = { userId, status: 'COMPLETED' }
    if (planId && planType) {
      if (planType === 'REHAB') {
        actualCheckinsWhere.rehabPlanId = planId
      } else {
        actualCheckinsWhere.fitnessPlanId = planId
      }
    }

    const actualCheckins = await prisma.dailyCheckin.findMany({
      where: actualCheckinsWhere,
      select: { scheduledDate: true },
    })

    const actualCheckinDates = new Set<string>(
      actualCheckins.map(c => new Date(c.scheduledDate).toISOString().split('T')[0])
    )

    // 5. 计算 missed 天数（应该打卡但未打卡的日期）
    let missedCount = 0
    for (const dateStr of expectedCheckinDates) {
      if (!actualCheckinDates.has(dateStr)) {
        missedCount++
      }
    }

    // 总天数 = 已完成 + 已跳过 + 手动标记 missed + 计算得出的 missed
    const totalCount = completedCount + skippedCount + markedMissedCount + missedCount
    const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

    // 6. 获取连续打卡天数
    const recentCheckinsWhere: any = { userId, status: 'COMPLETED' }
    if (planId && planType) {
      if (planType === 'REHAB') {
        recentCheckinsWhere.rehabPlanId = planId
      } else {
        recentCheckinsWhere.fitnessPlanId = planId
      }
    }

    const recentCheckins = await prisma.dailyCheckin.findMany({
      where: recentCheckinsWhere,
      select: {
        scheduledDate: true,
      },
      orderBy: {
        scheduledDate: 'desc',
      },
      take: 100,
    })

    // 计算连续打卡天数
    let streak = 0
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    for (let i = 0; i < recentCheckins.length; i++) {
      const checkinDate = new Date(recentCheckins[i].scheduledDate)
      checkinDate.setHours(23, 59, 59, 999)

      if (i === 0 && (checkinDate.getTime() === today.getTime() || checkinDate.getTime() === yesterday.getTime())) {
        streak = 1
      } else if (i > 0) {
        const prevDate = new Date(recentCheckins[i - 1].scheduledDate)
        prevDate.setHours(23, 59, 59, 999)
        const diffDays = Math.floor((prevDate.getTime() - checkinDate.getTime()) / (1000 * 60 * 60 * 24))
        if (diffDays === 1) {
          streak++
        } else {
          break
        }
      }
    }

    // 7. 获取最长连续打卡天数
    const allCheckinsWhere: any = { userId, status: 'COMPLETED' }
    if (planId && planType) {
      if (planType === 'REHAB') {
        allCheckinsWhere.rehabPlanId = planId
      } else {
        allCheckinsWhere.fitnessPlanId = planId
      }
    }

    const allCheckins = await prisma.dailyCheckin.findMany({
      where: allCheckinsWhere,
      select: {
        scheduledDate: true,
      },
      orderBy: {
        scheduledDate: 'asc',
      },
    })

    let longestStreak = 0
    let currentStreakCounter = 0
    let prevDate: Date | null = null

    for (const checkin of allCheckins) {
      const checkinDate = new Date(checkin.scheduledDate)
      checkinDate.setHours(23, 59, 59, 999)

      if (prevDate === null) {
        currentStreakCounter = 1
      } else {
        const diffDays = Math.floor((checkinDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24))
        if (diffDays === 1) {
          currentStreakCounter++
        } else if (diffDays > 1) {
          currentStreakCounter = 1
        }
      }

      if (currentStreakCounter > longestStreak) {
        longestStreak = currentStreakCounter
      }

      prevDate = checkinDate
    }

    // 8. 获取近 8 周每周完成率
    const weeklyCompletionRates = []
    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date()
      weekStart.setDate(weekStart.getDate() - (i * 7) - weekStart.getDay())
      weekStart.setHours(0, 0, 0, 0)
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekEnd.getDate() + 6)
      weekEnd.setHours(23, 59, 59, 999)

      const weekStartStr = weekStart.toISOString().split('T')[0]
      const weekEndStr = weekEnd.toISOString().split('T')[0]

      // 计算这周应该打卡的天数
      let expectedThisWeek = 0
      let completedThisWeek = 0

      for (
        let d = new Date(weekStart);
        d <= weekEnd;
        d.setDate(d.getDate() + 1)
      ) {
        const dateStr = d.toISOString().split('T')[0]
        if (expectedCheckinDates.has(dateStr)) {
          expectedThisWeek++
          if (actualCheckinDates.has(dateStr)) {
            completedThisWeek++
          }
        }
      }

      const weekLabel = `${weekStart.getMonth() + 1}/${weekStart.getDate()}`
      const rate = expectedThisWeek > 0 ? completedThisWeek / expectedThisWeek : 0

      weeklyCompletionRates.push({ week: weekLabel, rate })
    }

    res.json({
      stats: {
        totalCheckins,
        completedCheckins: completedCount,
        missedCheckins: missedCount + markedMissedCount,
        skippedCheckins: skippedCount,
        completionRate,
        streak,
        longestStreak,
        weeklyCompletionRates,
      },
    })
  } catch (error) {
    console.error('获取打卡统计失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取打卡统计失败' })
  }
}

/**
 * 获取某个计划的打卡状态（按日期）
 * GET /api/user/checkins/plan/:planId
 */
export async function getPlanCheckins(req: Request, res: Response): Promise<void> {
  try {
    const { planId } = req.params
    const userId = (req as any).user?.userId

    // 需要先判断 planId 对应的是康复计划还是健身计划
    const [rehabPlan, fitnessPlan] = await Promise.all([
      prisma.userRehabPlan.findFirst({ where: { id: planId, userId } }),
      prisma.userFitnessPlan.findFirst({ where: { id: planId, userId } }),
    ])

    if (!rehabPlan && !fitnessPlan) {
      res.status(404).json({ error: '计划不存在' })
      return
    }

    // 获取该计划下的所有打卡记录
    const checkins = await prisma.dailyCheckin.findMany({
      where: {
        userId,
        rehabPlanId: rehabPlan ? planId : null,
        fitnessPlanId: fitnessPlan ? planId : null,
      },
      select: {
        scheduledDate: true,
        status: true,
      },
    })

    // 按日期组织打卡状态
    const checkinStatus = checkins.reduce((acc, checkin) => {
      const dateStr = new Date(checkin.scheduledDate).toISOString().split('T')[0]
      acc[dateStr] = checkin.status
      return acc
    }, {} as Record<string, string>)

    res.json({ checkins: checkinStatus })
  } catch (error) {
    console.error('获取计划打卡状态失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '获取计划打卡状态失败' })
  }
}

/**
 * 获取今日打卡任务（按计划级别）
 * GET /api/user/checkins/today
 */
export async function getTodayCheckins(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req as any).user?.userId

    // 获取当地日期的字符串（避免时区问题）
    const now = new Date()
    const todayStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }) // YYYY-MM-DD format

    // 创建当天 0 点和明天的 Date 对象用于查询
    const today = new Date(todayStr + 'T00:00:00')
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // 获取今天是周几 (0-6, 0=周日)
    const currentDayOfWeek = today.getDay()

    // 并行获取用户进行中的康复计划、健身计划和今日已完成打卡
    const [activeRehabPlans, activeFitnessPlans, completedCheckins] = await Promise.all([
      prisma.userRehabPlan.findMany({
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
              startWeek: true,
              endWeek: true,
            },
          },
        },
        take: 20,
      }),
      prisma.userFitnessPlan.findMany({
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
          rehabPlanId: true,
          fitnessPlanId: true,
        },
      }),
    ])

    // 计算今天是计划的第几天（基于计划开始日期）
    const getDayInPlan = (startDate: Date) => {
      const start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      const diffDays = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
      return diffDays >= 0 ? diffDays : 0
    }

    // 检查某个计划练习是否应该今天执行
    const shouldExecuteToday = (pe: any, dayInPlan: number) => {
      if (!pe.scheduledDays) return false

      const scheduledDays = Array.isArray(pe.scheduledDays)
        ? pe.scheduledDays
        : JSON.parse(pe.scheduledDays)

      return scheduledDays.includes(currentDayOfWeek)
    }

    // 检查计划今天是否有训练任务
    const hasTodayTasks = (plan: any, currentWeek: number) => {
      return plan.planExercises.some((pe: any) => {
        if (pe.startWeek > currentWeek || pe.endWeek < currentWeek) return false
        return shouldExecuteToday(pe, 0)
      })
    }

    // 生成康复计划今日打卡任务（计划级别）
    const rehabTasks = activeRehabPlans
      .filter((plan) => {
        const dayInPlan = getDayInPlan(plan.startDate)
        if (dayInPlan < 0) return false
        const currentWeek = Math.floor(dayInPlan / 7) + 1
        return hasTodayTasks(plan, currentWeek)
      })
      .map((plan) => ({
        planId: plan.id,
        planType: 'REHAB' as const,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
      }))

    // 生成健身计划今日打卡任务（计划级别）
    const fitnessTasks = activeFitnessPlans
      .filter((plan) => {
        const dayInPlan = getDayInPlan(plan.startDate)
        if (dayInPlan < 0) return false
        const currentWeek = Math.floor(dayInPlan / 7) + 1
        return hasTodayTasks(plan, currentWeek)
      })
      .map((plan) => ({
        planId: plan.id,
        planType: 'FITNESS' as const,
        planName: plan.template.nameZh,
        nameZh: plan.template.nameZh,
        nameEn: plan.template.nameEn,
      }))

    // 合并两种计划的任务
    const todayTasks = [...rehabTasks, ...fitnessTasks]

    // 构建已完成打卡的计划 ID 集合
    const completedPlanIds = new Set(
      completedCheckins.map(c => c.rehabPlanId || c.fitnessPlanId)
    )

    // 过滤掉已完成打卡的计划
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
        rehabPlan: {
          include: {
            template: true,
          },
        },
        fitnessPlan: {
          include: {
            template: true,
          },
        },
      },
    })

    // 转换为任务列表
    const completedTasks = completedCheckins.map((checkin) => ({
      planId: checkin.rehabPlanId || checkin.fitnessPlanId!,
      planType: checkin.planType as 'REHAB' | 'FITNESS',
      planName: checkin.rehabPlan?.template.nameZh || checkin.fitnessPlan?.template.nameZh || '未知计划',
      nameZh: checkin.rehabPlan?.template.nameZh || checkin.fitnessPlan?.template.nameZh || '未知计划',
      nameEn: checkin.rehabPlan?.template.nameEn || checkin.fitnessPlan?.template.nameEn,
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
