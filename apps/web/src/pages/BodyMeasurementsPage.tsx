import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import {
  getBodyMeasurements,
  getBodyMeasurementStats,
  createBodyMeasurement,
  deleteBodyMeasurement,
  type BodyMeasurement,
  type BodyMeasurementStats,
} from '@/lib/body-measurements.api'
import { LoadingPage } from '@/components/ui/Loading'

export default function BodyMeasurementsPage() {
  const { t } = useTranslation()
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([])
  const [stats, setStats] = useState<BodyMeasurementStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [showForm, setShowForm] = useState(false)
  const [creating, setCreating] = useState(false)

  const [formData, setFormData] = useState({
    recordDate: new Date().toISOString().split('T')[0],
    weight: '',
    height: '',
    bodyFatPercent: '',
    muscleMass: '',
    romFlexion: '',
    romExtension: '',
    romAbduction: '',
    romAdduction: '',
    notes: '',
  })

  const loadData = async () => {
    setLoading(true)
    try {
      const [{ measurements }, { stats }] = await Promise.all([
        getBodyMeasurements(10, 0),
        getBodyMeasurementStats(),
      ])
      setMeasurements(measurements)
      setStats(stats)
    } catch (err) {
      console.error('加载身体数据失败:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      await createBodyMeasurement({
        recordDate: formData.recordDate,
        weight: formData.weight ? parseFloat(formData.weight) : undefined,
        height: formData.height ? parseFloat(formData.height) : undefined,
        bodyFatPercent: formData.bodyFatPercent ? parseFloat(formData.bodyFatPercent) : undefined,
        muscleMass: formData.muscleMass ? parseFloat(formData.muscleMass) : undefined,
        romFlexion: formData.romFlexion ? parseFloat(formData.romFlexion) : undefined,
        romExtension: formData.romExtension ? parseFloat(formData.romExtension) : undefined,
        romAbduction: formData.romAbduction ? parseFloat(formData.romAbduction) : undefined,
        romAdduction: formData.romAdduction ? parseFloat(formData.romAdduction) : undefined,
        notes: formData.notes || undefined,
      })
      setShowForm(false)
      setFormData({
        recordDate: new Date().toISOString().split('T')[0],
        weight: '',
        height: '',
        bodyFatPercent: '',
        muscleMass: '',
        romFlexion: '',
        romExtension: '',
        romAbduction: '',
        romAdduction: '',
        notes: '',
      })
      loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : '创建失败')
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除此记录吗？')) return

    setDeletingId(id)
    try {
      await deleteBodyMeasurement(id)
      setMeasurements(measurements.filter((m) => m.id !== id))
      loadData()
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return <LoadingPage text={t('bodyMeasurements.loading') || 'Loading...'} />
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gradient">康复助手</h1>
              <p className="text-sm text-gray-600">身体数据记录</p>
            </div>
            <nav className="flex items-center gap-4">
              <a href="/checkins" className="text-sm font-medium hover:text-primary">
                打卡
              </a>
              <a href="/rehab-plans" className="text-sm font-medium hover:text-primary">
                康复计划
              </a>
              <a href="/surgeries" className="text-sm font-medium hover:text-primary">
                手术记录
              </a>
              <a href="/" className="text-sm text-gray-600 hover:text-gray-900">
                返回主页
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 fade-in">
          <h2 className="text-xl font-semibold text-gradient">身体数据</h2>
          <Button className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-700 text-white shadow-md">
            {showForm ? '取消' : '添加记录'}
          </Button>
        </div>

        {/* Stats Cards */}
        {stats && stats.latest && (
          <div className="grid gap-4 md:grid-cols-4 mb-6 slide-up">
            <Card className="bg-gradient-to-br from-blue-400 to-blue-500 border-0 text-white">
              <CardHeader className="pb-3">
                <CardDescription className="text-blue-100">最新体重</CardDescription>
                <CardTitle className="text-2xl">
                  {stats.latest.weight?.toFixed(1)} kg
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-sm ${stats.weightChange >= 0 ? 'text-white/80' : 'text-green-200'}`}>
                  {stats.weightChange >= 0 ? '+' : ''}{stats.weightChange.toFixed(1)} kg vs 30 天前
                </p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-green-400 to-green-500 border-0 text-white">
              <CardHeader className="pb-3">
                <CardDescription className="text-green-100">最新 BMI</CardDescription>
                <CardTitle className="text-2xl">
                  {stats.latest.bmi?.toFixed(1)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className={`text-sm ${stats.bmiChange >= 0 ? 'text-white/80' : 'text-green-200'}`}>
                  {stats.bmiChange >= 0 ? '+' : ''}{stats.bmiChange.toFixed(1)} vs 30 天前
                </p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-purple-400 to-purple-500 border-0 text-white">
              <CardHeader className="pb-3">
                <CardDescription className="text-purple-100">体脂率</CardDescription>
                <CardTitle className="text-2xl">
                  {stats.latest.bodyFatPercent?.toFixed(1)}%
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-purple-100">最近记录</p>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-orange-400 to-orange-500 border-0 text-white">
              <CardHeader className="pb-3">
                <CardDescription className="text-orange-100">肌肉量</CardDescription>
                <CardTitle className="text-2xl">
                  {stats.latest.muscleMass?.toFixed(1)} kg
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-orange-100">最近记录</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Add Form */}
        {showForm && (
          <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
            <CardHeader>
              <CardTitle className="text-gradient">添加身体数据记录</CardTitle>
              <CardDescription>记录您的身体数据变化</CardDescription>
            </CardHeader>
            <form onSubmit={handleCreate}>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">记录日期 *</label>
                    <Input
                      type="date"
                      value={formData.recordDate}
                      onChange={(e) => setFormData({ ...formData, recordDate: e.target.value })}
                      required
                      className="bg-white/80"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">体重 (kg)</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                      placeholder="如：65.5"
                      className="bg-white/80"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">身高 (cm)</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.height}
                      onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                      placeholder="如：175"
                      className="bg-white/80"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">体脂率 (%)</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.bodyFatPercent}
                      onChange={(e) => setFormData({ ...formData, bodyFatPercent: e.target.value })}
                      placeholder="如：15.5"
                      className="bg-white/80"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">肌肉量 (kg)</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.muscleMass}
                      onChange={(e) => setFormData({ ...formData, muscleMass: e.target.value })}
                      placeholder="如：45.0"
                      className="bg-white/80"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">屈曲角度 (°)</label>
                    <Input
                      type="number"
                      value={formData.romFlexion}
                      onChange={(e) => setFormData({ ...formData, romFlexion: e.target.value })}
                      placeholder="ROM"
                      className="bg-white/80"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">伸展角度 (°)</label>
                    <Input
                      type="number"
                      value={formData.romExtension}
                      onChange={(e) => setFormData({ ...formData, romExtension: e.target.value })}
                      placeholder="ROM"
                      className="bg-white/80"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">外展角度 (°)</label>
                    <Input
                      type="number"
                      value={formData.romAbduction}
                      onChange={(e) => setFormData({ ...formData, romAbduction: e.target.value })}
                      placeholder="ROM"
                      className="bg-white/80"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">内收角度 (°)</label>
                    <Input
                      type="number"
                      value={formData.romAdduction}
                      onChange={(e) => setFormData({ ...formData, romAdduction: e.target.value })}
                      placeholder="ROM"
                      className="bg-white/80"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">备注</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                    className="w-full rounded-md border border-input bg-white/80 px-3 py-2 text-sm"
                    placeholder="可选备注"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={creating} className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                    {creating ? '保存中...' : '保存'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowForm(false)}
                  >
                    取消
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        )}

        {/* Measurements List */}
        {measurements.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur">
            <CardContent className="py-12 text-center text-gray-500">
              暂无身体数据记录
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4 slide-up">
            {measurements.map((measurement) => (
              <Card key={measurement.id} className="bg-white/80 backdrop-blur">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{new Date(measurement.recordDate).toLocaleDateString('zh-CN')}</CardTitle>
                      <CardDescription>
                        {measurement.weight && `${measurement.weight}kg`}
                        {measurement.height && ` · ${measurement.height}cm`}
                        {measurement.bmi && ` · BMI ${measurement.bmi.toFixed(1)}`}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(measurement.id)}
                      disabled={deletingId === measurement.id}
                    >
                      {deletingId === measurement.id ? '删除中...' : '删除'}
                    </Button>
                  </div>
                </CardHeader>
                {(measurement.bodyFatPercent || measurement.muscleMass || measurement.romFlexion) && (
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      {measurement.bodyFatPercent && (
                        <div>
                          <span className="text-gray-500">体脂率：</span>
                          <span className="font-medium">{measurement.bodyFatPercent}%</span>
                        </div>
                      )}
                      {measurement.muscleMass && (
                        <div>
                          <span className="text-gray-500">肌肉量：</span>
                          <span className="font-medium">{measurement.muscleMass}kg</span>
                        </div>
                      )}
                      {measurement.romFlexion && (
                        <div>
                          <span className="text-gray-500">屈曲：</span>
                          <span className="font-medium">{measurement.romFlexion}°</span>
                        </div>
                      )}
                      {measurement.romExtension && (
                        <div>
                          <span className="text-gray-500">伸展：</span>
                          <span className="font-medium">{measurement.romExtension}°</span>
                        </div>
                      )}
                    </div>
                    {measurement.notes && (
                      <p className="text-sm text-gray-500 mt-3">{measurement.notes}</p>
                    )}
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
