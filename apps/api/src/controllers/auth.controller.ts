import { Request, Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { hashPassword, verifyPassword, generateToken, needsHashUpgrade, rehashPassword } from '../utils/token.js'

/**
 * 用户注册
 * POST /api/auth/register
 */
export async function register(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, name, language } = req.body

    // 验证必填字段
    if (!email || !password) {
      res.status(400).json({ error: '邮箱和密码是必填项' })
      return
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: '邮箱格式不正确' })
      return
    }

    // 验证密码强度
    if (password.length < 5) {
      res.status(400).json({ error: '密码长度至少为 5 位' })
      return
    }

    // 检查邮箱是否已存在
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      res.status(409).json({ error: '该邮箱已被注册' })
      return
    }

    // 哈希密码并创建用户
    const passwordHash = await hashPassword(password)

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: name || null,
        languagePreference: language || 'ZH',
        role: 'USER', // 默认普通用户
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        languagePreference: true,
        createdAt: true,
      },
    })

    // 生成 JWT 令牌
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    })

    res.status(201).json({
      message: '注册成功',
      user,
      token,
    })
  } catch (error) {
    console.error('注册失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 用户登录
 * POST /api/auth/login
 */
export async function login(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body

    // 验证必填字段
    if (!email || !password) {
      res.status(400).json({ error: '邮箱和密码是必填项' })
      return
    }

    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email },
    })

    if (!user) {
      res.status(401).json({ error: '邮箱或密码错误' })
      return
    }

    // 验证密码
    const isValidPassword = await verifyPassword(password, user.passwordHash)

    if (!isValidPassword) {
      res.status(401).json({ error: '邮箱或密码错误' })
      return
    }

    // 密码哈希升级检查（从 12 轮降至 8 轮）
    // 异步升级，不阻塞登录响应
    if (needsHashUpgrade(user.passwordHash)) {
      rehashPassword(password).then(newHash => {
        prisma.user.update({
          where: { id: user.id },
          data: { passwordHash: newHash }
        }).catch(err => {
          console.error('密码哈希升级失败:', err)
        })
      }).catch(err => {
        console.error('密码重新哈希失败:', err)
      })
    }

    // 更新最后登录时间
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    })

    // 生成 JWT 令牌
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    })

    // 返回用户信息（不含密码）
    const userResponse = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      languagePreference: user.languagePreference,
      lastLoginAt: user.lastLoginAt,
    }

    res.json({
      message: '登录成功',
      user: userResponse,
      token,
    })
  } catch (error) {
    console.error('登录失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 获取当前用户信息
 * GET /api/auth/me
 */
export async function getMe(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未授权' })
      return
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        languagePreference: true,
        createdAt: true,
        lastLoginAt: true,
      },
    })

    if (!user) {
      res.status(404).json({ error: '用户不存在' })
      return
    }

    res.json({ user })
  } catch (error) {
    console.error('获取用户信息失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 用户登出
 * POST /api/auth/logout
 */
export async function logout(_req: Request, res: Response): Promise<void> {
  // JWT 是无状态的，登出只需在客户端删除 token
  // 如果需要使令牌失效，可以将 token 加入黑名单（可选功能）
  res.json({ message: '登出成功' })
}

/**
 * 更新用户信息
 * PUT /api/auth/profile
 */
export async function updateProfile(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未授权' })
      return
    }

    const { name, languagePreference } = req.body

    const user = await prisma.user.update({
      where: { id: req.user.userId },
      data: {
        ...(name !== undefined && { name }),
        ...(languagePreference !== undefined && { languagePreference }),
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        languagePreference: true,
      },
    })

    res.json({ user })
  } catch (error) {
    console.error('更新用户信息失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 删除账号（不可恢复）
 * DELETE /api/auth/account
 */
export async function deleteAccount(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未授权' })
      return
    }

    const { password } = req.body

    if (!password) {
      res.status(400).json({ error: '请输入密码以确认删除' })
      return
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    })

    if (!user) {
      res.status(404).json({ error: '用户不存在' })
      return
    }

    // 防止管理员账号自删导致后台锁死
    if (user.role === 'ADMIN') {
      res.status(403).json({ error: '管理员账号不能自助删除' })
      return
    }

    // 校验密码（防误删 + 防盗号）
    const isValidPassword = await verifyPassword(password, user.passwordHash)
    if (!isValidPassword) {
      res.status(401).json({ error: '密码错误' })
      return
    }

    // 事务删除：先删无外键关系的 AiCoachExerciseSession，再删 User
    // User 的其余关联均为 onDelete: Cascade，会自动级联清除
    await prisma.$transaction([
      prisma.aiCoachExerciseSession.deleteMany({ where: { userId: user.id } }),
      prisma.user.delete({ where: { id: user.id } }),
    ])

    res.json({ message: '账号已删除' })
  } catch (error) {
    console.error('删除账号失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '服务器错误' })
  }
}

/**
 * 刷新 Token
 * POST /api/auth/refresh
 */
export async function refreshToken(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: '未授权' })
      return
    }

    // 生成新的 token
    const token = generateToken({
      userId: req.user.userId,
      email: req.user.email,
      role: req.user.role,
    })

    res.json({ token })
  } catch (error) {
    console.error('刷新 Token 失败:', {
      message: error instanceof Error ? error.message : '未知错误',
      stack: error instanceof Error ? error.stack : undefined,
    })
    res.status(500).json({ error: '服务器错误' })
  }
}
