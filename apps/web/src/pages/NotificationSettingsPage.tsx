import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/Switch'
import { Input } from '@/components/ui/Input'
import { FormPageSkeleton } from '@/components/skeletons'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  getNotifications,
  markNotificationAsRead,
  type Notification,
} from '@/lib/notifications.api'

export default function NotificationSettingsPage() {
  const { t } = useTranslation()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    emailEnabled: true,
    checkinReminderTime: '09:00',
    missedCheckinAlert: true,
    weeklySummary: true,
    planCompletion: true,
  })

  const loadData = async () => {
    setLoading(true)
    try {
      const [{ preferences: prefs }, { notifications }] = await Promise.all([
        getNotificationPreferences(),
        getNotifications(10),
      ])
      setNotifications(notifications)
      setFormData({
        emailEnabled: prefs.emailEnabled,
        checkinReminderTime: prefs.checkinReminderTime || '09:00',
        missedCheckinAlert: prefs.missedCheckinAlert,
        weeklySummary: prefs.weeklySummary,
        planCompletion: prefs.planCompletion,
      })
    } catch (err) {
      console.error('加载通知设置失败:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateNotificationPreferences(formData)
      alert('通知配置已保存')
    } catch (err) {
      alert(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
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

  if (loading) {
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
              <h1 className="text-2xl font-bold text-primary">康复助手</h1>
              <p className="text-sm text-gray-600">通知设置</p>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/dashboard">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  返回主页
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
              <h2 className="text-2xl font-bold mb-1">通知配置</h2>
              <p className="text-sm opacity-90">管理您的提醒和通知偏好</p>
            </div>
          </div>

          <Card className="mb-6 bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-primary">邮件通知设置</CardTitle>
              <CardDescription>配置邮件提醒时间和通知类型</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">启用邮件通知</p>
                  <p className="text-sm text-gray-500">接收康复训练相关邮件</p>
                </div>
                <Switch
                  checked={formData.emailEnabled}
                  onCheckedChange={(checked: boolean) => setFormData({ ...formData, emailEnabled: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">打卡提醒时间</p>
                  <p className="text-sm text-gray-500">每日提醒打卡的时间</p>
                </div>
                <Input
                  type="time"
                  value={formData.checkinReminderTime}
                  onChange={(e) => setFormData({ ...formData, checkinReminderTime: e.target.value })}
                  className="w-32 bg-white/80"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">缺卡提醒</p>
                  <p className="text-sm text-gray-500">检测到未打卡时发送提醒</p>
                </div>
                <Switch
                  checked={formData.missedCheckinAlert}
                  onCheckedChange={(checked: boolean) => setFormData({ ...formData, missedCheckinAlert: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">每周总结</p>
                  <p className="text-sm text-gray-500">每周发送训练总结邮件</p>
                </div>
                <Switch
                  checked={formData.weeklySummary}
                  onCheckedChange={(checked: boolean) => setFormData({ ...formData, weeklySummary: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">计划完成通知</p>
                  <p className="text-sm text-gray-500">康复计划完成时发送通知</p>
                </div>
                <Switch
                  checked={formData.planCompletion}
                  onCheckedChange={(checked: boolean) => setFormData({ ...formData, planCompletion: checked })}
                />
              </div>

              <div className="pt-4">
                <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white">
                  {saving ? '保存中...' : '保存配置'}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-primary">通知历史</CardTitle>
              <CardDescription>最近的通知记录</CardDescription>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <p className="text-gray-500 text-center py-8">暂无通知记录</p>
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
                            {notification.type === 'EMAIL_CHECKIN_REMINDER' && '打卡提醒'}
                            {notification.type === 'EMAIL_PLAN_COMPLETE' && '计划完成'}
                            {notification.type === 'EMAIL_WEEKLY_SUMMARY' && '每周总结'}
                          </span>
                          {notification.status === 'PENDING' && (
                            <span className="px-2 py-0.5 bg-yellow-200 text-yellow-800 text-xs rounded">
                              待发送
                            </span>
                          )}
                          {notification.status === 'SENT' && (
                            <span className="px-2 py-0.5 bg-green-200 text-green-800 text-xs rounded">
                              已发送
                            </span>
                          )}
                          {notification.status === 'FAILED' && (
                            <span className="px-2 py-0.5 bg-red-200 text-red-800 text-xs rounded">
                              失败
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500">
                          {new Date(notification.createdAt).toLocaleString('zh-CN')}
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
                          标记已读
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
