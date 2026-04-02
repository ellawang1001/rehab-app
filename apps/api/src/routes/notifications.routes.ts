import { Router } from 'express'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  checkMissedCheckins,
  getNotifications,
  markNotificationAsRead,
} from '../controllers/notification.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有路由都需要认证
router.use(authMiddleware)

// 通知配置管理
router.get('/preferences', getNotificationPreferences)
router.put('/preferences', updateNotificationPreferences)

// 缺失打卡检查
router.post('/check-missed', checkMissedCheckins)

// 通知管理
router.get('/', getNotifications)
router.put('/:id/read', markNotificationAsRead)

export default router
