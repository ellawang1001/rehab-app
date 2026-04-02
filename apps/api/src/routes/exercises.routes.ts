import { Router } from 'express'
import {
  getExercises,
  getExercise,
  createExercise,
  updateExercise,
  deleteExercise,
  batchDeleteExercises,
} from '../controllers/exercise.controller.js'
import { authMiddleware, adminMiddleware } from '../middleware/auth.middleware.js'
import { upload } from '../middleware/upload.middleware.js'

const router = Router()

// 所有管理端点都需要认证
router.use(authMiddleware)
router.use(adminMiddleware)

router.get('/', getExercises)
router.get('/:id', getExercise)
router.post('/', createExercise)
router.put('/:id', updateExercise)
router.delete('/:id', deleteExercise)
router.delete('/', batchDeleteExercises)

// 图片上传
router.post('/upload/image', upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '请上传图片文件' })
  }
  const imageUrl = `/uploads/${req.file.filename}`
  return res.json({ imageUrl, message: '上传成功' })
})

// 视频上传
router.post('/upload/video', upload.single('video'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: '请上传视频文件' })
  }
  const videoUrl = `/uploads/videos/${req.file.filename}`
  return res.json({ videoUrl, message: '上传成功' })
})

export default router
