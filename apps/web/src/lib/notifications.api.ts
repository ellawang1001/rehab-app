// 通知与提醒 API 客户端

// API 客户端配置
// 开发环境：如果配置了 VITE_API_URL 则使用，否则使用相对路径（通过 Vite 代理）
// 生产环境：使用 VITE_API_URL 或默认 Railway 地址
const API_BASE_URL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '' : 'https://rehab-app-production.up.railway.app')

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

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || '请求失败')
  }

  return data
}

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
  const response = await fetch(`${API_BASE_URL}/api/user/notifications/preferences`, getOptions(true))
  return handleResponse<{ preferences: NotificationPreference }>(response)
}

// 更新通知配置
export async function updateNotificationPreferences(
  data: NotificationPreferenceFormData
): Promise<{ preferences: NotificationPreference }> {
  const response = await fetch(`${API_BASE_URL}/api/user/notifications/preferences`, {
    method: 'PUT',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ preferences: NotificationPreference }>(response)
}

// 检查缺失打卡
export async function checkMissedCheckins(): Promise<{ message: string; checkedPlans: number }> {
  const response = await fetch(`${API_BASE_URL}/api/user/notifications/check-missed`, {
    method: 'POST',
    ...getOptions(true),
  })
  return handleResponse<{ message: string; checkedPlans: number }>(response)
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

  const response = await fetch(url.toString(), getOptions(true))
  return handleResponse<{ notifications: Notification[] }>(response)
}

// 标记通知为已读
export async function markNotificationAsRead(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/notifications/${id}/read`, {
    method: 'PUT',
    ...getOptions(true),
  })
  return handleResponse<{ message: string }>(response)
}
