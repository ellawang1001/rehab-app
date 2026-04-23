import { Router } from 'express'
import {
  getDashboardOverview,
  getTodayCheckinsAll,
  getTodayCheckins,
  getTodayCompletedCheckins,
} from '../controllers/checkin-today.controller.js'
import {
  getUserCheckins,
  getPlanCheckins,
  createCheckin,
  updateCheckin,
  deleteCheckin,
} from '../controllers/checkin-history.controller.js'
import { getCheckinStats } from '../controllers/checkin-stats.controller.js'
import { authMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 所有端点都需要认证
router.use(authMiddleware)

/**
 * @route   GET /api/user/dashboard/overview
 * @desc    获取 Dashboard 概览数据（今日打卡 + 康复效果统计）
 * @access  Private
 */
router.get('/dashboard/overview', getDashboardOverview)

/**
 * @route   GET /api/user/checkins/plan/:planId
 * @desc    获取某个计划的打卡状态
 * @access  Private
 */
router.get('/plan/:planId', getPlanCheckins)

/**
 * @route   GET /api/user/checkins/today/all
 * @desc    获取今日打卡任务（包含待打卡和已完成）
 * @access  Private
 */
router.get('/today/all', getTodayCheckinsAll)

/**
 * @route   GET /api/user/checkins/today
 * @desc    获取今日打卡任务
 * @access  Private
 */
router.get('/today', getTodayCheckins)

/**
 * @route   GET /api/user/checkins/today/completed
 * @desc    获取今日已完成打卡的计划
 * @access  Private
 */
router.get('/today/completed', getTodayCompletedCheckins)

/**
 * @route   GET /api/user/checkins/stats
 * @desc    获取打卡统计
 * @access  Private
 */
router.get('/stats', getCheckinStats)

/**
 * @route   GET /api/user/checkins
 * @desc    获取打卡列表
 * @access  Private
 */
router.get('/', getUserCheckins)

/**
 * @route   POST /api/user/checkins
 * @desc    创建打卡记录
 * @access  Private
 */
router.post('/', createCheckin)

/**
 * @route   PUT /api/user/checkins/:id
 * @desc    更新打卡记录
 * @access  Private
 */
router.put('/:id', updateCheckin)

/**
 * @route   DELETE /api/user/checkins/:id
 * @desc    删除打卡记录
 * @access  Private
 */
router.delete('/:id', deleteCheckin)

export default router
