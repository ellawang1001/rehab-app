import { Router } from 'express'
import {
  getUserFitnessPlans,
  getUserFitnessPlan,
  updateFitnessPlanStatus,
  generateFitnessPlan,
} from '../controllers/fitness-plan.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有路由都需要认证
router.use(authMiddleware)

/**
 * @route   POST /api/fitness-plans/generate
 * @desc    创建健身计划
 * @access  Private
 */
router.post('/generate', generateFitnessPlan)

/**
 * @route   GET /api/fitness-plans
 * @desc    获取用户的健身计划列表
 * @access  Private
 */
router.get('/', getUserFitnessPlans)

/**
 * @route   GET /api/fitness-plans/:id
 * @desc    获取单个健身计划详情
 * @access  Private
 */
router.get('/:id', getUserFitnessPlan)

/**
 * @route   PUT /api/fitness-plans/:id/status
 * @desc    更新健身计划状态
 * @access  Private
 */
router.put('/:id/status', updateFitnessPlanStatus)

export default router
