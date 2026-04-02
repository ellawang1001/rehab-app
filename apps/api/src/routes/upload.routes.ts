import { Router, Request, Response } from 'express'
import multer from 'multer'
import { uploadImage } from '../lib/cloudinary.js'
import { authMiddleware, adminMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 配置 multer（内存存储）
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('只能上传图片文件 (GIF/PNG/JPG)'))
    }
  },
})

// 所有上传接口都需要管理员权限
router.use(authMiddleware)
router.use(adminMiddleware)

/**
 * 上传图片
 * POST /api/upload/image
 */
router.post('/image', upload.single('file'), async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: '请选择要上传的图片' })
      return
    }

    // 将 buffer 转换为 base64 data URI
    const base64Image = req.file.buffer.toString('base64')
    const dataUri = `data:${req.file.mimetype};base64,${base64Image}`

    // 上传到 Cloudinary
    const result = await uploadImage(dataUri, 'exercises')

    res.json({
      url: result.url,
      public_id: result.public_id,
      secure_url: result.secure_url,
      message: '上传成功',
    })
  } catch (error) {
    console.error('上传失败:', error)
    res.status(500).json({
      error: '上传失败',
      message: error instanceof Error ? error.message : '未知错误'
    })
  }
})

/**
 * 批量上传图片
 * POST /api/upload/images
 */
router.post('/images', upload.array('files', 10), async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      res.status(400).json({ error: '请选择要上传的图片' })
      return
    }

    const uploadPromises = req.files.map(async (file) => {
      const base64Image = file.buffer.toString('base64')
      const dataUri = `data:${file.mimetype};base64,${base64Image}`
      return await uploadImage(dataUri, 'exercises')
    })

    const results = await Promise.all(uploadPromises)

    res.json({
      files: results.map(r => ({
        url: r.url,
        public_id: r.public_id,
        secure_url: r.secure_url,
      })),
      message: `成功上传 ${results.length} 张图片`,
    })
  } catch (error) {
    console.error('批量上传失败:', error)
    res.status(500).json({
      error: '批量上传失败',
      message: error instanceof Error ? error.message : '未知错误'
    })
  }
})

export default router
