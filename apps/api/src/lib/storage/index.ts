import type { StorageProvider } from './types.js'
import { cloudinaryProvider } from './cloudinary-provider.js'

/**
 * 对象存储工厂 / 单例。
 *
 * 通过环境变量 STORAGE_PROVIDER 选择后端：
 * - `aliyun-oss`  → 国内部署（阿里云 OSS）
 * - `cloudinary` / undefined → 海外部署（Cloudinary），默认值
 *
 * 使用方式：
 *   import { storage } from '@/lib/storage'
 *   await storage.uploadImage(dataUri, 'exercises')
 *
 * 注意：阿里云 OSS provider 是 lazy-loaded，
 * 海外部署未装 ali-oss 包也不会报错。
 */

const providerName = (process.env.STORAGE_PROVIDER || 'cloudinary').toLowerCase()

/**
 * 导出的 storage 实例（单例）。
 *
 * 海外部署（STORAGE_PROVIDER 未设置或 =cloudinary）时同步返回。
 * 国内部署（STORAGE_PROVIDER=aliyun-oss）时延迟加载。
 */
export const storage: StorageProvider = (() => {
  if (providerName === 'aliyun-oss') {
    // 用 Proxy 延迟加载阿里云 OSS provider
    // 首次调用方法时才真正 import `ali-oss`，避免构建时依赖冲突
    return new Proxy({} as StorageProvider, {
      get(_target, prop: keyof StorageProvider) {
        return async (...args: any[]) => {
          const { aliyunOssProvider } = await import('./aliyun-oss-provider.js')
          return (aliyunOssProvider[prop] as any)(...args)
        }
      },
    })
  }
  // 默认：Cloudinary（海外）
  return cloudinaryProvider
})()

// 导出类型给消费方用
export type { StorageProvider, UploadResult } from './types.js'

// 兼容老代码的单独函数导出
export const uploadImage = (fileBase64: string, folder: string) =>
  storage.uploadImage(fileBase64, folder)

export const deleteImage = (publicId: string) => storage.deleteImage(publicId)
