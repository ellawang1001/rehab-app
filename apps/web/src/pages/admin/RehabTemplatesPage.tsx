import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { PlanListSkeleton } from '@/components/skeletons'
import { ImageUpload } from '@/components/ImageUpload'
import {
  getRehabTemplates,
  deleteRehabTemplate,
  createRehabTemplate,
  updateRehabTemplateStatus,
  type RehabTemplate,
} from '@/lib/admin.api'

export default function RehabTemplatesPage() {
  const { t } = useTranslation()
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [templates, setTemplates] = useState<RehabTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    nameZh: '',
    nameEn: '',
    rehabType: 'REHAB',
    descriptionZh: '',
    recoveryLevel: 0,
    bodyPart: '',
    standardImageZh: '',
    standardImageEn: '',
  })

  const loadTemplates = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const { templates } = await getRehabTemplates()
      setTemplates(templates)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!authLoading) {
      loadTemplates()
    }
  }, [authLoading, loadTemplates])

  // 认证加载中显示全局 loading
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-lg text-muted-foreground">加载认证信息...</div>
      </div>
    )
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      await createRehabTemplate({
        nameZh: formData.nameZh,
        nameEn: formData.nameEn || formData.nameZh,
        rehabType: formData.rehabType,
        descriptionZh: formData.descriptionZh || undefined,
        recoveryLevel: formData.recoveryLevel,
        bodyPart: formData.bodyPart || undefined,
        standardImageZh: formData.standardImageZh || undefined,
        standardImageEn: formData.standardImageEn || undefined,
      })
      setShowCreateForm(false)
      setFormData({ nameZh: '', nameEn: '', rehabType: 'REHAB', descriptionZh: '', recoveryLevel: 0.0, bodyPart: '', standardImageZh: '', standardImageEn: '' })
      loadTemplates()
    } catch (err) {
      alert(err instanceof Error ? err.message : '创建失败')
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确定要删除模板"${name}"吗？`)) return

    setDeletingId(id)
    try {
      await deleteRehabTemplate(id)
      setTemplates(templates.filter((t) => t.id !== id))
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败')
    } finally {
      setDeletingId(null)
    }
  }

  const handleToggleActive = async (id: string, currentStatus: boolean, name: string) => {
    if (!confirm(`确定要${currentStatus ? '停用' : '激活'}模板"${name}"吗？`)) return

    setTogglingId(id)
    try {
      await updateRehabTemplateStatus(id, !currentStatus)
      setTemplates(templates.map((t) => t.id === id ? { ...t, isActive: !currentStatus } : t))
    } catch (err) {
      alert(err instanceof Error ? err.message : '操作失败')
    } finally {
      setTogglingId(null)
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
        <main className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <div className="h-8 w-32 bg-gray-200 animate-pulse rounded-md" />
            <div className="h-10 w-24 bg-gray-200 animate-pulse rounded-md" />
          </div>
          <PlanListSkeleton count={6} />
        </main>
      </div>
    )
  }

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
              <div>
                <h1 className="text-2xl font-bold">训练记录 - 管理后台</h1>
              </div>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/admin/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
                返回主页
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">训练计划模板</h2>
          <Button onClick={() => setShowCreateForm(!showCreateForm)}>
            {showCreateForm ? '取消' : '+ 新建模板'}
          </Button>
        </div>

        {/* Create Form */}
        {showCreateForm && (
          <form onSubmit={handleCreate}>
            <Card className="mb-6">
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">中文名称 *</label>
                    <Input
                      value={formData.nameZh}
                      onChange={(e) => setFormData({ ...formData, nameZh: e.target.value })}
                      required
                      placeholder="如：肩部 12 周训练计划"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">英文名称</label>
                    <Input
                      value={formData.nameEn}
                      onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                      placeholder="e.g., Shoulder Recovery 12 weeks"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">训练类型 *</label>
                    <select
                      value={formData.rehabType}
                      onChange={(e) => setFormData({ ...formData, rehabType: e.target.value })}
                      required
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="REHAB">恢复训练</option>
                      <option value="FITNESS">锻炼</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">恢复程度评分</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.recoveryLevel}
                      onChange={(e) => setFormData({ ...formData, recoveryLevel: parseFloat(e.target.value) || 0.0 })}
                      placeholder="默认：0.0"
                      min="0"
                      max="100"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700">身体部位</label>
                  <select
                    value={formData.bodyPart}
                    onChange={(e) => setFormData({ ...formData, bodyPart: e.target.value })}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">请选择</option>
                    <option value="SHOULDER">肩关节</option>
                    <option value="KNEE">膝关节</option>
                    <option value="HIP">髋关节</option>
                    <option value="ANKLE">踝关节</option>
                    <option value="ELBOW">肘关节</option>
                    <option value="WRIST">腕关节</option>
                    <option value="SPINE">脊柱</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <ImageUpload
                      label="中文标准图"
                      value={formData.standardImageZh}
                      onChange={(url) => setFormData({ ...formData, standardImageZh: url })}
                    />
                  </div>
                  <div>
                    <ImageUpload
                      label="英文标准图"
                      value={formData.standardImageEn}
                      onChange={(url) => setFormData({ ...formData, standardImageEn: url })}
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={creating}>
                    {creating ? '创建中...' : '创建模板'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateForm(false)}
                  >
                    取消
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-800 flex items-center gap-2">
            <span>⚠️</span>
            {error}
          </div>
        )}

        {/* Templates List */}
        {templates.length === 0 ? (
          <Card className="bg-white">
            <CardContent className="py-12 text-center">
              <div className="text-6xl mb-4">📋</div>
              <p className="text-gray-500 text-lg">暂无训练计划模板</p>
              <p className="text-gray-400 text-sm mt-2">点击右上角"新建模板"创建第一个模板</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <Card key={template.id} className="hover:shadow-lg transition-all bg-white group">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{template.rehabType === 'REHAB' ? '🤸' : '💪'}</span>
                      <div>
                        <CardTitle className="text-lg group-hover:text-primary transition-colors">{template.nameZh}</CardTitle>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`px-2 py-0.5 text-xs rounded-full ${
                            template.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                          }`}>
                            {template.isActive ? '已激活' : '未激活'}
                          </span>
                          <span className="text-xs text-gray-500">
                            {template.rehabType === 'REHAB' ? '恢复训练' : '锻炼'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {template.descriptionZh ? (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                      {template.descriptionZh}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-400 mb-4 italic">暂无描述</p>
                  )}
                  {template.recoveryLevel !== undefined && template.recoveryLevel > 0 && (
                    <div className="mb-4 flex items-center gap-2">
                      <span className="text-xs text-gray-500">恢复程度：</span>
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full transition-all"
                          style={{ width: `${Math.min(100, template.recoveryLevel)}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-blue-600">{template.recoveryLevel}%</span>
                    </div>
                  )}
                  <div className="flex gap-2 pt-3 border-t">
                    <Link to={`/admin/rehab-templates/${template.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full">
                        编辑
                      </Button>
                    </Link>
                    <Link to={`/admin/rehab-templates/${template.id}/edit`} className="flex-1">
                      <Button variant="default" size="sm" className="w-full">
                        修改模板
                      </Button>
                    </Link>
                    <Button
                      variant={template.isActive ? 'outline' : 'default'}
                      size="sm"
                      onClick={() => handleToggleActive(template.id, template.isActive, template.nameZh)}
                      disabled={togglingId === template.id}
                      className="flex-1"
                    >
                      {togglingId === template.id ? '操作中...' : (template.isActive ? '停用' : '激活')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(template.id, template.nameZh)}
                      disabled={deletingId === template.id}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                    >
                      🗑️
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
