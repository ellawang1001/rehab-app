import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ImageUpload } from '@/components/ImageUpload'
import {
  getRehabTemplate,
  updateRehabTemplate,
  type RehabTemplate,
} from '@/lib/admin.api'
import { useToast } from '@/components/ui/Toast'

export default function RehabTemplateEditPage() {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { showToast, ToastComponent } = useToast()

  const [template, setTemplate] = useState<RehabTemplate | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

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

  useEffect(() => {
    loadTemplate()
  }, [id])

  const loadTemplate = async () => {
    if (!id) return
    setLoading(true)
    try {
      const { template } = await getRehabTemplate(id)
      setTemplate(template)
      setFormData({
        nameZh: template.nameZh,
        nameEn: template.nameEn || '',
        rehabType: template.rehabType,
        descriptionZh: template.descriptionZh || '',
        recoveryLevel: template.recoveryLevel || 0,
        bodyPart: template.bodyPart || '',
        standardImageZh: template.standardImageZh || '',
        standardImageEn: template.standardImageEn || '',
      })
    } catch (err) {
      showToast(err instanceof Error ? err.message : '加载失败', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setUpdating(true)
    try {
      const { template: updated } = await updateRehabTemplate(id, {
        nameZh: formData.nameZh,
        nameEn: formData.nameEn || formData.nameZh,
        rehabType: formData.rehabType,
        descriptionZh: formData.descriptionZh || undefined,
        recoveryLevel: formData.recoveryLevel,
        bodyPart: formData.bodyPart || undefined,
        standardImageZh: formData.standardImageZh || undefined,
        standardImageEn: formData.standardImageEn || undefined,
      })
      setTemplate(updated)
      showToast('模板信息更新成功', 'success')
      navigate(`/admin/rehab-templates/${id}`)
    } catch (err) {
      showToast(err instanceof Error ? err.message : '更新失败', 'error')
    } finally {
      setUpdating(false)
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
          <div className="max-w-3xl mx-auto">
            <div className="h-8 w-32 bg-gray-200 animate-pulse rounded-md mb-6" />
            <Card>
              <CardContent className="space-y-4 pt-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-12 bg-gray-100 animate-pulse rounded-md" />
                ))}
              </CardContent>
            </Card>
          </div>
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
              <Link to="/admin/rehab-templates" className="text-sm text-gray-600 hover:text-gray-900">
                返回模板列表
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">修改模板信息</h2>
            <Link to={`/admin/rehab-templates/${id}`}>
              <Button variant="outline">查看模板详情</Button>
            </Link>
          </div>

          <form onSubmit={handleUpdate}>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle>基本信息</CardTitle>
              </CardHeader>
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
                      onChange={(e) => setFormData({ ...formData, recoveryLevel: parseFloat(e.target.value) || 0 })}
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
                <div>
                  <label className="block text-sm font-medium mb-1 text-gray-700">描述</label>
                  <textarea
                    value={formData.descriptionZh}
                    onChange={(e) => setFormData({ ...formData, descriptionZh: e.target.value })}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[100px]"
                    placeholder="模板描述（可选）"
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button type="submit" disabled={updating}>
                    {updating ? '保存中...' : '保存修改'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(`/admin/rehab-templates/${id}`)}
                  >
                    取消
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </div>
      </main>
      {ToastComponent}
    </div>
  )
}
