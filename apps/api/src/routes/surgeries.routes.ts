import { Router } from 'express'
import {
  getSurgeries,
  getSurgery,
  createSurgery,
  updateSurgery,
  deleteSurgery,
} from '../controllers/surgery.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有端点都需要认证
router.use(authMiddleware)

/**
 * @route   GET /api/user/surgeries
 * @desc    获取手术记录列表
 * @access  Private
 */
router.get('/', getSurgeries)

/**
 * @route   GET /api/user/surgeries/:id
 * @desc    获取单个手术记录详情
 * @access  Private
 */
router.get('/:id', getSurgery)

/**
 * @route   POST /api/user/surgeries
 * @desc    创建手术记录
 * @access  Private
 */
router.post('/', createSurgery)

/**
 * @route   PUT /api/user/surgeries/:id
 * @desc    更新手术记录
 * @access  Private
 */
router.put('/:id', updateSurgery)

/**
 * @route   DELETE /api/user/surgeries/:id
 * @desc    删除手术记录
 * @access  Private
 */
router.delete('/:id', deleteSurgery)

export default router
