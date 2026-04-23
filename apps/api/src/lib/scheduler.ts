// @ts-ignore - node-cron types not available
import cron from 'node-cron'
import { prisma } from './prisma.js'
import { sendCheckinReminder, sendWeeklySummary, sendPlanCompletionEmail } from './mail.js'
import { getTodayStr, getDayInPlan, hasTaskToday, getCurrentWeek, toUserTimezoneUtc } from './date.js'

/**
 * 初始化定时任务
 */
export function initScheduledTasks() {
  console.log('🕐 初始化定时任务...')

  // 每天 9:00 发送打卡提醒
  cron.schedule('0 9 * * *', async () => {
    console.log('⏰ 执行每日打卡提醒任务...')
    await sendDailyCheckinReminders()
  })

  // 每周一 9:00 发送上周总结
  cron.schedule('0 9 * * 1', async () => {
    console.log('⏰ 执行每周总结任务...')
    await sendWeeklySummaries()
  })

  // 每天凌晨 1:00 检查过期计划并自动完成
  cron.schedule('0 1 * * *', async () => {
    console.log('⏰ 执行过期计划自动完成检查...')
    await autoCompleteExpiredPlans()
  })

  console.log('✅ 定时任务初始化完成')
}

/**
 * 自动完成过期计划
 */
async function autoCompleteExpiredPlans() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // 查询所有 ACTIVE 且 expectedEndDate < 今天 的计划
  const expiredPlans = await prisma.userPlan.findMany({
    where: {
      status: 'ACTIVE',
      expectedEndDate: { lt: today }
    }
  })

  // 批量更新
  for (const plan of expiredPlans) {
    await prisma.userPlan.update({
      where: { id: plan.id },
      data: {
        status: 'COMPLETED',
        completedAt: today
      }
    })
  }

  console.log(`✅ 自动完成 ${expiredPlans.length} 个过期计划`)
}

/**
 * 发送每日打卡提醒
 * 仅当用户当天有打卡任务时才发送
 */
async function sendDailyCheckinReminders() {
  try {
    const preferences = await prisma.userNotificationPreference.findMany({
      where: {
        emailEnabled: true,
      },
      include: {
        user: {
          include: {
            userPlans: {
              where: { status: 'ACTIVE' },
              include: {
                template: true,
                planExercises: {
                  where: { isActive: true },
                },
              },
            },
          },
        },
      },
    })

    for (const pref of preferences) {
      const plansToSend: string[] = []

      // Get user's timezone from first active plan
      const timezone = pref.user.userPlans[0]?.userTimezone || 'Asia/Shanghai'
      const todayStr = getTodayStr(timezone)
      const today = toUserTimezoneUtc(todayStr, timezone)
      const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)

      // 一次性查询该用户所有计划今日已完成的打卡，避免 N+1
      const planIds = pref.user.userPlans.map((p) => p.id)
      const completedCheckins = await prisma.dailyCheckin.findMany({
        where: {
          userId: pref.userId,
          userPlanId: { in: planIds },
          scheduledDate: { gte: today, lt: tomorrow },
          status: 'COMPLETED',
        },
        select: { userPlanId: true },
      })
      const completedPlanIds = new Set(completedCheckins.map((c) => c.userPlanId))

      // Check each plan
      for (const plan of pref.user.userPlans) {
        const planTimezone = plan.userTimezone || timezone
        const planTodayStr = getTodayStr(planTimezone)

        // Calculate dayInPlan for this plan
        const startDate = plan.surgeryDate || plan.startDate
        const startDateStr = startDate.toISOString().split('T')[0]
        const dayInPlan = getDayInPlan(startDateStr, planTimezone, planTodayStr)

        const hasTodayTask = checkHasTodayTask(plan.planExercises, dayInPlan)
        if (!hasTodayTask) continue

        if (!completedPlanIds.has(plan.id)) {
          plansToSend.push(plan.template.nameZh)
        }
      }

      // Send reminder
      if (plansToSend.length > 0) {
        try {
          await sendCheckinReminder(pref.user.email, pref.user.name || '用户', plansToSend)
          console.log(`已发送打卡提醒给 ${pref.user.email}: ${plansToSend.join(', ')}`)
        } catch (error) {
          console.error(`发送打卡提醒失败给 ${pref.user.email}:`, error)
        }
      }
    }
  } catch (error) {
    console.error('发送每日打卡提醒失败:', error)
  }
}

/**
 * 检查是否有今天的任务
 */
function checkHasTodayTask(planExercises: any[], dayInPlan: number): boolean {
  return planExercises.some((exercise) => {
    return hasTaskToday(dayInPlan, exercise)
  })
}

/**
 * 发送每周总结
 */
