/**
 * 通用对象存储接口
 *
 * 支持多种后端实现（Cloudinary / 阿里云 OSS / 本地文件系统），
 * 通过环境变量 STORAGE_PROVIDER 选择。
 *
 * 设计目标：
 * - 海外部署：继续用 Cloudinary（历史兼容）
 * - 国内部署：用阿里云 OSS（符合合规 + 国内速度快）
 * - 开发环境：本地文件系统（不依赖云服务）
 */

export interface UploadResult {
  /** 可公开访问的 URL（http 或 https） */
  url: string
  /** 强制 HTTPS 的可公开访问 URL */
  secure_url: string
  /** 对象在存储后端的唯一标识，删除时用 */
  public_id: string
}

export interface StorageProvider {
  /**
   * 上传图片。
   * @param fileBase64 形如 "data:image/png;base64,xxx..." 的 data URI
   * @param folder 目录名（如 'exercises' / 'videos' / 'rehab'）
   */
  uploadImage(fileBase64: string, folder: string): Promise<UploadResult>

  /**
   * 按 public_id 删除对象
   */
  deleteImage(publicId: string): Promise<void>
}
