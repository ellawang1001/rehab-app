import { Router } from 'express'
import {
  getRehabPhases,
  createRehabPhase,
  updateRehabPhase,
  deleteRehabPhase,
} from '../controllers/rehab-phase.controller.js'
import {
  getRehabTemplates,
  createRehabTemplate,
  getRehabTemplate,
  addExerciseToTemplate,
  removeExerciseFromTemplate,
  deleteRehabTemplate,
  updateRehabTemplate,
  updateRehabTemplateStatus,
  addDescriptionToTemplate,
  updateTemplateDescription,
  deleteTemplateDescription,
} from '../controllers/rehab-template.controller.js'
import { getAnalytics } from '../controllers/analytics.controller.js'
import { authMiddleware, adminMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有路由都需要管理员权限
router.use(authMiddleware)
router.use(adminMiddleware)

// 康复阶段管理
router.get('/rehab-phases', getRehabPhases)
router.post('/rehab-phases', createRehabPhase)
router.put('/rehab-phases/:id', updateRehabPhase)
router.delete('/rehab-phases/:id', deleteRehabPhase)

// 康复计划模板管理
router.get('/rehab-templates', getRehabTemplates)
router.post('/rehab-templates', createRehabTemplate)
router.get('/rehab-templates/:id', getRehabTemplate)
router.put('/rehab-templates/:id', updateRehabTemplate)
router.put('/rehab-templates/:id/status', updateRehabTemplateStatus)
router.post('/rehab-templates/:id/exercises', addExerciseToTemplate)
router.delete('/rehab-templates/:templateId/exercises/:exerciseId', removeExerciseFromTemplate)
router.delete('/rehab-templates/:id', deleteRehabTemplate)

// 康复计划模板描述管理
router.post('/rehab-templates/:id/descriptions', addDescriptionToTemplate)
router.put('/rehab-templates/descriptions/:id', updateTemplateDescription)
router.delete('/rehab-templates/descriptions/:id', deleteTemplateDescription)

// 数据分析
router.get('/analytics', getAnalytics)

export default router
