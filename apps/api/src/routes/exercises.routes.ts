import { Router, Request } from 'express'
import {
  getExercises,
  getExercise,
  createExercise,
  updateExercise,
  deleteExercise,
  batchDeleteExercises,
} from '../controllers/exercise.controller.js'
import { authMiddleware, adminMiddleware } from '../middleware/auth.middleware.js'
import { uploadImage } from '../lib/cloudinary.js'
import multer from 'multer'

// 内存存储用于 Cloudinary 上传
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true)
    } else {
      cb(new Error('只允许上传图片或视频文件'))
    }
  },
})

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

// 图片上传到 Cloudinary
router.post('/upload/image', upload.single('image'), async (req: Request, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传图片文件' })
    }

    // 将 buffer 转换为 base64 data URI
    const base64Image = req.file.buffer.toString('base64')
    const dataUri = `data:${req.file.mimetype};base64,${base64Image}`

    // 上传到 Cloudinary
    const result = await uploadImage(dataUri, 'exercises')

    return res.json({ imageUrl: result.secure_url, message: '上传成功' })
  } catch (error) {
    console.error('图片上传失败:', error)
    return res.status(500).json({
      error: error instanceof Error ? error.message : '上传失败',
    })
  }
})

// 视频上传到 Cloudinary
router.post('/upload/video', upload.single('video'), async (req: Request, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传视频文件' })
    }

    // 将 buffer 转换为 base64 data URI
    const base64Image = req.file.buffer.toString('base64')
    const dataUri = `data:${req.file.mimetype};base64,${base64Image}`

    // 上传到 Cloudinary
    const result = await uploadImage(dataUri, 'videos')

    return res.json({ videoUrl: result.secure_url, message: '上传成功' })
  } catch (error) {
    console.error('视频上传失败:', error)
    return res.status(500).json({
      error: error instanceof Error ? error.message : '上传失败',
    })
  }
})

export default router
