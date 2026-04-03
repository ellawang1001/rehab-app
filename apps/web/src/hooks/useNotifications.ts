import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  getNotifications,
  markNotificationAsRead,
  type NotificationPreference,
  type NotificationPreferenceFormData,
  type Notification,
} from '@/lib/notifications.api'

const queryKeys = {
  notifications: {
    all: ['notifications'] as const,
    preferences: () => [...queryKeys.notifications.all, 'preferences'] as const,
    list: (filters: { limit?: number; status?: string }) => [...queryKeys.notifications.all, 'list', filters] as const,
  },
}

/**
 * 获取通知偏好设置
 */
export function useNotificationPreferences() {
  return useQuery({
    queryKey: queryKeys.notifications.preferences(),
    queryFn: getNotificationPreferences,
    select: (data) => data.preferences,
    staleTime: 10 * 60 * 1000,
  })
}

/**
 * 更新通知偏好设置
 */
export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: NotificationPreferenceFormData) => updateNotificationPreferences(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.preferences() })
    },
  })
}

/**
 * 获取通知列表
 */
export function useNotifications(filters?: { limit?: number; status?: string }) {
  return useQuery({
    queryKey: queryKeys.notifications.list(filters || {}),
    queryFn: () => getNotifications(filters?.limit, filters?.status),
    select: (data) => data.notifications,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 标记通知为已读
 */
export function useMarkNotificationAsRead() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => markNotificationAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.list({}) })
    },
  })
}
