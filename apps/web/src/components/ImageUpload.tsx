import { ENGLISH_ONLY } from '@/lib/language-policy'
import { displayError } from '@/lib/errors'
import React, { useState, useRef } from 'react'
import { uploadImage } from '@/lib/exercises.api'

interface ImageUploadProps {
  value?: string
  onChange: (url: string) => void
  label?: string
  accept?: string
  maxSize?: number
}

export function ImageUpload({
  value,
  onChange,
  label = ENGLISH_ONLY ? 'Upload image' : '上传图片',
  accept = 'image/gif,image/png,image/jpeg',
  maxSize = 10,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleUpload = async (file: File) => {
    // 验证文件大小
    const maxSizeBytes = maxSize * 1024 * 1024
    if (file.size > maxSizeBytes) {
      setError(ENGLISH_ONLY ? `File size must not exceed ${maxSize} MB` : `文件大小不能超过 ${maxSize}MB`)
      return
    }

    // 验证文件类型
    if (!file.type.startsWith('image/')) {
      setError(ENGLISH_ONLY ? 'Only image files are supported' : '只能上传图片文件')
      return
    }

    setUploading(true)
    setError(null)

    try {
      const result = await uploadImage(file)
      onChange(result.url)
    } catch (err) {
      setError(displayError(err instanceof Error ? err.message : '上传失败'))
    } finally {
      setUploading(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleUpload(file)
    }
    // 重置 input 值，允许重复选择同一文件
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleRemove = () => {
    onChange('')
    setError(null)
  }

  return (
    <div className="w-full">
      <label className="block text-sm font-medium mb-2 text-gray-700">
        {label}
      </label>

      <div className="space-y-3">
        {/* 上传按钮 */}
        {!value && (
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              onChange={handleFileChange}
              disabled={uploading}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full py-3 px-4 border-2 border-dashed border-gray-300 rounded-lg
                       hover:border-blue-500 hover:bg-blue-50
                       disabled:opacity-50 disabled:cursor-not-allowed
                       transition-colors duration-200"
            >
              {uploading ? (
                <div className="flex items-center justify-center gap-2 text-gray-500">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  {ENGLISH_ONLY ? 'Uploading...' : '上传中...'}
                </div>
              ) : (
                <div className="text-center text-gray-500">
                  <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                    <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <p className="mt-2 text-sm">{ENGLISH_ONLY ? 'Click to select an image' : '点击选择文件或拖拽上传'}</p>
                  <p className="text-xs text-gray-400">{ENGLISH_ONLY ? `GIF/PNG/JPG, up to ${maxSize} MB` : `支持 GIF/PNG/JPG，最大 ${maxSize}MB`}</p>
                </div>
              )}
            </button>
          </div>
        )}

        {/* 预览 */}
        {value && (
          <div className="relative inline-block">
            <img
              src={value}
              alt={ENGLISH_ONLY ? 'Preview' : '预览'}
              crossOrigin="anonymous"
              className="max-w-xs max-h-48 object-contain rounded-lg border border-gray-200 bg-gray-50"
            />
            <button
              type="button"
              onClick={handleRemove}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1
                       hover:bg-red-600 transition-colors shadow-md"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <div className="mt-2">
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-blue-600 hover:underline"
              >
                {ENGLISH_ONLY ? 'Open in a new window' : '在新窗口打开'}
              </a>
            </div>
          </div>
        )}

        {/* 错误信息 */}
        {error && (
          <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md border border-red-200">
            {error}
          </div>
        )}
      </div>
    </div>
  )
}

export default ImageUpload
