import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'

// 生产环境必须配置 JWT_SECRET
const JWT_SECRET = process.env.JWT_SECRET || ''
if (!JWT_SECRET) {
  console.error('错误：JWT_SECRET 环境变量未配置')
  console.error('请在 .env 文件中设置 JWT_SECRET，或在生产环境中设置环境变量')
  console.error('生成安全密钥示例：openssl rand -hex 32')
  process.exit(1)
}

const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

/**
 * 生成 JWT 令牌
 */
export function generateToken(payload: { userId: string; email: string; role: string }): string {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  } as jwt.SignOptions)
}

interface TokenPayload {
  userId: string
  email: string
  role: string
}

/**
 * 验证 JWT 令牌
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload & TokenPayload
    if (!decoded) {
      return null
    }
    return {
      userId: String(decoded.userId),
      email: String(decoded.email),
      role: String(decoded.role),
    }
  } catch (error) {
    return null
  }
}

/**
 * 哈希密码
 * rounds = 8 (平衡安全性和性能，12 轮在移动端太慢)
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 8)
}

/**
 * 验证密码
 */
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}

/**
 * 检查密码哈希是否需要升级（从 12 轮降至 8 轮）
 * bcrypt hash 格式：$2a$[cost]$[salt][hash]
 */
export function needsHashUpgrade(hashedPassword: string): boolean {
  const match = hashedPassword.match(/^\$2[aby]\$(\d+)\$/)
  if (!match) return false
  const rounds = parseInt(match[1], 10)
  return rounds > 8 // 大于 8 轮都需要升级
}

/**
 * 重新哈希密码（用于登录后升级）
 */
export async function rehashPassword(password: string): Promise<string> {
  return hashPassword(password)
}

/**
 * 验证 JWT_SECRET 是否已配置（用于启动时检查）
 */
export function validateConfig(): void {
  if (!JWT_SECRET || JWT_SECRET === 'change-this-secret-in-production') {
    console.warn('警告：JWT_SECRET 使用默认值，生产环境务必修改')
  }
}
