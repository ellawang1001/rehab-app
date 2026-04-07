import { Router } from 'express'
import { getUserPlans, getUserPlan, getTodayTraining } from '../controllers/user-plan.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

router.use(authMiddleware)

/**
 * @route   GET /api/user-plans/:id/today
 * @desc    获取当天的训练内容（Today 视图专用 - 轻量级接口）
 * @access  Private
 */
router.get('/:id/today', getTodayTraining)

/**
 * @route   GET /api/user-plans/:id
 * @desc    获取单个用户计划详情（统一接口，支持康复/健身计划）
 * @access  Private
 */
router.get('/:id', getUserPlan)

/**
 * @route   GET /api/user-plans?status=all|ACTIVE|COMPLETED&planType=all|REHAB|FITNESS
 * @desc    获取用户计划列表（支持状态和类型筛选）
 * @access  Private
 */
router.get('/', getUserPlans)

export default router
