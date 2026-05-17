import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { getExercise, createExercise, updateExercise, type ExerciseFormData } from '../../lib/exercises.api'
import { getAiCoachExercises, type AiCoachExerciseInfo } from '../../lib/ai-coach.api'
import { API_BASE_URL, getApiOptions } from '@/lib/api-config'

export default function ExerciseFormPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aiCoachConfigs, setAiCoachConfigs] = useState<Record<string, AiCoachExerciseInfo[]>>({})
  const [loadingAiConfigs, setLoadingAiConfigs] = useState(false)

  const [formData, setFormData] = useState<ExerciseFormData>({
    nameZh: '',
    nameEn: '',
    type: 'REHAB',
    descriptionZh: '',
    descriptionEn: '',
    mediaUrl: '',
    videoUrl: '',
    isActive: true,
    aiCoachConfigId: null,
  })

  // 加载 AI 动作标准列表
  useEffect(() => {
    loadAiCoachConfigs()
  }, [])

  // 编辑模式下加载数据
  useEffect(() => {
    if (isEdit) {
      loadExercise()
    }
  }, [id])

  const loadAiCoachConfigs = async () => {
    setLoadingAiConfigs(true)
    try {
      const { exercises } = await getAiCoachExercises()
      setAiCoachConfigs(exercises)
    } catch {
      // 静默失败，不影响表单使用
    } finally {
      setLoadingAiConfigs(false)
    }
  }

  const loadExercise = async () => {
    if (!id) return
    setLoading(true)
    try {
      const { exercise } = await getExercise(id)
      setFormData({
        ...exercise,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)

    try {
      if (isEdit && id) {
        await updateExercise(id, formData)
      } else {
        await createExercise(formData)
      }
      navigate('/admin/exercises')
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => {
      if (name === 'isActive') {
        return { ...prev, [name]: value === 'true' }
      }
      if (name === 'aiCoachConfigId') {
        return { ...prev, [name]: value || null }
      }
      return { ...prev, [name]: value }
    })
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }

    setUploadingImage(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`${API_BASE_URL}/api/upload/image`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: formData,
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || '上传失败')
      }

      const data = await response.json()
      setFormData((prev) => ({ ...prev, mediaUrl: data.url }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败')
    } finally {
      setUploadingImage(false)
    }
  }

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('video/')) {
      setError('请选择视频文件')
      return
    }

    setUploadingVideo(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('video', file)

      const response = await fetch(`${API_BASE_URL}/api/admin/exercises/upload/video`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: formData,
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.error || '上传失败')
      }

      const data = await response.json()
      setFormData((prev) => ({ ...prev, videoUrl: data.videoUrl }))
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败')
    } finally {
      setUploadingVideo(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg">加载中...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto max-w-4xl px-4">
        <div className="mb-6">
          <button
            onClick={() => navigate('/admin/exercises')}
            className="text-blue-600 hover:underline"
          >
            ← 返回列表
          </button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{isEdit ? '编辑动作' : '新建动作'}</CardTitle>
            <CardDescription>
              {isEdit ? '修改动作信息' : '添加新的训练动作到动作库'}
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-6">
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-800">
                  {error}
                </div>
              )}

              {/* 基本信息 */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">基本信息</h3>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">中文名称 *</label>
                    <Input
                      name="nameZh"
                      value={formData.nameZh}
                      onChange={handleChange}
                      required
                      placeholder="如：杠铃卧推"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">英文名称 *</label>
                    <Input
                      name="nameEn"
                      value={formData.nameEn}
                      onChange={handleChange}
                      required
                      placeholder="如：Barbell Bench Press"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">类型 *</label>
                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    required
                  >
                    <option value="REHAB">恢复训练</option>
                    <option value="FITNESS">锻炼</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">状态</label>
                  <select
                    name="isActive"
                    value={formData.isActive ? 'true' : 'false'}
                    onChange={handleChange}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="true">启用</option>
                    <option value="false">禁用</option>
                  </select>
                </div>
              </div>

              {/* 描述 */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">描述</h3>

                <div>
                  <label className="block text-sm font-medium mb-1">中文描述 *</label>
                  <textarea
                    name="descriptionZh"
                    value={formData.descriptionZh}
                    onChange={handleChange}
                    required
                    rows={3}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="动作的简要描述"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">英文描述 *</label>
                  <textarea
                    name="descriptionEn"
                    value={formData.descriptionEn}
                    onChange={handleChange}
                    required
                    rows={3}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Brief description in English"
                  />
                </div>
              </div>

              {/* 媒体资源 */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">媒体资源</h3>

                <div>
                  <label className="block text-sm font-medium mb-1">图片 URL</label>
                  <div className="flex gap-2">
                    <Input
                      name="mediaUrl"
                      value={formData.mediaUrl}
                      onChange={handleChange}
                      placeholder="https://example.com/image.jpg 或本地上传"
                      className="flex-1"
                    />
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => imageInputRef.current?.click()}
                      disabled={uploadingImage}
                    >
                      {uploadingImage ? '上传中...' : '上传图片'}
                    </Button>
                  </div>
                  {formData.mediaUrl && (
                    <div className="mt-2">
                      <div className="relative inline-block">
                        <img
                          src={formData.mediaUrl}
                          alt="预览"
                          className="h-32 w-auto rounded-md border object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.style.display = 'none'
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, mediaUrl: '' })}
                        className="ml-2 text-sm text-red-600 hover:underline"
                      >
                        移除图片
                      </button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">视频 URL</label>
                  <div className="flex gap-2">
                    <Input
                      name="videoUrl"
                      value={formData.videoUrl}
                      onChange={handleChange}
                      placeholder="https://example.com/video.mp4 或本地上传"
                      className="flex-1"
                    />
                    <input
                      ref={videoInputRef}
                      type="file"
                      accept="video/*"
                      onChange={handleVideoUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => videoInputRef.current?.click()}
                      disabled={uploadingVideo}
                    >
                      {uploadingVideo ? '上传中...' : '上传视频'}
                    </Button>
                  </div>
                  {formData.videoUrl && (
                    <div className="mt-2">
                      <div className="text-sm text-gray-600 mb-2">
                        📹 {formData.videoUrl}
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, videoUrl: '' })}
                        className="text-sm text-red-600 hover:underline"
                      >
                        移除视频
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* AI 动作标准 */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">AI 动作标准</h3>

                <div>
                  <label className="block text-sm font-medium mb-1">关联 AI 动作标准</label>
                  <select
                    name="aiCoachConfigId"
                    value={formData.aiCoachConfigId || ''}
                    onChange={handleChange}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                    disabled={loadingAiConfigs}
                  >
                    <option value="">-- 不关联 --</option>
                    {Object.entries(aiCoachConfigs).map(([bodyPart, configs]) => (
                      <optgroup key={bodyPart} label={bodyPart}>
                        {configs.map((config) => (
                          <option key={config.id} value={config.id}>
                            {config.exerciseNameZh} ({config.exerciseNameEn})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {loadingAiConfigs && (
                    <p className="mt-1 text-xs text-gray-400">加载中...</p>
                  )}
                </div>
              </div>

              {/* 提交按钮 */}
              <div className="flex gap-4 pt-4 border-t">
                <Button type="submit" disabled={saving}>
                  {saving ? '保存中...' : '保存'}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate('/admin/exercises')}>
                  取消
                </Button>
              </div>
            </CardContent>
          </form>
        </Card>
      </div>
    </div>
  )
}
