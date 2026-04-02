import { v2 as cloudinary } from 'cloudinary'

// 配置 Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

/**
 * 上传图片到 Cloudinary
 * @param fileBase64 - Base64 编码的图片数据
 * @param folder - 存储文件夹
 */
export async function uploadImage(
  fileBase64: string,
  folder: string = 'rehab'
): Promise<{
  url: string
  public_id: string
  secure_url: string
}> {
  const result = await cloudinary.uploader.upload(fileBase64, {
    folder: `rehab/${folder}`,
    resource_type: 'image',
  })

  return {
    url: result.secure_url,
    public_id: result.public_id,
    secure_url: result.secure_url,
  }
}

/**
 * 删除图片
 */
export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId)
}

export { cloudinary }
export default cloudinary
