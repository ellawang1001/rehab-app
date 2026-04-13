import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.middleware.js'
import * as aiCoachController from '../controllers/ai-coach.controller.js'

const router = Router()

// 公开接口（不需要登录）
router.get('/exercises', aiCoachController.getAvailableExercises)
router.get('/config', aiCoachController.getExerciseConfig)

// 需要登录的接口
router.use(authMiddleware)
router.post('/sessions', aiCoachController.createSession)
router.get('/sessions', aiCoachController.getSessionHistory)
router.get('/trends/rom', aiCoachController.getRomTrend)

export default router
