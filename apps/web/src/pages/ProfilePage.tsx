import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '@/i18n'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'
import { LoadingPage } from '@/components/ui/Loading'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  getNotifications,
  markNotificationAsRead,
  type Notification,
} from '@/lib/notifications.api'

interface UserProfile {
  id: string
  email: string
  name: string | null
  role: string
  languagePreference: string
  createdAt: string
  lastLoginAt: string | null
}

interface NotificationPreferences {
  emailEnabled: boolean
  checkinReminderTime: string
  missedCheckinAlert: boolean
  weeklySummary: boolean
  planCompletion: boolean
}


const API_BASE_URL = import.meta.env.DEV
  ? '' // 开发环境使用相对路径
  : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

function getOptions(includeAuth = false): RequestInit {
  const options: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
  }

  if (includeAuth) {
    const token = localStorage.getItem('auth_token')
    if (token) {
      (options.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
    }
  }

  return options
}

export default function ProfilePage() {
  const { t, i18n: i18nInstance } = useTranslation()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    languagePreference: 'ZH',
  })

  // 通知设置相关状态
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [prefs, setPrefs] = useState<NotificationPreferences>({
    emailEnabled: true,
    checkinReminderTime: '09:00',
    missedCheckinAlert: true,
    weeklySummary: true,
    planCompletion: true,
  })
  const [savingPrefs, setSavingPrefs] = useState(false)

  useEffect(() => {
    loadProfile()
    loadNotificationSettings()
  }, [])

  const loadProfile = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, getOptions(true))
      const data = await response.json()
      if (response.ok) {
        setUser(data.user)
        setFormData({
          name: data.user.name || '',
          languagePreference: data.user.languagePreference || 'ZH',
        })
      }
    } catch (err) {
      console.error('加载用户信息失败:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadNotificationSettings = async () => {
    try {
      const [{ preferences }, { notifications }] = await Promise.all([
        getNotificationPreferences(),
        getNotifications(10),
      ])
      setPrefs({
        emailEnabled: preferences.emailEnabled,
        checkinReminderTime: preferences.checkinReminderTime || '09:00',
        missedCheckinAlert: preferences.missedCheckinAlert,
        weeklySummary: preferences.weeklySummary,
        planCompletion: preferences.planCompletion,
      })
      setNotifications(notifications)
    } catch (err) {
      console.error('加载通知设置失败:', err)
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setUpdating(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: 'PUT',
        ...getOptions(true),
        body: JSON.stringify(formData),
      })
      const data = await response.json()
      if (response.ok) {
        setUser(data.user)
        // 同步更新前端语言
        if (data.user.languagePreference === 'EN') {
          i18n.changeLanguage('en')
          i18nInstance.changeLanguage('en')
        } else if (data.user.languagePreference === 'ZH') {
          i18n.changeLanguage('zh')
          i18nInstance.changeLanguage('zh')
        }
      } else {
        alert(data.error || '更新失败')
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : '更新失败')
    } finally {
      setUpdating(false)
    }
  }

  const handleSavePreferences = async () => {
    setSavingPrefs(true)
    try {
      await updateNotificationPreferences(prefs)
      alert(t('profile.saveSuccess'))
    } catch (err) {
      alert(err instanceof Error ? err.message : t('profile.saveFailed'))
    } finally {
      setSavingPrefs(false)
    }
  }

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id)
      setNotifications(notifications.map(n =>
        n.id === id ? { ...n, status: 'SENT' as const } : n
      ))
    } catch (err) {
      console.error('标记通知失败:', err)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('auth_token')
    window.location.href = '/'
  }

  if (loading) {
    return <LoadingPage text={t('common.loading')} />
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>{t('auth.loginRequired')}</CardTitle>
            <CardDescription>{t('myPlans.loginRequiredDesc')}</CardDescription>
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
                <h1 className="text-2xl font-bold text-gradient">{t('app.name')}</h1>
                <p className="text-sm text-gray-600">{t('profile.title')}</p>
              </div>
            </div>
            <nav className="flex items-center gap-4">
              <a href="/dashboard">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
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
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  user.role === 'ADMIN'
                    ? 'bg-white/20 text-white'
                    : 'bg-white/20 text-white'
                }`}>
                  {user.role === 'ADMIN' ? 'Admin' : 'User'}
                </span>
              </div>
            </CardHeader>
          </Card>

          {/* 账户设置 */}
          <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
            <CardHeader>
              <CardTitle className="text-gradient">{t('profile.accountSettings')}</CardTitle>
            </CardHeader>
            <form onSubmit={handleUpdate}>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">{t('common.nickname')}</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={t('common.nickname')}
                    className="bg-white/80"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">{t('common.language')}</label>
                  <select
                    value={formData.languagePreference}
                    onChange={(e) => setFormData({ ...formData, languagePreference: e.target.value })}
                    className="w-full rounded-md border border-input bg-white/80 px-3 py-2 text-sm"
                  >
                    <option value="ZH">{t('common.chinese')}</option>
                    <option value="EN">{t('common.english')}</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={updating} className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                    {updating ? t('common.saving') : t('common.save')}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>

          {/* 通知设置 */}
          <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
            <CardHeader>
              <CardTitle className="text-gradient">{t('profile.notificationSettings')}</CardTitle>
              <CardDescription>{t('profile.emailNotifications')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.emailNotifications')}</p>
                  <p className="text-sm text-gray-500">{t('profile.emailNotifications')}</p>
                </div>
                <Switch
                  checked={prefs.emailEnabled}
                  onCheckedChange={(checked: boolean) => setPrefs({ ...prefs, emailEnabled: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.checkinReminderTime')}</p>
                  <p className="text-sm text-gray-500">{t('profile.checkinReminderTime')}</p>
                </div>
                <Input
                  type="time"
                  value={prefs.checkinReminderTime}
                  onChange={(e) => setPrefs({ ...prefs, checkinReminderTime: e.target.value })}
                  className="w-32 bg-white/80"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.missedCheckinAlert')}</p>
                  <p className="text-sm text-gray-500">{t('profile.missedCheckinAlert')}</p>
                </div>
                <Switch
                  checked={prefs.missedCheckinAlert}
                  onCheckedChange={(checked: boolean) => setPrefs({ ...prefs, missedCheckinAlert: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.weeklySummary')}</p>
                  <p className="text-sm text-gray-500">{t('profile.weeklySummary')}</p>
                </div>
                <Switch
                  checked={prefs.weeklySummary}
                  onCheckedChange={(checked: boolean) => setPrefs({ ...prefs, weeklySummary: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('profile.planCompletion')}</p>
                  <p className="text-sm text-gray-500">{t('profile.planCompletion')}</p>
                </div>
                <Switch
                  checked={prefs.planCompletion}
                  onCheckedChange={(checked: boolean) => setPrefs({ ...prefs, planCompletion: checked })}
                />
              </div>

              <div className="pt-4">
                <Button onClick={handleSavePreferences} disabled={savingPrefs} className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                  {savingPrefs ? t('common.saving') : t('common.save')}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 通知历史 */}
          <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
            <CardHeader>
              <CardTitle className="text-gradient">{t('profile.notificationHistory')}</CardTitle>
              <CardDescription>{t('profile.notificationHistory')}</CardDescription>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <p className="text-gray-500 text-center py-8">{t('profile.noNotifications')}</p>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`flex items-center justify-between p-4 border rounded-md card-hover ${
                        notification.status === 'PENDING' ? 'bg-yellow-50 border-yellow-200' : 'bg-white/50'
                      }`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {notification.type === 'EMAIL_CHECKIN_REMINDER' && t('checkins.title')}
                            {notification.type === 'EMAIL_PLAN_COMPLETE' && t('myPlans.title')}
                            {notification.type === 'EMAIL_WEEKLY_SUMMARY' && t('profile.weeklySummary')}
                          </span>
                          {notification.status === 'PENDING' && (
                            <span className="px-2 py-0.5 bg-yellow-200 text-yellow-800 text-xs rounded">
                              {t('profile.pending')}
                            </span>
                          )}
                          {notification.status === 'SENT' && (
                            <span className="px-2 py-0.5 bg-green-200 text-green-800 text-xs rounded">
                              {t('profile.sent')}
                            </span>
                          )}
                          {notification.status === 'FAILED' && (
                            <span className="px-2 py-0.5 bg-red-200 text-red-800 text-xs rounded">
                              {t('profile.failed')}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500">
                          {new Date(notification.createdAt).toLocaleString(i18nInstance.language === 'zh' ? 'zh-CN' : 'en-US')}
                        </p>
                        {notification.triggerReason && (
                          <p className="text-sm text-gray-600 mt-1">{notification.triggerReason}</p>
                        )}
                      </div>
                      {notification.status === 'PENDING' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMarkAsRead(notification.id)}
                        >
                          {t('profile.markAsRead')}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 退出登录 */}
          <Card className="mt-6 border-red-200 bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-red-600">{t('profile.dangerZone')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t('common.logout')}</p>
                  <p className="text-sm text-gray-500">{t('common.logout')}</p>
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
