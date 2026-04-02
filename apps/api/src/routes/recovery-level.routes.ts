import { Router } from 'express'
import {
  getRecoveryLevelOverview,
  getRecoveryLevels,
  getRecoveryLevelCompare,
  createOrUpdateRecoveryLevel,
  getRecoveryLevelByPlan,
  deleteRecoveryLevel,
} from '../controllers/recovery-level.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有恢复程度接口都需要认证
router.use(authMiddleware)

// 获取康复效果概览数据
router.get('/overview', getRecoveryLevelOverview)

// 获取恢复程度记录列表
router.get('/', getRecoveryLevels)

// 获取已完成计划的恢复程度对比
router.get('/compare', getRecoveryLevelCompare)

// 获取单个计划的恢复程度历史记录
router.get('/:planId', getRecoveryLevelByPlan)

// 创建/更新恢复程度记录
router.post('/', createOrUpdateRecoveryLevel)

// 删除恢复程度记录
router.delete('/:id', deleteRecoveryLevel)

export { router as recoveryLevelRouter }
