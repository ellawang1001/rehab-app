import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getNotificationPreferences, updateNotificationPreferences } from '@/lib/notifications.api'
import { getAuthToken } from '@/lib/api'

const queryKeys = {
  preferences: ['notificationPreferences'] as const,
}

/**
 * 获取通知偏好设置
 */
export function useNotificationPreferences() {
  return useQuery({
    queryKey: queryKeys.preferences,
    queryFn: getNotificationPreferences,
    select: (data) => data.preferences,
    staleTime: 10 * 60 * 1000, // 10 分钟缓存
    enabled: !!getAuthToken(), // 未登录不发请求（避免游客 401 噪音）
  })
}

/**
 * 更新通知偏好设置
 */
export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateNotificationPreferences,
    onSuccess: () => {
      // 使缓存失效，下次访问时重新获取
      queryClient.invalidateQueries({ queryKey: queryKeys.preferences })
    },
  })
}

export { queryKeys }
