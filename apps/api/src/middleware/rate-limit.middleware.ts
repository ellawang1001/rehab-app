import rateLimit from 'express-rate-limit'

/**
 * 登录/注册限速：防暴力破解，但放宽阈值避免误伤共享 IP 用户（NAT/办公网/公共 WiFi 后多用户）
 * 默认 15 分钟内同一 IP 最多 1000 次，失败请求也计数
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 分钟
  limit: 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: '请求过于频繁，请稍后再试' },
  // 仅生产环境启用限速；dev/test 均跳过（避免本地调试和 vitest 测试被限流）
  skip: () => process.env.NODE_ENV !== 'production',
})

/**
 * 宽松限速：用于其他公开端点（如 /api/auth/me 刷新信息这类）
 * 默认 1 分钟内同一 IP 最多 60 次
 */
export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: '请求过于频繁，请稍后再试' },
  skip: () => process.env.NODE_ENV !== 'production',
})
