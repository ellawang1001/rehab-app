import { Router, Request, Response, NextFunction, RequestHandler } from 'express'
import path from 'path'
import multer from 'multer'
import { uploadImage } from '../lib/cloudinary.js'
import { authMiddleware, adminMiddleware } from '../middleware/auth.middleware.js'

const router = Router()

// 允许的图片 MIME 和扩展名白名单（显式白名单，拒绝 SVG 等可含脚本的格式）
const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ALLOWED_IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif']

// 文件大小上限，从环境变量读取，默认 10MB
const MAX_UPLOAD_SIZE = parseInt(process.env.MAX_UPLOAD_SIZE || '10485760', 10)

// 配置 multer（内存存储）
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_SIZE,
  },
  fileFilter: (_req, file, cb) => {
    const mimeOk = ALLOWED_IMAGE_MIMES.includes(file.mimetype)
    const extOk = ALLOWED_IMAGE_EXTS.includes(path.extname(file.originalname).toLowerCase())
    if (mimeOk && extOk) {
      cb(null, true)
    } else {
      cb(new Error('只允许上传图片文件（jpg/png/webp/gif）'))
    }
  },
})

// 包装 multer 调用，把 MulterError 转成合适的 HTTP 响应
const handleMulterError = (handler: RequestHandler) => {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, (err: any) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({ error: '文件大小超过限制' })
          return
        }
        res.status(400).json({ error: `上传错误: ${err.message}` })
        return
      } else if (err) {
        res.status(400).json({ error: err.message })
        return
      }
      next()
    })
  }
}

// 所有上传接口都需要管理员权限
router.use(authMiddleware)
router.use(adminMiddleware)

/**
 * 上传图片
 * POST /api/upload/image
 */
router.post('/image', handleMulterError(upload.single('file')), async (req: Request, res: Response): Promise<void> => {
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
router.post('/images', handleMulterError(upload.array('files', 10)), async (req: Request, res: Response): Promise<void> => {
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
