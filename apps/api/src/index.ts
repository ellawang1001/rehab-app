import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import dotenv from 'dotenv'
import path from 'path'
import authRoutes from './routes/auth.routes.js'
import exerciseRoutes from './routes/exercises.routes.js'
import rehabPlanRoutes from './routes/rehab-plans.routes.js'
import checkinRoutes from './routes/checkins.routes.js'
import adminRoutes from './routes/admin.routes.js'
import notificationRoutes from './routes/notifications.routes.js'
import fitnessPlanRoutes from './routes/fitness-plans.routes.js'
import { recoveryLevelRouter } from './routes/recovery-level.routes.js'
import uploadRoutes from './routes/upload.routes.js'
import userPlansRoutes from './routes/user-plans.routes.js'
import romMeasurementRoutes from './routes/rom-measurement.routes.js'
import surveyRoutes from './routes/survey.routes.js'
import aiCoachRoutes from './routes/ai-coach.routes.js'
import { initScheduledTasks } from './lib/scheduler.js'
import { syncAiCoachConfig } from './lib/sync-ai-coach-config.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// 安全配置
const isDev = process.env.NODE_ENV !== 'production'

// Middleware - 配置 helmet 时排除 /uploads 路由的 CSP 限制
app.use(helmet({
  contentSecurityPolicy: false, // 开发环境禁用 CSP，允许跨域加载图片
  crossOriginEmbedderPolicy: false, // 禁用 COEP
  crossOriginOpenerPolicy: false, // 禁用 COOP
  crossOriginResourcePolicy: false, // 禁用 CORP
}))

// 静态文件服务 - 图片上传（在 CORS 之前注册，添加 CORS 头）
app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
  next()
})
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

