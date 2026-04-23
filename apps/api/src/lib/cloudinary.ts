/**
 * @deprecated 请使用 `import { storage, uploadImage, deleteImage } from './storage/index.js'`
 *
 * 此文件保留为兼容 shim，转发到新的存储抽象层（storage/index.ts）。
 * 新的实现支持通过 STORAGE_PROVIDER 环境变量切换 Cloudinary / 阿里云 OSS。
 *
 * 未来版本会删除此文件，所有 import 都应该迁移到 `./storage`。
 */

export { uploadImage, deleteImage, storage } from './storage/index.js'
export { cloudinary } from './storage/cloudinary-provider.js'
import { cloudinary as cloudinaryDefault } from './storage/cloudinary-provider.js'
export default cloudinaryDefault
