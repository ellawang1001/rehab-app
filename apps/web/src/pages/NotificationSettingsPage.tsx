import { displayError } from '@/lib/errors'
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Switch } from '@/components/ui/Switch'
import PageHeader from '@/components/PageHeader'
import { useNotificationPreferences, useUpdateNotificationPreferences } from '@/hooks/useNotificationSettings'
import type { NotificationPreferenceFormData } from '@/lib/notifications.api'
import { useToast } from '@/components/ui/Toast'
import { getAuthToken } from '@/lib/api'

export default function NotificationSettingsPage() {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')
  const { showToast, ToastComponent } = useToast()
  const hasToken = getAuthToken() !== null

  const { data: preferences, isLoading } = useNotificationPreferences()
  const updateMutation = useUpdateNotificationPreferences()
  const [formData, setFormData] = useState<NotificationPreferenceFormData | null>(null)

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

  const updateField = <K extends keyof NotificationPreferenceFormData>(field: K, value: NotificationPreferenceFormData[K]) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : null))
  }

  const handleSave = async () => {
    if (!formData) return
    try {
      await updateMutation.mutateAsync(formData)
      showToast(t('profile.saveSuccess'), 'success')
    } catch (err) {
      showToast(err instanceof Error ? displayError(err.message) : t('profile.saveFailed'), 'error')
    }
  }

  if (!hasToken) {
    return (
      <div className="px-4 pt-16 text-center fade-in">
        <p className="mb-2 text-base font-semibold text-[#34322E]">{isZh ? '请先登录' : 'Please log in'}</p>
        <Link to="/profile" className="text-sm font-semibold text-blue-600">{isZh ? '去登录' : 'Log in'}</Link>
      </div>
    )
  }

  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex items-center justify-between px-4 py-3.5">
      <span className="text-[15px] text-[#34322E]">{label}</span>
      {children}
    </div>
  )

  return (
    <div className="px-4 pb-2 fade-in">
      <PageHeader back backTo="/profile" title={t('nav.notifications')} />

      {isLoading || !formData ? (
        <div className="h-64 animate-pulse rounded-2xl bg-gray-100" />
      ) : (
        <>
          <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white shadow-soft">
            <Row label={t('common.email')}>
              <Switch checked={formData.emailEnabled} onCheckedChange={(c: boolean) => updateField('emailEnabled', c)} />
            </Row>
            <Row label={t('profile.checkinReminderTime')}>
              <input
                type="time"
                value={formData.checkinReminderTime || ''}
                onChange={(e) => updateField('checkinReminderTime', e.target.value)}
                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-sm outline-none focus:border-blue-400"
              />
            </Row>
            <Row label={t('profile.missedCheckinAlert')}>
              <Switch checked={formData.missedCheckinAlert} onCheckedChange={(c: boolean) => updateField('missedCheckinAlert', c)} />
            </Row>
            <Row label={t('profile.weeklySummary')}>
              <Switch checked={formData.weeklySummary} onCheckedChange={(c: boolean) => updateField('weeklySummary', c)} />
            </Row>
            <Row label={t('profile.planCompletion')}>
              <Switch checked={formData.planCompletion} onCheckedChange={(c: boolean) => updateField('planCompletion', c)} />
            </Row>
          </div>

          <button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="mt-5 w-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-md disabled:opacity-60"
          >
            {updateMutation.isPending ? t('profile.saving') : t('profile.save')}
          </button>
        </>
      )}

      {ToastComponent}
    </div>
  )
}
