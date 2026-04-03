import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
  getRehabTemplate,
  addExerciseToTemplate,
  removeExerciseFromTemplate,
  getExercises,
  addDescriptionToTemplate,
  updateTemplateDescription,
  deleteTemplateDescription,
  type RehabTemplate,
  type Exercise,
  type TemplateDescription,
} from '@/lib/admin.api'
import { DetailPageSkeleton, FormPageSkeleton } from '@/components/skeletons'

const API_BASE_URL = import.meta.env.DEV ? '' : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

export default function RehabTemplateDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [template, setTemplate] = useState<RehabTemplate | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showAddForm, setShowAddForm] = useState(false)
  const [showDescriptionForm, setShowDescriptionForm] = useState(false)
  const [adding, setAdding] = useState(false)
  const [removingExerciseId, setRemovingExerciseId] = useState<string | null>(null)
  const [editingDescriptionId, setEditingDescriptionId] = useState<string | null>(null)
  const [uploadingDescImage, setUploadingDescImage] = useState(false)
  const [uploadingDescVideo, setUploadingDescVideo] = useState(false)
  const descriptionFileInputRef = useRef<HTMLInputElement>(null)
  const descriptionVideoInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState({
    exerciseId: '',
    startWeek: 0,
    endWeek: 0,
    weeklyFrequency: '',
    requirementsZh: '',
    requirementsEn: '',
  })

  const [descriptionData, setDescriptionData] = useState({
    titleZh: '',
    titleEn: '',
    contentZh: '',
    contentEn: '',
    imageUrl: '',
    videoUrl: '',
  })

  const loadTemplate = async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const { template } = await getRehabTemplate(id)
      setTemplate(template)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.all([loadTemplate(), loadExercises()])
  }, [id])

  const loadExercises = async () => {
    try {
      const { exercises } = await getExercises()
      setExercises(exercises)
    } catch (err) {
      console.error('加载动作失败:', err)
    }
  }

  const handleAddExercise = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    // 验证：开始周数 <= 结束周数
    if (formData.startWeek > formData.endWeek) {
      alert('开始周数不能大于结束周数')
      return
    }

    setAdding(true)
    try {
      await addExerciseToTemplate(id, {
        exerciseId: formData.exerciseId,
        startWeek: formData.startWeek,
        endWeek: formData.endWeek,
        dailyFrequencyZh: formData.weeklyFrequency ? `每周${formData.weeklyFrequency}次` : undefined,
        dailyFrequencyEn: formData.weeklyFrequency ? `${formData.weeklyFrequency} times per week` : undefined,
        setsRepsZh: formData.requirementsZh || undefined,
        setsRepsEn: formData.requirementsEn || undefined,
        durationSeconds: undefined,
      })
      setShowAddForm(false)
      setFormData({ exerciseId: '', startWeek: 0, endWeek: 0, weeklyFrequency: '', requirementsZh: '', requirementsEn: '' })
      loadTemplate()
    } catch (err) {
      alert(err instanceof Error ? err.message : '添加失败')
    } finally {
      setAdding(false)
    }
  }

  const handleRemoveExercise = async (exerciseId: string) => {
    if (!id) return
    if (!confirm('确定要从模板中移除此动作吗？')) return

    setRemovingExerciseId(exerciseId)
    try {
      await removeExerciseFromTemplate(id, exerciseId)
      loadTemplate()
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败')
    } finally {
      setRemovingExerciseId(null)
    }
  }

  const handleAddDescription = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setAdding(true)
    try {
      await addDescriptionToTemplate(id, {
        titleZh: descriptionData.titleZh,
        titleEn: descriptionData.titleEn || descriptionData.titleZh,
        contentZh: descriptionData.contentZh || undefined,
        contentEn: descriptionData.contentEn || descriptionData.contentZh || undefined,
        imageUrl: descriptionData.imageUrl || undefined,
        videoUrl: descriptionData.videoUrl || undefined,
      })
      setShowDescriptionForm(false)
      setDescriptionData({ titleZh: '', titleEn: '', contentZh: '', contentEn: '', imageUrl: '', videoUrl: '' })
      loadTemplate()
    } catch (err) {
      alert(err instanceof Error ? err.message : '添加失败')
    } finally {
      setAdding(false)
    }
  }

  const handleEditDescription = (description: TemplateDescription) => {
    setEditingDescriptionId(description.id)
    setDescriptionData({
      titleZh: description.titleZh,
      titleEn: description.titleEn || description.titleZh,
      contentZh: description.contentZh || '',
      contentEn: description.contentEn || description.contentZh || '',
      imageUrl: description.imageUrl || '',
      videoUrl: description.videoUrl || '',
    })
    setShowDescriptionForm(true)
  }

  const handleUpdateDescription = async (e: React.FormEvent, descriptionId: string) => {
    e.preventDefault()
    setAdding(true)
    try {
      await updateTemplateDescription(descriptionId, {
        titleZh: descriptionData.titleZh,
        titleEn: descriptionData.titleEn,
        contentZh: descriptionData.contentZh,
        contentEn: descriptionData.contentEn,
        imageUrl: descriptionData.imageUrl,
        videoUrl: descriptionData.videoUrl,
      })
      setShowDescriptionForm(false)
      setEditingDescriptionId(null)
      setDescriptionData({ titleZh: '', titleEn: '', contentZh: '', contentEn: '', imageUrl: '', videoUrl: '' })
      loadTemplate()
    } catch (err) {
      alert(err instanceof Error ? err.message : '更新失败')
    } finally {
      setAdding(false)
    }
  }

  const handleDeleteDescription = async (descriptionId: string) => {
    if (!confirm('确定要删除此描述吗？')) return
    try {
      await deleteTemplateDescription(descriptionId)
      loadTemplate()
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败')
    }
  }

  const cancelDescriptionForm = () => {
    setShowDescriptionForm(false)
    setEditingDescriptionId(null)
    setDescriptionData({ titleZh: '', titleEn: '', contentZh: '', contentEn: '', imageUrl: '', videoUrl: '' })
  }

  const handleUploadDescriptionImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('请选择图片文件')
      return
    }

    setUploadingDescImage(true)
    try {
      const formData = new FormData()
      formData.append('image', file)

      const response = await fetch(`${API_BASE_URL}/api/admin/exercises/upload/image`, {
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
      setDescriptionData((prev) => ({ ...prev, imageUrl: data.imageUrl }))
    } catch (err) {
      alert(err instanceof Error ? err.message : '上传失败')
    } finally {
      setUploadingDescImage(false)
    }
  }

  const handleUploadDescriptionVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('video/')) {
      alert('请选择视频文件')
      return
    }

    setUploadingDescVideo(true)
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
      setDescriptionData((prev) => ({ ...prev, videoUrl: data.videoUrl }))
    } catch (err) {
      alert(err instanceof Error ? err.message : '上传失败')
    } finally {
      setUploadingDescVideo(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="h-8 w-48 bg-gray-200 animate-pulse rounded-md" />
          </div>
        </header>
        <main className="container mx-auto px-4 py-8 space-y-6">
          <DetailPageSkeleton />
          <FormPageSkeleton />
        </main>
      </div>
    )
  }

  if (error || !template) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>加载失败</CardTitle>
            <CardDescription>{error || '模板不存在'}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/admin/rehab-templates')}>
              返回模板列表
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 按周数分组显示动作
  const exercisesByWeek = new Map<string, typeof template.exercises>()
  template.exercises?.forEach((exercise) => {
    const weekKey = `第${exercise.startWeek}-${exercise.endWeek}周`
    const existing = exercisesByWeek.get(weekKey) || []
    existing.push(exercise)
    exercisesByWeek.set(weekKey, existing)
  })

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg
                className="h-8 w-8"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
              </svg>
              <h1 className="text-2xl font-bold">康复助手 - 管理后台</h1>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/admin/rehab-templates" className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1">
                ← 返回康复计划模板
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Back Button & Title */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => navigate('/admin/rehab-templates')}>
              返回列表
            </Button>
            <h2 className="text-xl font-semibold">{template.nameZh}</h2>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowDescriptionForm(!showDescriptionForm)}>
              {showDescriptionForm ? '取消' : '添加描述'}
            </Button>
            <Button onClick={() => setShowAddForm(!showAddForm)}>
              {showAddForm ? '取消' : '添加动作'}
            </Button>
          </div>
        </div>

        {/* Template Info */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{template.nameZh}</CardTitle>
            <CardDescription>
              {template.rehabType === 'REHAB' ? '康复训练' : '锻炼'}
              {template.descriptionZh && (
                <p className="mt-2">{template.descriptionZh}</p>
              )}
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Add Exercise Form */}
        {showAddForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>添加动作到模板</CardTitle>
              <CardDescription>选择动作和所属阶段</CardDescription>
            </CardHeader>
            <form onSubmit={handleAddExercise}>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">选择动作 *</label>
                    <select
                      value={formData.exerciseId}
                      onChange={(e) => setFormData({ ...formData, exerciseId: e.target.value })}
                      required
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="">请选择动作</option>
                      {exercises.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.nameZh}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">开始周数 *</label>
                    <Input
                      type="number"
                      min={0}
                      max={24}
                      value={formData.startWeek}
                      onChange={(e) => setFormData({ ...formData, startWeek: parseInt(e.target.value) || 0 })}
                      placeholder="0-24"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">结束周数 *</label>
                    <Input
                      type="number"
                      min={0}
                      max={24}
                      value={formData.endWeek}
                      onChange={(e) => setFormData({ ...formData, endWeek: parseInt(e.target.value) || 0 })}
                      placeholder="0-24"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">每周频率</label>
                    <select
                      value={formData.weeklyFrequency}
                      onChange={(e) => setFormData({ ...formData, weeklyFrequency: e.target.value })}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="">请选择</option>
                      <option value="1">1 次</option>
                      <option value="2">2 次</option>
                      <option value="3">3 次</option>
                      <option value="4">4 次</option>
                      <option value="5">5 次</option>
                      <option value="6">6 次</option>
                      <option value="7">7 次</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">要求（中文）</label>
                  <Input
                    value={formData.requirementsZh}
                    onChange={(e) => setFormData({ ...formData, requirementsZh: e.target.value })}
                    placeholder="如：3 组 x10 次，每次 30 秒"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Requirements (English)</label>
                  <Input
                    value={formData.requirementsEn}
                    onChange={(e) => setFormData({ ...formData, requirementsEn: e.target.value })}
                    placeholder="e.g.: 3 sets x 10 reps, 30 seconds each"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={adding}>
                    {adding ? '添加中...' : '添加'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAddForm(false)}
                  >
                    取消
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        )}

        {/* Add Description Form */}
        {showDescriptionForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingDescriptionId ? '编辑描述' : '添加描述'}</CardTitle>
              <CardDescription>添加中英文标题、内容、图片和视频</CardDescription>
            </CardHeader>
            <form onSubmit={editingDescriptionId ? (e) => handleUpdateDescription(e, editingDescriptionId) : handleAddDescription}>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">中文标题 *</label>
                    <Input
                      value={descriptionData.titleZh}
                      onChange={(e) => setDescriptionData({ ...descriptionData, titleZh: e.target.value })}
                      placeholder="描述标题（中文）"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">English Title *</label>
                    <Input
                      value={descriptionData.titleEn}
                      onChange={(e) => setDescriptionData({ ...descriptionData, titleEn: e.target.value })}
                      placeholder="Description title (English)"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">中文内容</label>
                    <textarea
                      value={descriptionData.contentZh}
                      onChange={(e) => setDescriptionData({ ...descriptionData, contentZh: e.target.value })}
                      placeholder="描述内容（中文）..."
                      rows={4}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">English Content</label>
                    <textarea
                      value={descriptionData.contentEn}
                      onChange={(e) => setDescriptionData({ ...descriptionData, contentEn: e.target.value })}
                      placeholder="Description content (English)..."
                      rows={4}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">图片 URL</label>
                    <div className="flex gap-2">
                      <Input
                        value={descriptionData.imageUrl}
                        onChange={(e) => setDescriptionData({ ...descriptionData, imageUrl: e.target.value })}
                        placeholder="https://example.com/image.jpg 或本地上传"
                        className="flex-1"
                      />
                      <input
                        ref={descriptionFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadDescriptionImage}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => descriptionFileInputRef.current?.click()}
                        disabled={uploadingDescImage}
                      >
                        {uploadingDescImage ? '上传中...' : '上传图片'}
                      </Button>
                    </div>
                    {descriptionData.imageUrl && (
                      <div className="mt-2">
                        <img
                          src={descriptionData.imageUrl}
                          alt="预览"
                          className="h-32 w-auto rounded-md border object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.style.display = 'none'
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setDescriptionData({ ...descriptionData, imageUrl: '' })}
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
                        value={descriptionData.videoUrl}
                        onChange={(e) => setDescriptionData({ ...descriptionData, videoUrl: e.target.value })}
                        placeholder="https://example.com/video.mp4 或本地上传"
                        className="flex-1"
                      />
                      <input
                        ref={descriptionVideoInputRef}
                        type="file"
                        accept="video/*"
                        onChange={handleUploadDescriptionVideo}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => descriptionVideoInputRef.current?.click()}
                        disabled={uploadingDescVideo}
                      >
                        {uploadingDescVideo ? '上传中...' : '上传视频'}
                      </Button>
                    </div>
                    {descriptionData.videoUrl && (
                      <div className="mt-2">
                        <div className="text-sm text-gray-600 mb-2">
                          📹 {descriptionData.videoUrl}
                        </div>
                        <button
                          type="button"
                          onClick={() => setDescriptionData({ ...descriptionData, videoUrl: '' })}
                          className="text-sm text-red-600 hover:underline"
                        >
                          移除视频
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={adding}>
                    {adding ? '保存中...' : '保存'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={cancelDescriptionForm}
                  >
                    取消
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        )}

        {/* Description List */}
        {template.descriptions && template.descriptions.length > 0 ? (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>模板描述</CardTitle>
              <CardDescription>动作说明和注意事项（中英文）</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {template.descriptions.map((desc) => (
                  <div
                    key={desc.id}
                    className="border rounded-md p-4"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="font-medium text-lg">{desc.titleZh}</h4>
                        {desc.titleEn && desc.titleEn !== desc.titleZh && (
                          <p className="text-sm text-gray-500">{desc.titleEn}</p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditDescription(desc)}
                        >
                          编辑
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteDescription(desc.id)}
                        >
                          删除
                        </Button>
                      </div>
                    </div>
                    {(desc.contentZh || desc.contentEn) && (
                      <div className="mb-3 space-y-2">
                        {desc.contentZh && (
                          <p className="text-gray-600 whitespace-pre-line">{desc.contentZh}</p>
                        )}
                        {desc.contentEn && desc.contentEn !== desc.contentZh && (
                          <p className="text-gray-500 whitespace-pre-line">{desc.contentEn}</p>
                        )}
                      </div>
                    )}
                    <div className="space-y-2">
                      {desc.imageUrl && (
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm text-gray-500">图片：</span>
                            <a href={desc.imageUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">查看大图</a>
                          </div>
                          <img
                            src={desc.imageUrl}
                            alt={desc.titleZh}
                            className="max-w-full h-auto max-h-64 rounded-lg border object-contain bg-gray-50"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement
                              target.style.display = 'none'
                            }}
                          />
                        </div>
                      )}
                      {desc.videoUrl && (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-500">视频：</span>
                          <a href={desc.videoUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                            📹 观看视频
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="mb-6">
            <CardContent className="py-6 text-center text-gray-500">
              暂无描述，点击上方"添加描述"按钮开始添加
            </CardContent>
          </Card>
        )}

        {/* Exercises by Week */}
        {template.exercises && template.exercises.length > 0 ? (
          <div className="space-y-6">
            {Array.from(exercisesByWeek.entries()).map(([weekKey, weekExercises]) => (
              <Card key={weekKey}>
                <CardHeader>
                  <CardTitle>{weekKey}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {weekExercises?.map((te) => (
                      <div
                        key={te.id}
                        className="flex items-center justify-between p-4 border rounded-md"
                      >
                        <div className="flex-1">
                          <p className="font-medium">{te.exercise.nameZh}</p>
                          <p className="text-sm text-gray-500">
                            {te.dailyFrequencyZh && `${te.dailyFrequencyZh}`}
                            {te.setsRepsZh && `${te.dailyFrequencyZh ? ' · ' : ''}${te.setsRepsZh}`}
                            {te.dailyFrequencyEn && te.setsRepsEn && (
                              <>
                                <br />
                                {te.dailyFrequencyEn} · {te.setsRepsEn}
                              </>
                            )}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveExercise(te.exerciseId)}
                          disabled={removingExerciseId === te.exerciseId}
                        >
                          {removingExerciseId === te.exerciseId ? '删除中...' : '移除'}
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center text-gray-500">
              暂无动作，点击上方"添加动作"按钮开始添加
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
