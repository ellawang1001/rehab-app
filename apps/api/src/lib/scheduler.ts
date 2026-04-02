// @ts-ignore - node-cron types not available
import cron from 'node-cron'
import { prisma } from './prisma.js'
import { sendCheckinReminder, sendWeeklySummary, sendPlanCompletionEmail } from './mail.js'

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

  // 查询所有 ACTIVE 且 expectedEndDate < 今天 的康复计划
  const expiredRehabPlans = await prisma.userRehabPlan.findMany({
    where: {
      status: 'ACTIVE',
      expectedEndDate: { lt: today }
    }
  })

  // 批量更新
  for (const plan of expiredRehabPlans) {
    await prisma.userRehabPlan.update({
      where: { id: plan.id },
      data: {
        status: 'COMPLETED',
        completedAt: today
      }
    })
  }

  // 同样处理健身计划
  const expiredFitnessPlans = await prisma.userFitnessPlan.findMany({
    where: {
      status: 'ACTIVE',
      expectedEndDate: { lt: today }
    }
  })

  for (const plan of expiredFitnessPlans) {
    await prisma.userFitnessPlan.update({
      where: { id: plan.id },
      data: {
        status: 'COMPLETED',
        completedAt: today
      }
    })
  }

  console.log(`✅ 自动完成 ${expiredRehabPlans.length + expiredFitnessPlans.length} 个过期计划`)
}

/**
 * 发送每日打卡提醒
 * 仅当用户当天有打卡任务时才发送
 */
async function sendDailyCheckinReminders() {
  try {
    // 获取所有启用了邮件通知的用户
    const preferences = await prisma.userNotificationPreference.findMany({
      where: {
        emailEnabled: true,
      },
      include: {
        user: {
          include: {
            rehabPlans: {
              where: { status: 'ACTIVE' },
              include: {
                template: true,
                planExercises: {
                  where: { isActive: true },
                },
              },
            },
            fitnessPlans: {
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

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const dayOfWeek = today.getDay() // 0 = 周日，1 = 周一...

    for (const pref of preferences) {
      const plansToSend: string[] = []

      // 检查康复计划
      for (const plan of pref.user.rehabPlans) {
        const hasTodayTask = checkHasTodayTask(plan.planExercises, dayOfWeek)
        if (!hasTodayTask) continue

        // 检查是否已完成打卡
        const checkins = await prisma.dailyCheckin.findMany({
          where: {
            userId: pref.userId,
            rehabPlanId: plan.id,
            scheduledDate: {
              gte: today,
              lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
            },
            status: 'COMPLETED',
          },
        })

        // 如果没完成打卡，加入提醒列表
        if (checkins.length === 0) {
          plansToSend.push(plan.template.nameZh)
        }
      }

      // 检查锻炼计划
      for (const plan of pref.user.fitnessPlans) {
        const hasTodayTask = checkHasTodayTask(plan.planExercises, dayOfWeek)
        if (!hasTodayTask) continue

        // 检查是否已完成打卡
        const checkins = await prisma.dailyCheckin.findMany({
          where: {
            userId: pref.userId,
            fitnessPlanId: plan.id,
            scheduledDate: {
              gte: today,
              lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
            },
            status: 'COMPLETED',
          },
        })

        // 如果没完成打卡，加入提醒列表
        if (checkins.length === 0) {
          plansToSend.push(plan.template.nameZh)
        }
      }

      // 发送提醒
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
function checkHasTodayTask(planExercises: any[], dayOfWeek: number): boolean {
  return planExercises.some((exercise) => {
    if (!exercise.scheduledDays) return false
    const days = Array.isArray(exercise.scheduledDays)
      ? exercise.scheduledDays
      : JSON.parse(exercise.scheduledDays || '[]')
    return days.includes(dayOfWeek)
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
            rehabPlans: {
              where: { status: 'ACTIVE' },
              include: {
                template: true,
                planExercises: {
                  where: { isActive: true },
                },
              },
            },
            fitnessPlans: {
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

      // 统计康复计划
      for (const plan of pref.user.rehabPlans) {
        const { completed, expected } = await calculatePlanCompletion(
          pref.userId,
          plan.id,
          'REHAB',
          lastMonday,
          lastSunday,
          plan.planExercises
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

      // 统计锻炼计划
      for (const plan of pref.user.fitnessPlans) {
        const { completed, expected } = await calculatePlanCompletion(
          pref.userId,
          plan.id,
          'FITNESS',
          lastMonday,
          lastSunday,
          plan.planExercises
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
  planExercises: any[]
): Promise<{ completed: number; expected: number }> {
  // 计算应执行的总次数
  let expected = 0
  const dateRange: Date[] = []
  let current = new Date(startDate)
  while (current <= endDate) {
    dateRange.push(new Date(current))
    current.setDate(current.getDate() + 1)
  }

  // 统计每个动作应执行的次数
  for (const exercise of planExercises) {
    if (!exercise.scheduledDays) continue
    const scheduledDays = Array.isArray(exercise.scheduledDays)
      ? exercise.scheduledDays
      : JSON.parse(exercise.scheduledDays || '[]')

    for (const date of dateRange) {
      const dayOfWeek = date.getDay()
      if (scheduledDays.includes(dayOfWeek)) {
        expected++
      }
    }
  }

  // 统计实际完成的打卡次数
  const whereClause: any = {
    userId,
    scheduledDate: {
      gte: startDate,
      lte: endDate,
    },
    status: 'COMPLETED',
  }

  if (planType === 'REHAB') {
    whereClause.rehabPlanId = planId
  } else {
    whereClause.fitnessPlanId = planId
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
    let plan: any
    let templateName: string

    if (planType === 'REHAB') {
      plan = await prisma.userRehabPlan.findUnique({
        where: { id: planId },
        include: {
          user: true,
          template: true,
        },
      })
      templateName = plan?.template?.nameZh || '康复计划'
    } else {
      plan = await prisma.userFitnessPlan.findUnique({
        where: { id: planId },
        include: {
          user: true,
          template: true,
        },
      })
      templateName = plan?.template?.nameZh || '锻炼计划'
    }

    if (!plan || plan.status !== 'COMPLETED') {
      return
    }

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
