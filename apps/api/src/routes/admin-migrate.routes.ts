import { Router, Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const router = Router()

// 临时迁移端点 — 执行完后请立即删除此路由！
// GET /api/_migrate?secret=migrate-2026-secret
router.get('/api/_migrate', async (req: Request, res: Response) => {
  const secret = process.env.MIGRATE_SECRET
  const provided = req.query.secret
  if (!secret || provided !== secret) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const logs: string[] = []
  const log = (msg: string) => { console.log('[MIGRATE]', msg); logs.push(msg) }

  try {
    const exportPath = path.join(process.cwd(), 'apps/api/scripts', 'user-export.json')
    const exportData = JSON.parse(fs.readFileSync(exportPath, 'utf-8'))
    const prodPrisma = new PrismaClient()

    // 构建模板和动作的 ID 映射
    log('=== 构建模板映射 ===')
    const templateNames = exportData.templates.map((t: any) => t.nameZh)
    const prodTemplates = await prodPrisma.rehabTemplate.findMany()
    const templateMap = new Map<string, string>()
    const nameOverrides: Record<string, string> = {
      'ACL': '前交叉韧带（自体/异体/人工）重建术后康复程序',
    }
    for (const dt of exportData.templates) {
      const resolvedName = nameOverrides[dt.nameZh] || dt.nameZh
      const pt = prodTemplates.find((t: any) => t.nameZh === resolvedName)
      if (!pt) throw new Error('prod 中没有模板: ' + dt.nameZh + ' (resolved: ' + resolvedName + ')')
      templateMap.set(dt.id, pt.id)
      log('  template: ' + dt.nameZh + ' => ' + resolvedName)
    }

    log('=== 构建动作映射 ===')
    const exerciseNames = exportData.exercises.map((e: any) => e.nameZh)
    const prodExercises = await prodPrisma.exercise.findMany({ where: { nameZh: { in: exerciseNames } } })
    const exerciseMap = new Map<string, string>()
    for (const de of exportData.exercises) {
      const pe = prodExercises.find((e: any) => e.nameZh === de.nameZh)
      if (!pe) throw new Error('prod 中没有动作: ' + de.nameZh)
      exerciseMap.set(de.id, pe.id)
      log('  exercise: ' + de.nameZh)
    }

    log('=== 开始迁移 ===')
    for (const userData of exportData.users) {
      const u = userData.user
      log('--- ' + u.email + ' ---')

      const existing = await prodPrisma.user.findUnique({ where: { email: u.email } })
      if (existing) { log('  ⚠️ 已存在，跳过'); continue }

      const newUser = await prodPrisma.user.create({
        data: { email: u.email, passwordHash: u.passwordHash, name: u.name, role: u.role, languagePreference: u.languagePreference },
      })
      log('  ✅ User created')

      for (const dp of userData.plans) {
        const newPlan = await prodPrisma.userPlan.create({
          data: {
            userId: newUser.id, planType: dp.planType, templateId: templateMap.get(dp.templateId)!,
            status: dp.status, isCustomized: dp.isCustomized, startDate: new Date(dp.startDate),
            currentWeek: dp.currentWeek, expectedEndDate: new Date(dp.expectedEndDate),
            completedAt: dp.completedAt ? new Date(dp.completedAt) : null,
            surgeryDate: dp.surgeryDate ? new Date(dp.surgeryDate) : null,
            userTimezone: dp.userTimezone, side: dp.side,
          },
        })

        for (const dpe of dp.exercises) {
          await prodPrisma.userPlanExercise.create({
            data: {
              userPlanId: newPlan.id, planType: dpe.planType, exerciseId: exerciseMap.get(dpe.exerciseId)!,
              customNameZh: dpe.customNameZh, customNameEn: dpe.customNameEn, customVideoUrl: dpe.customVideoUrl,
              sets: dpe.sets, reps: dpe.reps, frequency: dpe.frequency, notes: dpe.notes, sortOrder: dpe.sortOrder,
              isActive: dpe.isActive, endWeek: dpe.endWeek, intervalDays: dpe.intervalDays,
              scheduledDays: dpe.scheduledDays, startWeek: dpe.startWeek, weeklyFrequency: dpe.weeklyFrequency,
            },
          })
        }
        log('  ✅ UserPlan + ' + dp.exercises.length + ' exercises')

        for (const dc of dp.checkins) {
          await prodPrisma.dailyCheckin.create({
            data: {
              userId: newUser.id, userPlanId: newPlan.id, scheduledDate: new Date(dc.scheduledDate), status: dc.status,
              notes: dc.notes, rating: dc.rating, painLevel: dc.painLevel, checkinDate: dc.checkinDate ? new Date(dc.checkinDate) : null,
              planType: dc.planType, userTimezone: dc.userTimezone,
            },
          })
        }
        log('  ✅ ' + dp.checkins.length + ' DailyCheckin')

        if (dp.baselineSurvey) {
          const bs = dp.baselineSurvey
          await prodPrisma.userBaselineSurvey.create({
            data: {
              userId: newUser.id, userPlanId: newPlan.id, age: bs.age, gender: bs.gender,
              surgeryType: bs.surgeryType, surgeryDate: new Date(bs.surgeryDate), weeksPostop: bs.weeksPostop,
              city: bs.city, occupation: bs.occupation, contact: bs.contact,
              confidenceT0: bs.confidenceT0, worryT0: bs.worryT0, difficultyT0: bs.difficultyT0,
              maxBarrierMulti: bs.maxBarrierMulti, maxBarrierText: bs.maxBarrierText,
              weeklyVisits: bs.weeklyVisits, costPerVisit: bs.costPerVisit,
              insuranceRate: bs.insuranceRate, travelTime: bs.travelTime,
              transportCost: bs.transportCost, needLeave: bs.needLeave,
            },
          })
          log('  ✅ UserBaselineSurvey')
        }

        if (dp.finalSurvey) {
          const fs = dp.finalSurvey
          await prodPrisma.userFinalSurvey.create({
            data: {
              userId: newUser.id, userPlanId: newPlan.id, vasPainT1: fs.vasPainT1,
              improvementLevel: fs.improvementLevel, confidenceT1: fs.confidenceT1,
              worryT1: fs.worryT1, difficultyT1: fs.difficultyT1,
              confidenceChange: fs.confidenceChange, worryChange: fs.worryChange,
              susQ1: fs.susQ1, susQ2: fs.susQ2, susQ3: fs.susQ3, susQ4: fs.susQ4,
              susQ5: fs.susQ5, susQ6: fs.susQ6, susQ7: fs.susQ7, susQ8: fs.susQ8,
              susQ9: fs.susQ9, susQ10: fs.susQ10, susTotal: fs.susTotal,
              savedVisits: fs.savedVisits, savedTime: fs.savedTime, savedMoney: fs.savedMoney,
              withoutApp: fs.withoutApp, nps: fs.nps, openBefore: fs.openBefore,
              openHelpful: fs.openHelpful, familyObservation: fs.familyObservation,
              openSuggestion: fs.openSuggestion, openContinue: fs.openContinue,
            },
          })
          log('  ✅ UserFinalSurvey')
        }

        for (const dr of dp.rom) {
          await prodPrisma.userRomMeasurement.create({
            data: {
              userId: newUser.id, userPlanId: newPlan.id, week: dr.week, bodyPart: dr.bodyPart,
              item: dr.item, value: dr.value, notes: dr.notes,
            },
          })
        }
        log('  ✅ ' + dp.rom.length + ' UserRomMeasurement')

        for (const dr of dp.recovery) {
          await prodPrisma.userRecoveryLevel.create({
            data: { userId: newUser.id, userPlanId: newPlan.id, notes: dr.notes, recoveryLevel: dr.recoveryLevel },
          })
        }
        log('  ✅ ' + dp.recovery.length + ' UserRecoveryLevel')
      }

      for (const dn of userData.notifications) {
        await prodPrisma.notification.create({
          data: {
            userId: newUser.id, type: dn.type, planType: dn.planType, planId: dn.planId,
            triggerReason: dn.triggerReason, sentAt: dn.sentAt, status: dn.status,
          },
        })
      }
      log('  ✅ ' + userData.notifications.length + ' Notification')
    }

    log('=== 迁移完成 ===')
    await prodPrisma.$disconnect()
    res.json({ success: true, logs })
  } catch (err: any) {
    log('❌ ERROR: ' + err.message)
    res.status(500).json({ success: false, error: err.message, logs })
  }
})

export default router
