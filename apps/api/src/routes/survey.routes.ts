import { Router } from 'express'
import {
  getUserSurveys,
  createBaselineSurvey,
  createFinalSurvey,
  getSurveyCompareData,
} from '../controllers/survey.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有路由都需要认证
router.use(authMiddleware)

// 获取 Survey 状态
router.get('/', getUserSurveys)

// 创建基线 Survey
router.post('/baseline', createBaselineSurvey)

// 创建终期 Survey
router.post('/final', createFinalSurvey)

// 获取 Survey 对比数据
router.get('/compare', getSurveyCompareData)

export default router