app.use(
  cors({
    origin: (origin, callback) => {
      // 开发环境允许所有 localhost
      if (isDev) {
        callback(null, true)
        return
      }
      // 生产环境：始终允许的域名列表（带不带尾部斜杠都匹配）
      const alwaysAllowed = [
        'https://rehab-plan.netlify.app',
        'https://rehab-app.vercel.app',
        'https://rehabplan.vercel.app',
        'https://rehab-app-production.up.railway.app',
      ]
      // 规范化 origin（移除尾部斜杠）
      const normalizedOrigin = origin?.endsWith('/') ? origin.slice(0, -1) : origin
      // 如果 origin 在始终允许列表中，直接通过
      if (normalizedOrigin && alwaysAllowed.includes(normalizedOrigin)) {
        callback(null, true)
        return
      }
      // 如果没有设置 FRONTEND_URL，允许所有域名
      if (!process.env.FRONTEND_URL) {
        callback(null, true)
        return
      }
      // 否则检查是否在 FRONTEND_URL 配置中（带不带尾部斜杠都匹配）
      const allowedOrigins = process.env.FRONTEND_URL.split(',').map((url) => url.trim().replace(/\/$/, ''))
      if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
        callback(null, true)
      } else {
        callback(new Error('CORS 策略拒绝此来源'))
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// API 路由
app.get('/', (_req, res) => {
  res.json({
    name: 'Rehab API',
    version: '0.1.0',
    endpoints: {
      health: '/health',
      api: '/api',
      auth: '/api/auth',
      exercises: '/api/admin/exercises',
      rehabPlans: '/api/rehab-plans',
      checkins: '/api/user/checkins',
    },
  })
})

// 注册路由
app.use('/api/auth', authRoutes)
app.use('/api/admin/exercises', exerciseRoutes)
app.use('/api/rehab-plans', rehabPlanRoutes)
app.use('/api/user/checkins', checkinRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/user/notifications', notificationRoutes)
app.use('/api/fitness-plans', fitnessPlanRoutes)
app.use('/api/user/recovery-levels', recoveryLevelRouter)
app.use('/api/upload', uploadRoutes)
app.use('/api/user-plans', userPlansRoutes)
app.use('/api/user/rom-measurements', romMeasurementRoutes)
app.use('/api/user/surveys', surveyRoutes)
app.use('/api/ai-coach', aiCoachRoutes)

// 临时迁移端点 — GET 方式方便直接触发
app.get('/api/_migrate', async (_req, res) => {
  const secret = process.env.MIGRATE_SECRET
  const provided = _req.query.secret
  if (!secret || provided !== secret) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const logs: string[] = []
  const log = (msg: string) => {
    console.log('[MIGRATE]', msg)
    logs.push(msg)
  }

  try {
    const { PrismaClient } = await import('@prisma/client')
    const devDbUrl = process.env.DEV_DATABASE_URL
    if (!devDbUrl) throw new Error('DEV_DATABASE_URL not set')

    const devPrisma = new PrismaClient({ datasources: { db: { url: devDbUrl } } })
    const prodPrisma = new PrismaClient()

    const emails = [
      'user1@qq.com', 'user2@qq.com', 'user3@qq.com', 'user4@qq.com',
      'user5@qq.com', 'user6@qq.com', 'user7@qq.com', 'user8@qq.com',
    ]

    log('=== 从 dev 读取数据 ===')
    const devUsers = await devPrisma.user.findMany({ where: { email: { in: emails } }, orderBy: { email: 'asc' } })
    log('用户数: ' + devUsers.length)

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
      if (existing) { log('  ⚠️ 已存在，跳过'); continue }

      const newUser = await prodPrisma.user.create({
        data: { email: du.email, passwordHash: du.passwordHash, name: du.name, role: du.role, languagePreference: du.languagePreference },
      })
      log('  ✅ User created')

      const plans = await devPrisma.userPlan.findMany({ where: { userId: du.id } })
      for (const dp of plans) {
        const newPlan = await prodPrisma.userPlan.create({
          data: {
            userId: newUser.id, planType: dp.planType, templateId: templateMap.get(dp.templateId)!,
            status: dp.status, isCustomized: dp.isCustomized, startDate: dp.startDate, currentWeek: dp.currentWeek,
            expectedEndDate: dp.expectedEndDate, completedAt: dp.completedAt, surgeryDate: dp.surgeryDate,
            userTimezone: dp.userTimezone, side: dp.side,
          },
        })

        const devPlanExercises = await devPrisma.userPlanExercise.findMany({ where: { userPlanId: dp.id } })
        for (const dpe of devPlanExercises) {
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
        log('  ✅ UserPlan + ' + devPlanExercises.length + ' exercises')

        const devCheckins = await devPrisma.dailyCheckin.findMany({ where: { userPlanId: dp.id } })
        for (const dc of devCheckins) {
          await prodPrisma.dailyCheckin.create({
            data: {
              userId: newUser.id, userPlanId: newPlan.id, scheduledDate: dc.scheduledDate, status: dc.status,
              notes: dc.notes, rating: dc.rating, painLevel: dc.painLevel, checkinDate: dc.checkinDate,
              planType: dc.planType, userTimezone: dc.userTimezone,
            },
          })
        }
        log('  ✅ ' + devCheckins.length + ' DailyCheckin')

        const devSurvey = await devPrisma.userBaselineSurvey.findUnique({ where: { userPlanId: dp.id } })
        if (devSurvey) {
          await prodPrisma.userBaselineSurvey.create({
            data: {
              userId: newUser.id, userPlanId: newPlan.id, age: devSurvey.age, gender: devSurvey.gender,
              surgeryType: devSurvey.surgeryType, surgeryDate: devSurvey.surgeryDate, weeksPostop: devSurvey.weeksPostop,
              city: devSurvey.city, occupation: devSurvey.occupation, contact: devSurvey.contact,
              confidenceT0: devSurvey.confidenceT0, worryT0: devSurvey.worryT0, difficultyT0: devSurvey.difficultyT0,
              maxBarrierMulti: devSurvey.maxBarrierMulti, maxBarrierText: devSurvey.maxBarrierText,
              weeklyVisits: devSurvey.weeklyVisits, costPerVisit: devSurvey.costPerVisit,
              insuranceRate: devSurvey.insuranceRate, travelTime: devSurvey.travelTime,
              transportCost: devSurvey.transportCost, needLeave: devSurvey.needLeave,
            },
          })
          log('  ✅ UserBaselineSurvey')
        }

        const devFinal = await devPrisma.userFinalSurvey.findUnique({ where: { userPlanId: dp.id } })
        if (devFinal) {
          await prodPrisma.userFinalSurvey.create({
            data: {
              userId: newUser.id, userPlanId: newPlan.id, vasPainT1: devFinal.vasPainT1,
              improvementLevel: devFinal.improvementLevel, confidenceT1: devFinal.confidenceT1,
              worryT1: devFinal.worryT1, difficultyT1: devFinal.difficultyT1,
              confidenceChange: devFinal.confidenceChange, worryChange: devFinal.worryChange,
              susQ1: devFinal.susQ1, susQ2: devFinal.susQ2, susQ3: devFinal.susQ3, susQ4: devFinal.susQ4,
              susQ5: devFinal.susQ5, susQ6: devFinal.susQ6, susQ7: devFinal.susQ7, susQ8: devFinal.susQ8,
              susQ9: devFinal.susQ9, susQ10: devFinal.susQ10, susTotal: devFinal.susTotal,
              savedVisits: devFinal.savedVisits, savedTime: devFinal.savedTime, savedMoney: devFinal.savedMoney,
              withoutApp: devFinal.withoutApp, nps: devFinal.nps, openBefore: devFinal.openBefore,
              openHelpful: devFinal.openHelpful, familyObservation: devFinal.familyObservation,
              openSuggestion: devFinal.openSuggestion, openContinue: devFinal.openContinue,
            },
          })
          log('  ✅ UserFinalSurvey')
        }

        const devRom = await devPrisma.userRomMeasurement.findMany({ where: { userPlanId: dp.id } })
        for (const dr of devRom) {
          await prodPrisma.userRomMeasurement.create({
            data: {
              userId: newUser.id, userPlanId: newPlan.id, week: dr.week, bodyPart: dr.bodyPart,
              item: dr.item, value: dr.value, notes: dr.notes,
            },
          })
        }
        log('  ✅ ' + devRom.length + ' UserRomMeasurement')

        const devRecovery = await devPrisma.userRecoveryLevel.findMany({ where: { userPlanId: dp.id } })
        for (const dr of devRecovery) {
          await prodPrisma.userRecoveryLevel.create({
            data: { userId: newUser.id, userPlanId: newPlan.id, notes: dr.notes, recoveryLevel: dr.recoveryLevel },
          })
        }
        log('  ✅ ' + devRecovery.length + ' UserRecoveryLevel')
      }

      const devNotifs = await devPrisma.notification.findMany({ where: { userId: du.id } })
      for (const dn of devNotifs) {
        await prodPrisma.notification.create({
          data: {
            userId: newUser.id, type: dn.type, planType: dn.planType, planId: dn.planId,
            triggerReason: dn.triggerReason, sentAt: dn.sentAt, status: dn.status,
          },
        })
      }
      log('  ✅ ' + devNotifs.length + ' Notification')
    }

    log('=== 迁移完成 ===')
    await devPrisma.$disconnect()
    await prodPrisma.$disconnect()
    res.json({ success: true, logs })
  } catch (err: any) {
    log('❌ ERROR: ' + err.message)
    res.status(500).json({ success: false, error: err.message, logs })
  }
})

// 404 处理器
app.use((_req, res) => {
  res.status(404).json({ error: '请求的资源不存在' })
  return
})

// 全局错误处理器
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction): void => {
  console.error('全局错误:', {
    message: err.message,
    stack: err.stack,
  })

  // Prisma 错误
  if (err.code === 'P2002') {
    res.status(409).json({ error: '资源已存在' })
    return
  }
  if (err.code === 'P2025') {
    res.status(404).json({ error: '资源不存在' })
    return
  }

  // JWT 错误
  if (err.name === 'JsonWebTokenError') {
    res.status(401).json({ error: '无效的令牌' })
    return
  }
  if (err.name === 'TokenExpiredError') {
    res.status(401).json({ error: '令牌已过期' })
    return
  }

  // 默认错误
  res.status(err.status || 500).json({
    error: err.message || '服务器内部错误',
  })
})

app.listen(PORT, () => {
  console.log(`🚀 API server running on http://localhost:${PORT}`)
  console.log(`📊 Health check: http://localhost:${PORT}/health`)
  console.log(`🔐 Auth endpoints: http://localhost:${PORT}/api/auth`)
  console.log(`📋 Exercise management: http://localhost:${PORT}/api/admin/exercises`)
  console.log(`📅 Rehab plans: http://localhost:${PORT}/api/rehab-plans`)
  console.log(`✅ Check-ins: http://localhost:${PORT}/api/user/checkins`)
  console.log(`🔒 CORS: ${isDev ? 'Development mode (all localhost)' : process.env.FRONTEND_URL ? process.env.FRONTEND_URL : 'Production mode (all origins allowed)'}`)

  // 同步 AI 教练配置到数据库
  syncAiCoachConfig()

  // 初始化定时任务
  initScheduledTasks()
})

export default app
