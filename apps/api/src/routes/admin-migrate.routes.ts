import { Router, Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'

const router = Router()

// 临时迁移端点 — 执行完后请立即删除此文件及相关路由！
// 需要设置 MIGRATE_SECRET 环境变量作为请求密钥
router.post('/api/_migrate', async (req: Request, res: Response) => {
  const secret = process.env.MIGRATE_SECRET
  const provided = (req.body as any)?.secret || req.query.secret
  if (!secret || provided !== secret) {
    console.log('[MIGRATE] Auth failed:', { provided: JSON.stringify(provided), hasSecret: !!secret })
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  // dev 数据库 URL（从环境变量读取，部署时设置）
  const devDbUrl = process.env.DEV_DATABASE_URL
  if (!devDbUrl) {
    res.status(500).json({ error: 'DEV_DATABASE_URL not set' })
    return
  }

  const logs: string[] = []
  const log = (msg: string) => {
    console.log('[MIGRATE]', msg)
    logs.push(msg)
  }

  const devPrisma = new PrismaClient({ datasources: { db: { url: devDbUrl } } })
  const prodPrisma = new PrismaClient()

  try {
    const emails = [
      'user1@qq.com', 'user2@qq.com', 'user3@qq.com', 'user4@qq.com',
      'user5@qq.com', 'user6@qq.com', 'user7@qq.com', 'user8@qq.com',
    ]

    log('=== 从 dev 读取数据 ===')
    const devUsers = await devPrisma.user.findMany({
      where: { email: { in: emails } },
      orderBy: { email: 'asc' },
    })
    log('用户数: ' + devUsers.length)

    // 收集需要映射的 template 和 exercise
    const templateIdSet = new Set<string>()
    const exerciseIdSet = new Set<string>()
    for (const u of devUsers) {
      const plans = await devPrisma.userPlan.findMany({ where: { userId: u.id } })
      for (const p of plans) {
        templateIdSet.add(p.templateId)
        const exercises = await devPrisma.userPlanExercise.findMany({ where: { userPlanId: p.id } })
        exercises.forEach(e => exerciseIdSet.add(e.exerciseId))
      }
    }

    const devTemplates = await devPrisma.rehabTemplate.findMany({ where: { id: { in: [...templateIdSet] } } })
    const devExercises = await devPrisma.exercise.findMany({ where: { id: { in: [...exerciseIdSet] } } })

    log('=== 构建模板映射 ===')
    const prodTemplates = await prodPrisma.rehabTemplate.findMany({ where: { nameZh: { in: devTemplates.map(t => t.nameZh) } } })
    const templateMap = new Map<string, string>()
    for (const dt of devTemplates) {
      const pt = prodTemplates.find(t => t.nameZh === dt.nameZh)
      if (!pt) throw new Error('prod 中没有模板: ' + dt.nameZh)
      templateMap.set(dt.id, pt.id)
      log('  template: ' + dt.nameZh)
    }

    log('=== 构建动作映射 ===')
    const prodExercises = await prodPrisma.exercise.findMany({ where: { nameZh: { in: devExercises.map(e => e.nameZh) } } })
    const exerciseMap = new Map<string, string>()
    for (const de of devExercises) {
      const pe = prodExercises.find(e => e.nameZh === de.nameZh)
      if (!pe) throw new Error('prod 中没有动作: ' + de.nameZh)
      exerciseMap.set(de.id, pe.id)
      log('  exercise: ' + de.nameZh)
    }

    log('=== 开始迁移 ===')
    for (const du of devUsers) {
      log('--- ' + du.email + ' ---')

      const existing = await prodPrisma.user.findUnique({ where: { email: du.email } })
      if (existing) {
        log('  ⚠️ 已存在，跳过')
        continue
      }

      const newUser = await prodPrisma.user.create({
        data: {
          email: du.email,
          passwordHash: du.passwordHash,
          name: du.name,
          role: du.role,
          languagePreference: du.languagePreference,
        },
      })
      log('  ✅ User created')

      const plans = await devPrisma.userPlan.findMany({ where: { userId: du.id } })
      for (const dp of plans) {
        const newPlan = await prodPrisma.userPlan.create({
          data: {
            userId: newUser.id,
            planType: dp.planType,
            templateId: templateMap.get(dp.templateId)!,
            status: dp.status,
            isCustomized: dp.isCustomized,
            startDate: dp.startDate,
            currentWeek: dp.currentWeek,
            expectedEndDate: dp.expectedEndDate,
            completedAt: dp.completedAt,
            surgeryDate: dp.surgeryDate,
            userTimezone: dp.userTimezone,
            side: dp.side,
          },
        })

        const devPlanExercises = await devPrisma.userPlanExercise.findMany({ where: { userPlanId: dp.id } })
        for (const dpe of devPlanExercises) {
          await prodPrisma.userPlanExercise.create({
            data: {
              userPlanId: newPlan.id,
              planType: dpe.planType,
              exerciseId: exerciseMap.get(dpe.exerciseId)!,
              customNameZh: dpe.customNameZh,
              customNameEn: dpe.customNameEn,
              customVideoUrl: dpe.customVideoUrl,
              sets: dpe.sets,
              reps: dpe.reps,
              frequency: dpe.frequency,
              notes: dpe.notes,
              sortOrder: dpe.sortOrder,
              isActive: dpe.isActive,
              endWeek: dpe.endWeek,
              intervalDays: dpe.intervalDays,
              scheduledDays: dpe.scheduledDays,
              startWeek: dpe.startWeek,
              weeklyFrequency: dpe.weeklyFrequency,
            },
          })
        }
        log('  ✅ UserPlan + ' + devPlanExercises.length + ' exercises')

        const devCheckins = await devPrisma.dailyCheckin.findMany({ where: { userPlanId: dp.id } })
        for (const dc of devCheckins) {
          await prodPrisma.dailyCheckin.create({
            data: {
              userId: newUser.id,
              userPlanId: newPlan.id,
              scheduledDate: dc.scheduledDate,
              status: dc.status,
              notes: dc.notes,
              rating: dc.rating,
              painLevel: dc.painLevel,
              checkinDate: dc.checkinDate,
              planType: dc.planType,
              userTimezone: dc.userTimezone,
            },
          })
        }
        log('  ✅ ' + devCheckins.length + ' DailyCheckin')

        const devSurvey = await devPrisma.userBaselineSurvey.findUnique({ where: { userPlanId: dp.id } })
        if (devSurvey) {
          await prodPrisma.userBaselineSurvey.create({
            data: {
              userId: newUser.id,
              userPlanId: newPlan.id,
              age: devSurvey.age,
              gender: devSurvey.gender,
              surgeryType: devSurvey.surgeryType,
              surgeryDate: devSurvey.surgeryDate,
              weeksPostop: devSurvey.weeksPostop,
              city: devSurvey.city,
              occupation: devSurvey.occupation,
              contact: devSurvey.contact,
              confidenceT0: devSurvey.confidenceT0,
              worryT0: devSurvey.worryT0,
              difficultyT0: devSurvey.difficultyT0,
              maxBarrierMulti: devSurvey.maxBarrierMulti,
              maxBarrierText: devSurvey.maxBarrierText,
              weeklyVisits: devSurvey.weeklyVisits,
              costPerVisit: devSurvey.costPerVisit,
              insuranceRate: devSurvey.insuranceRate,
              travelTime: devSurvey.travelTime,
              transportCost: devSurvey.transportCost,
              needLeave: devSurvey.needLeave,
            },
          })
          log('  ✅ UserBaselineSurvey')
        }

        const devFinal = await devPrisma.userFinalSurvey.findUnique({ where: { userPlanId: dp.id } })
        if (devFinal) {
          await prodPrisma.userFinalSurvey.create({
            data: {
              userId: newUser.id,
              userPlanId: newPlan.id,
              vasPainT1: devFinal.vasPainT1,
              improvementLevel: devFinal.improvementLevel,
              confidenceT1: devFinal.confidenceT1,
              worryT1: devFinal.worryT1,
              difficultyT1: devFinal.difficultyT1,
              confidenceChange: devFinal.confidenceChange,
              worryChange: devFinal.worryChange,
              susQ1: devFinal.susQ1,
              susQ2: devFinal.susQ2,
              susQ3: devFinal.susQ3,
              susQ4: devFinal.susQ4,
              susQ5: devFinal.susQ5,
              susQ6: devFinal.susQ6,
              susQ7: devFinal.susQ7,
              susQ8: devFinal.susQ8,
              susQ9: devFinal.susQ9,
              susQ10: devFinal.susQ10,
              susTotal: devFinal.susTotal,
              savedVisits: devFinal.savedVisits,
              savedTime: devFinal.savedTime,
              savedMoney: devFinal.savedMoney,
              withoutApp: devFinal.withoutApp,
              nps: devFinal.nps,
              openBefore: devFinal.openBefore,
              openHelpful: devFinal.openHelpful,
              familyObservation: devFinal.familyObservation,
              openSuggestion: devFinal.openSuggestion,
              openContinue: devFinal.openContinue,
            },
          })
          log('  ✅ UserFinalSurvey')
        }

        const devRom = await devPrisma.userRomMeasurement.findMany({ where: { userPlanId: dp.id } })
        for (const dr of devRom) {
          await prodPrisma.userRomMeasurement.create({
            data: {
              userId: newUser.id,
              userPlanId: newPlan.id,
              week: dr.week,
              bodyPart: dr.bodyPart,
              item: dr.item,
              value: dr.value,
              notes: dr.notes,
            },
          })
        }
        log('  ✅ ' + devRom.length + ' UserRomMeasurement')

        const devRecovery = await devPrisma.userRecoveryLevel.findMany({ where: { userPlanId: dp.id } })
        for (const dr of devRecovery) {
          await prodPrisma.userRecoveryLevel.create({
            data: {
              userId: newUser.id,
              userPlanId: newPlan.id,
              notes: dr.notes,
              recoveryLevel: dr.recoveryLevel,
            },
          })
        }
        log('  ✅ ' + devRecovery.length + ' UserRecoveryLevel')
      }

      const devNotifs = await devPrisma.notification.findMany({ where: { userId: du.id } })
      for (const dn of devNotifs) {
        await prodPrisma.notification.create({
          data: {
            userId: newUser.id,
            type: dn.type,
            planType: dn.planType,
            planId: dn.planId,
            triggerReason: dn.triggerReason,
            sentAt: dn.sentAt,
            status: dn.status,
          },
        })
      }
      log('  ✅ ' + devNotifs.length + ' Notification')
    }

    log('=== 迁移完成 ===')

    res.json({ success: true, logs })
  } catch (err: any) {
    log('❌ ERROR: ' + err.message)
    res.status(500).json({ success: false, error: err.message, logs })
  } finally {
    await devPrisma.$disconnect()
    await prodPrisma.$disconnect()
  }
})

export default router
