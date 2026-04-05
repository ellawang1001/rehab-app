// 通知与提醒 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface NotificationPreference {
  id: string
  userId: string
  emailEnabled: boolean
  checkinReminderTime: string | null
  missedCheckinAlert: boolean
  weeklySummary: boolean
  planCompletion: boolean
  createdAt: string
  updatedAt: string
}

export interface Notification {
  id: string
  userId: string
  type: string
  planType: string | null
  planId: string | null
  triggerReason: string | null
  sentAt: string | null
  status: 'PENDING' | 'SENT' | 'FAILED'
  createdAt: string
}

export interface NotificationPreferenceFormData {
  emailEnabled?: boolean
  checkinReminderTime?: string
  missedCheckinAlert?: boolean
  weeklySummary?: boolean
  planCompletion?: boolean
}

// 获取通知配置
export async function getNotificationPreferences(): Promise<{ preferences: NotificationPreference }> {
  const response = await fetch(`${API_BASE_URL}/api/user/notifications/preferences`, getApiOptions(true))
  return handleApiResponse<{ preferences: NotificationPreference }>(response)
}

// 更新通知配置
export async function updateNotificationPreferences(
  data: NotificationPreferenceFormData
): Promise<{ preferences: NotificationPreference }> {
  const response = await fetch(`${API_BASE_URL}/api/user/notifications/preferences`, {
    method: 'PUT',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ preferences: NotificationPreference }>(response)
}

// 检查缺失打卡
export async function checkMissedCheckins(): Promise<{ message: string; checkedPlans: number }> {
  const response = await fetch(`${API_BASE_URL}/api/user/notifications/check-missed`, {
    method: 'POST',
    ...getApiOptions(true),
  })
  return handleApiResponse<{ message: string; checkedPlans: number }>(response)
}

// 获取通知列表
export async function getNotifications(
  limit = 50,
  status?: string
): Promise<{ notifications: Notification[] }> {
  const url = new URL(`${API_BASE_URL}/api/user/notifications`)
  url.searchParams.set('limit', limit.toString())
  if (status) {
    url.searchParams.set('status', status)
  }

  const response = await fetch(url.toString(), getApiOptions(true))
  return handleApiResponse<{ notifications: Notification[] }>(response)
}

// 标记通知为已读
export async function markNotificationAsRead(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/notifications/${id}/read`, {
    method: 'PUT',
    ...getApiOptions(true),
  })
  return handleApiResponse<{ message: string }>(response)
}
