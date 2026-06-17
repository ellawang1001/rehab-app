import { Router } from 'express'
import { listExercisesByBodyPart, getExerciseByIdPublic } from '../controllers/exercise.controller.js'

// 只读动作接口（游客可浏览，无需登录）
const router = Router()
router.get('/', listExercisesByBodyPart)
router.get('/:id', getExerciseByIdPublic)

export default router
