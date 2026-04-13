import { Router } from 'express'
import {
  getRomWeeks,
  getRomMeasurements,
  batchUpsertRomMeasurements,
  deleteRomMeasurement,
  getRomCompareData,
} from '../controllers/rom-measurement.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有路由都需要认证
router.use(authMiddleware)

// 获取 ROM 周数列表
router.get('/weeks', getRomWeeks)

// 获取 ROM 测量数据
router.get('/', getRomMeasurements)

// 批量创建/更新 ROM 数据
router.post('/batch', batchUpsertRomMeasurements)

// 删除 ROM 数据
router.delete('/:id', deleteRomMeasurement)

// 获取 ROM 对比数据
router.get('/compare', getRomCompareData)

export default router
