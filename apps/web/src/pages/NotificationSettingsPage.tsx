import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/Switch'
import { Input } from '@/components/ui/Input'
import { FormPageSkeleton } from '@/components/skeletons'
import { useNotificationPreferences, useUpdateNotificationPreferences } from '@/hooks/useNotificationSettings'
import type { NotificationPreferenceFormData } from '@/lib/notifications.api'
import { useToast } from '@/components/ui/Toast'

export default function NotificationSettingsPage() {
  const { t } = useTranslation()
  const { showToast, ToastComponent } = useToast()

  // React Query hooks
  const { data: preferences, isLoading } = useNotificationPreferences()
  const updateMutation = useUpdateNotificationPreferences()

  // 本地表单状态
  const [formData, setFormData] = useState<NotificationPreferenceFormData | null>(null)

  // 当偏好设置加载完成后，初始化表单
  useEffect(() => {
    if (preferences) {
      setFormData({
        emailEnabled: preferences.emailEnabled,
        checkinReminderTime: preferences.checkinReminderTime || '09:00',
        missedCheckinAlert: preferences.missedCheckinAlert,
        weeklySummary: preferences.weeklySummary,
        planCompletion: preferences.planCompletion,
      })
    }
  }, [preferences])

  const handleSave = async () => {
    if (!formData) return
    try {
      await updateMutation.mutateAsync(formData)
      showToast(t('profile.saveSuccess'), 'success')
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('profile.saveFailed'), 'error')
    }
  }

  // 使用 useCallback 优化事件处理函数
  const updateField = <K extends keyof NotificationPreferenceFormData>(field: K, value: NotificationPreferenceFormData[K]) => {
    setFormData(prev => prev ? { ...prev, [field]: value } : null)
  }

  const saving = updateMutation.isPending

  if (isLoading || !formData) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-8 w-32 bg-muted animate-pulse rounded-md" />
                <div className="h-4 w-20 bg-muted animate-pulse rounded-md" />
              </div>
              <div className="h-10 w-24 bg-muted animate-pulse rounded-md" />
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="h-24 rounded-2xl bg-muted animate-pulse" />
            <FormPageSkeleton />
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
              <p className="text-sm text-gray-600">{t('profile.notificationSettings')}</p>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  {t('common.backToHome')}
                </Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto fade-in">
          {/* 标题卡片 */}
          <div className="mb-6">
            <div className="bg-gradient-to-r from-purple-500 to-indigo-500 rounded-2xl p-6 text-white shadow-lg">
              <h2 className="text-2xl font-bold mb-1">{t('profile.notificationSettings')}</h2>
              <p className="text-sm opacity-90">{t('profile.emailNotifications')}</p>
            </div>
          </div>

          <Card className="mb-6 bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-primary">{t('profile.emailNotifications')}</CardTitle>
              <CardDescription>{t('profile.emailNotifications')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('common.email')}</p>
                  <p className="text-sm text-gray-500">{t('profile.emailNotifications')}</p>
                </div>
                <Switch
                  checked={formData.emailEnabled}
                  onCheckedChange={(checked: boolean) => updateField('emailEnabled', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.checkinReminderTime')}</p>
                  <p className="text-sm text-gray-500">{t('profile.checkinReminderTime')}</p>
                </div>
                <Input
                  type="time"
                  value={formData.checkinReminderTime || ''}
                  onChange={(e) => updateField('checkinReminderTime', e.target.value)}
                  className="w-32 bg-white/80"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.missedCheckinAlert')}</p>
                  <p className="text-sm text-gray-500">{t('profile.missedCheckinAlert')}</p>
                </div>
                <Switch
                  checked={formData.missedCheckinAlert}
                  onCheckedChange={(checked: boolean) => updateField('missedCheckinAlert', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.weeklySummary')}</p>
                  <p className="text-sm text-gray-500">{t('profile.weeklySummary')}</p>
                </div>
                <Switch
                  checked={formData.weeklySummary}
                  onCheckedChange={(checked: boolean) => updateField('weeklySummary', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.planCompletion')}</p>
                  <p className="text-sm text-gray-500">{t('profile.planCompletion')}</p>
                </div>
                <Switch
                  checked={formData.planCompletion}
                  onCheckedChange={(checked: boolean) => updateField('planCompletion', checked)}
                />
              </div>

              <div className="pt-4">
                <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                  {saving ? t('profile.saving') : t('profile.save')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Toast 通知 */}
      {ToastComponent}
    </div>
  )
}
