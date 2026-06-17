import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

// uploads 目录相对编译产物定位，跨环境一致（本地 apps/api、Railway /app/apps/api、阿里云 /app）
const UPLOADS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../uploads')
import authRoutes from './routes/auth.routes.js'
import exerciseRoutes from './routes/exercises.routes.js'
import userExerciseRoutes from './routes/user-exercises.routes.js'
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
import siteInfoRoutes from './routes/site-info.routes.js'
import legalRoutes, { renderLandingPage } from './routes/legal.routes.js'
import { initScheduledTasks } from './lib/scheduler.js'
import { syncAiCoachConfig } from './lib/sync-ai-coach-config.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// 安全配置
const isDev = process.env.NODE_ENV !== 'production'

// 信任反向代理（Railway/Vercel/Nginx 等）：
// - 让 req.ip 取 X-Forwarded-For 的真实客户端 IP
// - express-rate-limit v8+ 必须此设置才能按用户 IP 限流（否则会把所有代理后的请求当成同一 IP）
// - 值为 1 表示只信任第一跳代理，适合单层代理的 PaaS 部署
app.set('trust proxy', 1)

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
app.use('/uploads', express.static(UPLOADS_DIR))

// 始终允许的官方域名（生产部署地址）
const alwaysAllowedOrigins = [
  // 海外部署
  'https://rehab-plan.netlify.app',
  'https://rehab-app.vercel.app',
  'https://rehabplan.vercel.app',
  'https://rehab-app-production.up.railway.app',
  // 国内部署（gymlog.cn 主域 + 子域 + .com.cn 同名）
  'https://gymlog.cn',
  'https://www.gymlog.cn',
  'https://api.gymlog.cn',
  'https://cdn.gymlog.cn',
  'https://gymlog.com.cn',
  'https://www.gymlog.com.cn',
  'https://api.gymlog.com.cn',
  // Capacitor iOS 原生 WebView 的 origin（App Store 版 iOS App 访问时会是这个 origin）
  'capacitor://localhost',
  'ionic://localhost',
  // 本地开发（已经被 isDev 分支覆盖，但显式加也无害）
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:3003',
]

app.use(
  cors({
    origin: (origin, callback) => {
      // 开发环境放行所有（方便本地调试）
      if (isDev) {
        callback(null, true)
        return
      }

      // 无 origin（同源请求、服务端调用、健康检查、curl）放行
      if (!origin) {
        callback(null, true)
        return
      }

      // 规范化：移除尾部斜杠
      const normalizedOrigin = origin.endsWith('/') ? origin.slice(0, -1) : origin

      // 在始终允许列表中直接通过
      if (alwaysAllowedOrigins.includes(normalizedOrigin)) {
        callback(null, true)
        return
      }

      // 检查 FRONTEND_URL 白名单
      if (process.env.FRONTEND_URL) {
        const allowedOrigins = process.env.FRONTEND_URL
          .split(',')
          .map((url) => url.trim().replace(/\/$/, ''))
        if (allowedOrigins.includes(normalizedOrigin)) {
          callback(null, true)
          return
        }
      }

      // 生产环境未匹配任何白名单 → 拒绝（之前此处放行所有，存在安全隐患）
      console.warn(`[CORS] Blocked origin: ${origin}`)
      callback(new Error('CORS 策略拒绝此来源'))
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
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    commit: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) || process.env.GIT_COMMIT_SHA?.slice(0, 7) || 'unknown',
    uploadsDir: UPLOADS_DIR,
    lottie: (() => {
      try {
        const dir = path.join(UPLOADS_DIR, 'lottie')
        if (!fs.existsSync(dir)) return { exists: false, count: 0 }
        const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'))
        return { exists: true, count: files.length, sample: files.slice(0, 2) }
      } catch (e) {
        return { error: e instanceof Error ? e.message : String(e) }
      }
    })(),
  })
})

// 根路径：主域（gymlog.cn / www.gymlog.cn）返回中文落地页（备案合规：公安会访问主域看内容）；
// api 子域返回 JSON 端点清单
const LANDING_HOSTS = new Set([
  'gymlog.cn', 'www.gymlog.cn',
  'gymlog.com.cn', 'www.gymlog.com.cn',
])
app.get('/', (req, res) => {
  const host = (req.hostname || '').toLowerCase()
  if (LANDING_HOSTS.has(host)) {
    res.set('Content-Type', 'text/html; charset=utf-8')
    res.set('Cache-Control', 'public, max-age=3600')
    res.send(renderLandingPage())
    return
  }
  res.json({
    name: 'Rehab API',
    version: '0.1.0',
    endpoints: {
      health: '/health',
      siteInfo: '/api/site-info',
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
app.use('/api/exercises', userExerciseRoutes)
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
app.use('/api/site-info', siteInfoRoutes)

// 公开法务页（根路径）：/privacy /terms —— App Store 提审需要公开 URL
app.use('/', legalRoutes)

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
  const corsMode = isDev
    ? 'Development mode (all origins allowed)'
    : `Production mode (alwaysAllowed [${alwaysAllowedOrigins.length}] + FRONTEND_URL [${process.env.FRONTEND_URL || 'not set'}])`
  console.log(`🔒 CORS: ${corsMode}`)

  // 同步 AI 教练配置到数据库
  syncAiCoachConfig()

  // 初始化定时任务
  initScheduledTasks()
})

export default app
