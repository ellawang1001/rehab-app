import { Router } from 'express'
import {
  getBodyMeasurements,
  getBodyMeasurementStats,
  createBodyMeasurement,
  updateBodyMeasurement,
  deleteBodyMeasurement,
} from '../controllers/body-measurement.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有路由都需要认证
router.use(authMiddleware)

// 身体数据管理
router.get('/', getBodyMeasurements)
router.get('/stats', getBodyMeasurementStats)
router.post('/', createBodyMeasurement)
router.put('/:id', updateBodyMeasurement)
router.delete('/:id', deleteBodyMeasurement)

export default router
