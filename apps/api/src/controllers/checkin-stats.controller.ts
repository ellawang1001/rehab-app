import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { toUserTimezoneUtc, getTodayStr, getDayInPlan, hasTaskToday, getCurrentWeek } from '../lib/date.js'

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

    console.log('[STATS] userId:', userId, 'planId:', planId, 'planType:', planType)

    // 1. 获取实际打卡记录
    const where: any = { userId }

    // 如果传了 planId，则只统计该计划的数据
    if (planId && planType) {
      where.userPlanId = planId
    }

    console.log('[STATS] where:', JSON.stringify(where))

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
      const plan = await prisma.userPlan.findFirst({
        where: { id: planId, userId, planType: planType as 'REHAB' | 'FITNESS' },
        include: {
          planExercises: {
            where: { isActive: true },
            select: { scheduledDays: true, intervalDays: true, startWeek: true, endWeek: true },
          },
        },
      })

      if (plan) {
        plansToProcess = [{ ...plan, planType: plan.planType }]
      }
    } else {
      // 统计所有计划
      const activePlans = await prisma.userPlan.findMany({
        where: { userId },
        include: {
          planExercises: {
            where: { isActive: true },
            select: { scheduledDays: true, intervalDays: true, startWeek: true, endWeek: true },
          },
        },
      })

      plansToProcess = activePlans.map(p => ({ ...p, planType: p.planType }))
    }

    // 确定统计日期范围（默认最近 6 个月，180 天）
    const SIX_MONTHS_MS = 180 * 24 * 60 * 60 * 1000
    const queryStartDate = startDate
      ? new Date(startDate as string)
      : new Date(Date.now() - SIX_MONTHS_MS)
    const queryEndDate = endDate ? new Date(endDate as string) : new Date()

    // 获取用户时区
    const timezone = plansToProcess[0]?.userTimezone || 'Asia/Shanghai'

    // 3. 计算应该打卡的日期集合
    const expectedCheckinDates = new Set<string>()

    const processPlan = (plan: any, planType: 'REHAB' | 'FITNESS') => {
      const planTimezone = plan.userTimezone || timezone
      const startDateStr = plan.startDate.toISOString().split('T')[0]

      // 确定计划的结束日期：已完成的用 completedAt，否则用 expectedEndDate
      let planEnd: Date
      if (plan.completedAt) {
        planEnd = new Date(plan.completedAt)
      } else {
        planEnd = new Date(plan.expectedEndDate)
      }
      planEnd.setHours(23, 59, 59, 999)

      // 遍历从计划开始到计划结束的每一天（受查询范围限制）
      let addedCount = 0
      for (
        let d = new Date(plan.startDate);
        d <= planEnd && d >= queryStartDate && d <= queryEndDate;
        d.setDate(d.getDate() + 1)
      ) {
        // 计算这是计划的第几天
        const dateStr = d.toISOString().split('T')[0]
        const dayInPlan = getDayInPlan(startDateStr, planTimezone, dateStr)
        if (dayInPlan < 0) continue

        const currentWeek = getCurrentWeek(dayInPlan)

        // 检查这一天是否有训练任务（使用 intervalDays 优先）
        const hasTodayTask = plan.planExercises.some((pe: any) => {
          return hasTaskToday(dayInPlan, {
            intervalDays: pe.intervalDays,
            scheduledDays: pe.scheduledDays,
            startWeek: pe.startWeek,
            endWeek: pe.endWeek,
          })
        })

        if (hasTodayTask) {
          expectedCheckinDates.add(dateStr)
          addedCount++
          if (addedCount <= 5) {
            console.log(`[STATS] 添加应打卡日期：${dateStr} (dayInPlan=${dayInPlan})`)
          }
        }
      }
      console.log(`[STATS] 计划 ${plan.id} 添加了 ${addedCount} 个应打卡日期`)
    }

    plansToProcess.forEach(plan => processPlan(plan, plan.planType))

    // 4. 获取实际已打卡的日期集合
    const actualCheckinsWhere: any = { userId, status: 'COMPLETED' }
    if (planId && planType) {
      actualCheckinsWhere.userPlanId = planId
    }

    const actualCheckins = await prisma.dailyCheckin.findMany({
      where: actualCheckinsWhere,
      select: { scheduledDate: true },
    })

    const actualCheckinDates = new Set<string>(
      actualCheckins.map(c => c.scheduledDate.toISOString().split('T')[0])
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
      recentCheckinsWhere.userPlanId = planId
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
      allCheckinsWhere.userPlanId = planId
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

