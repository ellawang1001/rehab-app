import { Router } from 'express'
import {
  getRehabTemplates,
  createRehabTemplate,
  getRehabTemplate,
  addExerciseToTemplate,
  removeExerciseFromTemplate,
  deleteRehabTemplate,
  updateRehabTemplateStatus,
  addDescriptionToTemplate,
  updateTemplateDescription,
  deleteTemplateDescription,
} from '../controllers/rehab-template.controller.js'
import {
  getUserRehabTemplates,
  getUserFitnessTemplates,
  getUserTemplateDetail,
  getUserTemplates,
  getAvailableRehabPlans,
} from '../controllers/user-template.controller.js'
import {
  generateRehabPlan,
  getUserRehabPlans,
  getUserRehabPlan,
  updateRehabPlanStatus,
} from '../controllers/rehab-user-plan.controller.js'
import { authMiddleware, adminMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// ============================================
// 管理员路由 - 康复计划模板管理
// ============================================
router.use('/admin', authMiddleware, adminMiddleware)

/**
 * @route   GET /api/rehab-plans/admin/templates
 * @desc    获取康复计划模板列表
 * @access  Admin
 */
router.get('/admin/templates', getRehabTemplates)

/**
 * @route   POST /api/rehab-plans/admin/templates
 * @desc    创建康复计划模板
 * @access  Admin
 */
router.post('/admin/templates', createRehabTemplate)

/**
 * @route   POST /api/rehab-plans/admin/templates/:id/descriptions
 * @desc    添加描述到康复计划模板
 * @access  Admin
 *
 * NOTE: Must be defined before GET /admin/templates/:id
 */
router.post('/admin/templates/:id/descriptions', addDescriptionToTemplate)

/**
 * @route   PUT /api/rehab-plans/admin/templates/descriptions/:id
 * @desc    更新康复计划模板描述
 * @access  Admin
 *
 * NOTE: Must be defined before GET /admin/templates/:id
 */
router.put('/admin/templates/descriptions/:id', updateTemplateDescription)

/**
 * @route   DELETE /api/rehab-plans/admin/templates/descriptions/:id
 * @desc    删除康复计划模板描述
 * @access  Admin
 *
 * NOTE: Must be defined before GET /admin/templates/:id
 */
router.delete('/admin/templates/descriptions/:id', deleteTemplateDescription)

/**
 * @route   GET /api/rehab-plans/admin/templates/:id
 * @desc    获取单个康复计划模板详情
 * @access  Admin
 */
router.get('/admin/templates/:id', getRehabTemplate)

/**
 * @route   POST /api/rehab-plans/admin/templates/:id/exercises
 * @desc    添加动作到康复计划模板
 * @access  Admin
 */
router.post('/admin/templates/:id/exercises', addExerciseToTemplate)

/**
 * @route   DELETE /api/rehab-plans/admin/templates/:templateId/exercises/:exerciseId
 * @desc    从康复计划模板删除动作
 * @access  Admin
 */
router.delete('/admin/templates/:templateId/exercises/:exerciseId', removeExerciseFromTemplate)

/**
 * @route   DELETE /api/rehab-plans/admin/templates/:id
 * @desc    删除康复计划模板
 * @access  Admin
 */
router.delete('/admin/templates/:id', deleteRehabTemplate)

/**
 * @route   PUT /api/rehab-plans/admin/templates/:id/status
 * @desc    更新康复计划模板状态
 * @access  Admin
 */
router.put('/admin/templates/:id/status', updateRehabTemplateStatus)

// ============================================
// 公开只读路由 - 计划目录（游客可浏览，无需登录）
// ============================================
/**
 * @route   GET /api/rehab-plans/templates?type=all|REHAB|FITNESS
 * @access  Public（只读目录）
 */
router.get('/templates', getUserTemplates)

/**
 * @route   GET /api/rehab-plans/templates/:id
 * @access  Public（只读目录）
 */
router.get('/templates/:id', getUserTemplateDetail)

// ============================================
// 用户路由 - 需登录
// ============================================
router.use(authMiddleware)

/**
 * @route   GET /api/rehab-plans/user-templates
 * @desc    获取所有活跃的康复训练模板（用户端）
 * @access  Private
 * @deprecated 使用 /templates?type=REHAB 替代
 */
router.get('/user-templates', getUserRehabTemplates)

/**
 * @route   GET /api/rehab-plans/fitness-templates
 * @desc    获取所有活跃的健身锻炼模板（用户端）
 * @access  Private
 * @deprecated 使用 /templates?type=FITNESS 替代
 */
router.get('/fitness-templates', getUserFitnessTemplates)

/**
 * @route   GET /api/rehab-plans/available
 * @desc    获取可用的康复计划（基于手术类型匹配）
 * @access  Private
 */
router.get('/available', getAvailableRehabPlans)

/**
 * @route   POST /api/rehab-plans/generate
 * @desc    生成康复计划
 * @access  Private
 */
router.post('/generate', authMiddleware, generateRehabPlan)

/**
 * @route   GET /api/rehab-plans
 * @desc    获取用户的康复计划列表
 * @access  Private
 */
router.get('/', authMiddleware, getUserRehabPlans)

/**
 * @route   GET /api/rehab-plans/:id
 * @desc    获取单个康复计划详情
 * @access  Private
 */
router.get('/:id', authMiddleware, getUserRehabPlan)

/**
 * @route   PUT /api/rehab-plans/:id/status
 * @desc    更新康复计划状态
 * @access  Private
 */
router.put('/:id/status', authMiddleware, updateRehabPlanStatus)

export default router
