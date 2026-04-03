import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '@/i18n'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { useUserProfile, useUpdateProfile } from '@/hooks/useUserProfile'
import { useNotificationPreferences, useUpdateNotificationPreferences } from '@/hooks/useNotifications'
import { DetailPageSkeleton } from '@/components/skeletons'
import { logout } from '@/lib/api'

export default function ProfilePage() {
  const { t } = useTranslation()

  // React Query hooks
  const { data: user, isLoading: userLoading } = useUserProfile()
  const updateProfile = useUpdateProfile()
  const { data: preferences, isLoading: prefsLoading } = useNotificationPreferences()
  const updateNotificationPreferences = useUpdateNotificationPreferences()

  const [updating, setUpdating] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    languagePreference: 'ZH',
  })

  // 同步用户数据到 formData
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        languagePreference: user.languagePreference || 'ZH',
      })
    }
  }, [user])

  const isLoading = userLoading || prefsLoading

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
                <p className="text-sm text-muted-foreground">{t('profile.title')}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <DetailPageSkeleton />
        </main>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('auth.loginRequired')}</CardTitle>
            <CardDescription className="text-muted-foreground">{t('myPlans.loginRequiredDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <a href="/login">
                <Button>{t('common.login')}</Button>
              </a>
              <a href="/register">
                <Button variant="outline">{t('common.register')}</Button>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setUpdating(true)
    try {
      const data = await updateProfile.mutateAsync({
        name: formData.name || undefined,
        languagePreference: formData.languagePreference as 'ZH' | 'EN',
      })
      // 同步更新前端语言
      if (data.user.languagePreference === 'EN') {
        i18n.changeLanguage('en')
      } else if (data.user.languagePreference === 'ZH') {
        i18n.changeLanguage('zh')
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : '更新失败')
    } finally {
      setUpdating(false)
    }
  }

  const handleSavePreferences = async () => {
    try {
      await updateNotificationPreferences.mutateAsync({
        emailEnabled: preferences?.emailEnabled ?? undefined,
        checkinReminderTime: preferences?.checkinReminderTime ?? undefined,
        missedCheckinAlert: preferences?.missedCheckinAlert ?? undefined,
        weeklySummary: preferences?.weeklySummary ?? undefined,
        planCompletion: preferences?.planCompletion ?? undefined,
      })
      alert(t('profile.saveSuccess'))
    } catch (err) {
      alert(err instanceof Error ? err.message : t('profile.saveFailed'))
    }
  }

  const handleLogout = () => {
    logout()
    window.location.href = '/'
  }

  const prefs = preferences || {
    emailEnabled: true,
    checkinReminderTime: '09:00',
    missedCheckinAlert: true,
    weeklySummary: true,
    planCompletion: true,
  }

  // Handle null values in preferences
  const prefsWithDefaults = {
    emailEnabled: prefs.emailEnabled ?? true,
    checkinReminderTime: prefs.checkinReminderTime ?? '09:00',
    missedCheckinAlert: prefs.missedCheckinAlert ?? true,
    weeklySummary: prefs.weeklySummary ?? true,
    planCompletion: prefs.planCompletion ?? true,
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b">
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
                <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
                <p className="text-sm text-muted-foreground">{t('profile.title')}</p>
              </div>
            </div>
            <nav className="flex items-center gap-4">
              <a href="/dashboard">
                <Button variant="outline">
                  {t('common.backToHome')}
                </Button>
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto fade-in">
          {/* 用户信息卡片 */}
          <Card className="mb-6 bg-gradient-to-br from-purple-500 to-indigo-500 border-0 text-white">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-2xl">{user.name || t('common.nickname')}</CardTitle>
                  <CardDescription className="text-purple-100">{user.email}</CardDescription>
                </div>
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-white/20 text-white">
                  {user.role === 'ADMIN' ? 'Admin' : 'User'}
                </span>
              </div>
            </CardHeader>
          </Card>

          {/* 账户设置 */}
          <Card className="mb-6 bg-white border-gray-200 slide-up">
            <CardHeader>
              <CardTitle className="text-primary">{t('profile.accountSettings')}</CardTitle>
            </CardHeader>
            <form onSubmit={handleUpdate}>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1 text-foreground">{t('common.nickname')}</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={t('common.nickname')}
                    className="bg-background border-gray-200 text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1 text-foreground">{t('common.language')}</label>
                  <select
                    value={formData.languagePreference}
                    onChange={(e) => setFormData({ ...formData, languagePreference: e.target.value })}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="ZH">{t('common.chinese')}</option>
                    <option value="EN">{t('common.english')}</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={updating || updateProfile.isPending} className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                    {updating || updateProfile.isPending ? t('common.saving') : t('common.save')}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>

          {/* 通知设置 */}
          <Card className="mb-6 bg-white border-gray-200 slide-up">
            <CardHeader>
              <CardTitle className="text-primary">{t('profile.notificationSettings')}</CardTitle>
              <CardDescription className="text-muted-foreground">{t('profile.emailNotifications')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{t('profile.emailNotifications')}</p>
                  <p className="text-sm text-muted-foreground">{t('profile.emailNotifications')}</p>
                </div>
                <Switch
                  checked={prefsWithDefaults.emailEnabled}
                  onCheckedChange={(checked: boolean) => {
                    // Update local state; actual save happens on button click
                    if (preferences) {
                      updateNotificationPreferences.mutate({ emailEnabled: checked })
                    }
                  }}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{t('profile.checkinReminderTime')}</p>
                  <p className="text-sm text-muted-foreground">{t('profile.checkinReminderTime')}</p>
                </div>
                <Input
                  type="time"
                  value={prefsWithDefaults.checkinReminderTime}
                  onChange={(e) => {
                    if (preferences) {
                      updateNotificationPreferences.mutate({ checkinReminderTime: e.target.value })
                    }
                  }}
                  className="w-32 bg-background border-gray-200 text-foreground"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{t('profile.missedCheckinAlert')}</p>
                  <p className="text-sm text-muted-foreground">{t('profile.missedCheckinAlert')}</p>
                </div>
                <Switch
                  checked={prefsWithDefaults.missedCheckinAlert}
                  onCheckedChange={(checked: boolean) => {
                    if (preferences) {
                      updateNotificationPreferences.mutate({ missedCheckinAlert: checked })
                    }
                  }}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{t('profile.weeklySummary')}</p>
                  <p className="text-sm text-muted-foreground">{t('profile.weeklySummary')}</p>
                </div>
                <Switch
                  checked={prefsWithDefaults.weeklySummary}
                  onCheckedChange={(checked: boolean) => {
                    if (preferences) {
                      updateNotificationPreferences.mutate({ weeklySummary: checked })
                    }
                  }}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{t('profile.planCompletion')}</p>
                  <p className="text-sm text-muted-foreground">{t('profile.planCompletion')}</p>
                </div>
                <Switch
                  checked={prefsWithDefaults.planCompletion}
                  onCheckedChange={(checked: boolean) => {
                    if (preferences) {
                      updateNotificationPreferences.mutate({ planCompletion: checked })
                    }
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* 退出登录 */}
          <Card className="mt-6 border-red-200 bg-white border-gray-200 slide-up">
            <CardHeader>
              <CardTitle className="text-red-500">{t('profile.dangerZone')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{t('common.logout')}</p>
                  <p className="text-sm text-muted-foreground">{t('common.logout')}</p>
                </div>
                <Button variant="destructive" onClick={handleLogout}>
                  {t('common.logout')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