async function sendWeeklySummaries() {
  try {
    const preferences = await prisma.userNotificationPreference.findMany({
      where: {
        emailEnabled: true,
        weeklySummary: true,
      },
      include: {
        user: {
          include: {
            userPlans: {
              where: { status: 'ACTIVE' },
              include: {
                template: true,
                planExercises: {
                  where: { isActive: true },
                },
              },
            },
          },
        },
      },
    })

    // 计算上周的日期范围（上周一到上周日）
    const now = new Date()
    const today = now.getDay() || 7 // 将周日转换为 7
    const lastMonday = new Date(now)
    lastMonday.setDate(now.getDate() - today - 6)
    lastMonday.setHours(0, 0, 0, 0)

    const lastSunday = new Date(lastMonday)
    lastSunday.setDate(lastMonday.getDate() + 6)
    lastSunday.setHours(23, 59, 59, 999)

    for (const pref of preferences) {
      let totalCompleted = 0
      let totalExpected = 0
      const planSummaries: { planName: string; completed: number; expected: number }[] = []

      // 统计计划
      for (const plan of pref.user.userPlans) {
        const planTimezone = plan.userTimezone || 'Asia/Shanghai'
        const { completed, expected } = await calculatePlanCompletion(
          pref.userId,
          plan.id,
          plan.planType,
          lastMonday,
          lastSunday,
          plan.planExercises,
          planTimezone
        )
        totalCompleted += completed
        totalExpected += expected
        if (expected > 0) {
          planSummaries.push({
            planName: plan.template.nameZh,
            completed,
            expected,
          })
        }
      }

      // 发送总结邮件
      if (totalExpected > 0) {
        try {
          await sendWeeklySummary(
            pref.user.email,
            pref.user.name || '用户',
            lastMonday,
            totalCompleted,
            totalExpected,
            planSummaries
          )
          console.log(`已发送每周总结给 ${pref.user.email}: ${totalCompleted}/${totalExpected}`)
        } catch (error) {
          console.error(`发送每周总结失败给 ${pref.user.email}:`, error)
        }
      }
    }
  } catch (error) {
    console.error('发送每周总结失败:', error)
  }
}

/**
 * 计算计划在指定时间范围内的完成情况
 */
async function calculatePlanCompletion(
  userId: string,
  planId: string,
  planType: 'REHAB' | 'FITNESS',
  startDate: Date,
  endDate: Date,
  planExercises: any[],
  planTimezone: string = 'Asia/Shanghai'
): Promise<{ completed: number; expected: number }> {
  // Calculate expected sessions using interval mode
  let expected = 0
  const dateRange: Date[] = []
  let current = new Date(startDate)
  while (current <= endDate) {
    dateRange.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }

  // Get plan start date for dayInPlan calculation
  const plan = await prisma.userPlan.findUnique({
    where: { id: planId },
    select: { startDate: true, surgeryDate: true },
  })
  const planStartDate = (plan?.surgeryDate || plan?.startDate)?.toISOString().split('T')[0] || startDate.toISOString().split('T')[0]

  // Count expected sessions for each exercise
  for (const exercise of planExercises) {
    for (const date of dateRange) {
      const dateStr = date.toISOString().split('T')[0]
      const dayInPlan = getDayInPlan(planStartDate, planTimezone, dateStr)
      const currentWeek = getCurrentWeek(dayInPlan)

      // Check if exercise is in current week
      if (currentWeek >= exercise.startWeek && currentWeek <= exercise.endWeek) {
        if (hasTaskToday(dayInPlan, exercise)) {
          expected++
        }
      }
    }
  }

  // Count completed checkins
  const whereClause: any = {
    userId,
    scheduledDate: {
      gte: startDate,
      lte: endDate,
    },
    status: 'COMPLETED',
    userPlanId: planId,
  }

  const completed = await prisma.dailyCheckin.count({
    where: whereClause,
  })

  return { completed, expected }
}

/**
 * 检查并发送计划完成通知
 * 供控制器调用，实时触发
 */
export async function checkAndSendPlanCompletion(planId: string, planType: 'REHAB' | 'FITNESS'): Promise<void> {
  try {
    // 获取计划详情
    const plan = await prisma.userPlan.findUnique({
      where: { id: planId },
      include: {
        user: true,
        template: true,
      },
    })

    if (!plan || plan.status !== 'COMPLETED') {
      return
    }

    const templateName = plan.template.nameZh || (planType === 'REHAB' ? '康复计划' : '锻炼计划')

    // 检查用户通知配置
    const pref = await prisma.userNotificationPreference.findUnique({
      where: { userId: plan.userId },
    })

    if (!pref?.emailEnabled || !pref?.planCompletion) {
      return
    }

    // 检查是否已发送过完成通知
    const existingNotification = await prisma.notification.findFirst({
      where: {
        userId: plan.userId,
        planId,
        type: 'EMAIL_PLAN_COMPLETE',
      },
    })

    if (existingNotification) {
      return
    }

    // 创建通知记录并发送邮件
    await prisma.notification.create({
      data: {
        userId: plan.userId,
        type: 'EMAIL_PLAN_COMPLETE',
        planType,
        planId,
        triggerReason: `${templateName} 已完成`,
        status: 'PENDING',
      },
    })

    await sendPlanCompletionEmail(plan.user.email, plan.user.name || '用户', templateName, planType)
    console.log(`已发送计划完成通知给 ${plan.user.email}: ${templateName}`)
  } catch (error) {
    console.error('发送计划完成通知失败:', error)
  }
}
