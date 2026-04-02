import { Request, Response, NextFunction } from 'express'
import { verifyToken } from '../utils/token.js'

// 扩展 Express Request 类型
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string
        email: string
        role: string
      }
    }
  }
}

/**
 * JWT 认证中间件
 */
export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: '未授权：请提供访问令牌' })
    return
  }

  const token = authHeader.substring(7) // 移除 "Bearer " 前缀
  const decoded = verifyToken(token)

  if (!decoded) {
    res.status(401).json({ error: '无效的令牌或令牌已过期' })
    return
  }

  req.user = decoded
  next()
}

/**
 * 管理员权限中间件
 */
export function adminMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'ADMIN') {
    res.status(403).json({ error: '禁止访问：需要管理员权限' })
    return
  }
  next()
}
