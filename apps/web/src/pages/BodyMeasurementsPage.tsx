import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useBodyMeasurements, useBodyMeasurementStats, useCreateBodyMeasurement, useDeleteBodyMeasurement } from '@/hooks/useBodyMeasurements'
import { StatsCardSkeleton } from '@/components/skeletons'

export default function BodyMeasurementsPage() {
  const { t } = useTranslation()

  // React Query hooks
  const { data: measurements = [], isLoading: measurementsLoading } = useBodyMeasurements(10, 0)
  const { data: stats, isLoading: statsLoading } = useBodyMeasurementStats()
  const createBodyMeasurement = useCreateBodyMeasurement()
  const deleteBodyMeasurement = useDeleteBodyMeasurement()

  const [showForm, setShowForm] = useState(false)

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

  const isLoading = measurementsLoading || statsLoading

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await createBodyMeasurement.mutateAsync({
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
    } catch (err) {
      alert(err instanceof Error ? err.message : '创建失败')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除此记录吗？')) return
    await deleteBodyMeasurement.mutateAsync(id)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-primary">康复助手</h1>
                <p className="text-sm text-muted-foreground">身体数据记录</p>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <StatsCardSkeleton count={4} />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-primary">康复助手</h1>
              <p className="text-sm text-muted-foreground">身体数据记录</p>
            </div>
            <nav className="flex items-center gap-4">
              <a href="/checkins" className="text-sm font-medium hover:text-primary">
                打卡
              </a>
              <a href="/rehab-plans" className="text-sm font-medium hover:text-primary">
                康复计划
              </a>
              <a href="/" className="text-sm text-muted-foreground hover:text-foreground">
                返回主页
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 fade-in">
          <h2 className="text-xl font-semibold text-primary">身体数据</h2>
          <Button
            onClick={() => setShowForm(!showForm)}
            variant={showForm ? 'outline' : 'default'}
            className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-700 text-white shadow-md"
          >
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
                <p className="text-sm text-white/80">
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
                <p className="text-sm text-white/80">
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
          <Card className="mb-6 bg-white border-gray-200 slide-up">
            <CardHeader>
              <CardTitle className="text-primary">添加身体数据记录</CardTitle>
              <CardDescription className="text-muted-foreground">记录您的身体数据变化</CardDescription>
            </CardHeader>
            <form onSubmit={handleCreate}>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">记录日期 *</label>
                    <Input
                      type="date"
                      value={formData.recordDate}
                      onChange={(e) => setFormData({ ...formData, recordDate: e.target.value })}
                      required
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">体重 (kg)</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.weight}
                      onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                      placeholder="如：65.5"
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">身高 (cm)</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.height}
                      onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                      placeholder="如：175"
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">体脂率 (%)</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.bodyFatPercent}
                      onChange={(e) => setFormData({ ...formData, bodyFatPercent: e.target.value })}
                      placeholder="如：15.5"
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">肌肉量 (kg)</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={formData.muscleMass}
                      onChange={(e) => setFormData({ ...formData, muscleMass: e.target.value })}
                      placeholder="如：45.0"
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">屈曲角度 (°)</label>
                    <Input
                      type="number"
                      value={formData.romFlexion}
                      onChange={(e) => setFormData({ ...formData, romFlexion: e.target.value })}
                      placeholder="ROM"
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">伸展角度 (°)</label>
                    <Input
                      type="number"
                      value={formData.romExtension}
                      onChange={(e) => setFormData({ ...formData, romExtension: e.target.value })}
                      placeholder="ROM"
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">外展角度 (°)</label>
                    <Input
                      type="number"
                      value={formData.romAbduction}
                      onChange={(e) => setFormData({ ...formData, romAbduction: e.target.value })}
                      placeholder="ROM"
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1 text-foreground">内收角度 (°)</label>
                    <Input
                      type="number"
                      value={formData.romAdduction}
                      onChange={(e) => setFormData({ ...formData, romAdduction: e.target.value })}
                      placeholder="ROM"
                      className="bg-background border-gray-200 text-foreground"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-foreground">备注</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={2}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                    placeholder="可选备注"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={createBodyMeasurement.isPending}
                    className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                  >
                    {createBodyMeasurement.isPending ? '保存中...' : '保存'}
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
          <Card className="bg-white border-gray-200">
            <CardContent className="py-12 text-center text-muted-foreground">
              暂无身体数据记录
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4 slide-up">
            {measurements.map((measurement) => (
              <Card key={measurement.id} className="bg-white border-gray-200">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-foreground">{new Date(measurement.recordDate).toLocaleDateString('zh-CN')}</CardTitle>
                      <CardDescription className="text-muted-foreground">
                        {measurement.weight && `${measurement.weight}kg`}
                        {measurement.height && ` · ${measurement.height}cm`}
                        {measurement.bmi && ` · BMI ${measurement.bmi.toFixed(1)}`}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(measurement.id)}
                      disabled={deleteBodyMeasurement.isPending}
                    >
                      {deleteBodyMeasurement.isPending ? '删除中...' : '删除'}
                    </Button>
                  </div>
                </CardHeader>
                {(measurement.bodyFatPercent || measurement.muscleMass || measurement.romFlexion) && (
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      {measurement.bodyFatPercent && (
                        <div>
                          <span className="text-muted-foreground">体脂率：</span>
                          <span className="font-medium text-foreground">{measurement.bodyFatPercent}%</span>
                        </div>
                      )}
                      {measurement.muscleMass && (
                        <div>
                          <span className="text-muted-foreground">肌肉量：</span>
                          <span className="font-medium text-foreground">{measurement.muscleMass}kg</span>
                        </div>
                      )}
                      {measurement.romFlexion && (
                        <div>
                          <span className="text-muted-foreground">屈曲：</span>
                          <span className="font-medium text-foreground">{measurement.romFlexion}°</span>
                        </div>
                      )}
                      {measurement.romExtension && (
                        <div>
                          <span className="text-muted-foreground">伸展：</span>
                          <span className="font-medium text-foreground">{measurement.romExtension}°</span>
                        </div>
                      )}
                    </div>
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
