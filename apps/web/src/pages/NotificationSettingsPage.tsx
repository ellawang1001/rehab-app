import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/Switch'
import { Input } from '@/components/ui/Input'
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/Dialog'
import { FormPageSkeleton } from '@/components/skeletons'
import { useNotificationPreferences, useUpdateNotificationPreferences } from '@/hooks/useNotificationSettings'
import type { NotificationPreferenceFormData } from '@/lib/notifications.api'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/hooks/useAuth'
import { deleteAccount } from '@/lib/api'

export default function NotificationSettingsPage() {
  const { t } = useTranslation()
  const { showToast, ToastComponent } = useToast()
  const { user, logout } = useAuth()

  // 删除账号弹窗状态
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const handleDeleteAccount = async () => {
    if (!deletePassword) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteAccount(deletePassword)
      logout()
      window.location.href = '/'
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : t('profile.deleteAccountFailed'))
      setDeleting(false)
    }
  }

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
              <p className="text-sm text-gray-600">{t('common.settings')}</p>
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
              <h2 className="text-2xl font-bold mb-1">{t('common.settings')}</h2>
            </div>
          </div>

          {/* 模块一：通知设置 */}
          <h3 className="text-lg font-semibold text-gray-900 mb-3">{t('profile.notificationSettings')}</h3>
          <Card className="mb-8 bg-white/80 backdrop-blur">
            <CardContent className="space-y-6 pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('common.email')}</p>
                </div>
                <Switch
                  checked={formData.emailEnabled}
                  onCheckedChange={(checked: boolean) => updateField('emailEnabled', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.checkinReminderTime')}</p>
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
                </div>
                <Switch
                  checked={formData.missedCheckinAlert}
                  onCheckedChange={(checked: boolean) => updateField('missedCheckinAlert', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.weeklySummary')}</p>
                </div>
                <Switch
                  checked={formData.weeklySummary}
                  onCheckedChange={(checked: boolean) => updateField('weeklySummary', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.planCompletion')}</p>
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

          {/* 模块二：危险区域（删除账号）—— 管理员不显示 */}
          {user?.role !== 'ADMIN' && (
            <>
              <h3 className="text-lg font-semibold text-red-500 mb-3">{t('profile.dangerZone')}</h3>
              <Card className="mb-6 border-red-200 bg-white/80 backdrop-blur">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-foreground">{t('profile.deleteAccount')}</p>
                      <p className="text-sm text-muted-foreground">{t('profile.deleteAccountDesc')}</p>
                    </div>
                    <Button variant="destructive" className="shrink-0" onClick={() => setShowDeleteDialog(true)}>
                      {t('profile.deleteAccount')}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </main>

      {/* 删除账号确认弹窗 */}
      <Dialog open={showDeleteDialog} onOpenChange={(open) => {
        if (deleting) return
        setShowDeleteDialog(open)
        if (!open) {
          setDeletePassword('')
          setDeleteError(null)
        }
      }}>
        <DialogHeader>
          <DialogTitle className="text-red-500">{t('profile.deleteAccountConfirmTitle')}</DialogTitle>
          <DialogDescription>{t('profile.deleteAccountConfirmDesc')}</DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <Input
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder={t('profile.deleteAccountPasswordPlaceholder')}
            disabled={deleting}
            autoComplete="current-password"
          />
          {deleteError && (
            <p className="mt-2 text-sm text-red-500">{deleteError}</p>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            disabled={deleting}
            onClick={() => {
              setShowDeleteDialog(false)
              setDeletePassword('')
              setDeleteError(null)
            }}
          >
            {t('profile.deleteAccountCancel')}
          </Button>
          <Button
            variant="destructive"
            disabled={deleting || !deletePassword}
            onClick={handleDeleteAccount}
          >
            {deleting ? t('profile.deleteAccountDeleting') : t('profile.deleteAccountConfirmButton')}
          </Button>
        </DialogFooter>
      </Dialog>

      {/* Toast 通知 */}
      {ToastComponent}
    </div>
  )
}
