import { Router } from 'express'
import { register, login, getMe, logout, updateProfile, refreshToken, deleteAccount, forgotPassword, resetPassword } from '../controllers/auth.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'
import { authLimiter } from '../middleware/rate-limit.middleware.js'

const router = Router()

/**
 * @route   POST /api/auth/register
 * @desc    用户注册
 * @access  Public
 */
router.post('/register', authLimiter, register)

/**
 * @route   POST /api/auth/login
 * @desc    用户登录
 * @access  Public
 */
router.post('/login', authLimiter, login)

/**
 * @route   POST /api/auth/forgot-password
 * @desc    忘记密码：发送重置验证码
 * @access  Public
 */
router.post('/forgot-password', authLimiter, forgotPassword)

/**
 * @route   POST /api/auth/reset-password
 * @desc    用验证码重置密码（成功后返回 token 自动登录）
 * @access  Public
 */
router.post('/reset-password', authLimiter, resetPassword)

/**
 * @route   POST /api/auth/logout
 * @desc    用户登出
 * @access  Private
 */
router.post('/logout', authMiddleware, logout)

/**
 * @route   GET /api/auth/me
 * @desc    获取当前用户信息
 * @access  Private
 */
router.get('/me', authMiddleware, getMe)

/**
 * @route   PUT /api/auth/profile
 * @desc    更新用户信息
 * @access  Private
 */
router.put('/profile', authMiddleware, updateProfile)

/**
 * @route   POST /api/auth/refresh
 * @desc    刷新 Token
 * @access  Private
 */
router.post('/refresh', authMiddleware, refreshToken)

/**
 * @route   DELETE /api/auth/account
 * @desc    删除账号（不可恢复）
 * @access  Private
 */
router.delete('/account', authMiddleware, deleteAccount)

export default router
