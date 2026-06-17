import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getMe, updateProfile, type LoginData, login, register, type RegisterData, setAuthToken, logout, getAuthToken } from '@/lib/api'

const queryKeys = {
  user: {
    all: ['user'] as const,
    me: () => [...queryKeys.user.all, 'me'] as const,
  },
}

/**
 * 获取当前用户信息
 */
export function useUserProfile() {
  return useQuery({
    queryKey: queryKeys.user.me(),
    queryFn: getMe,
    select: (data) => data.user,
    staleTime: 10 * 60 * 1000, // 10 分钟
    retry: false, // 失败不重试
    enabled: !!getAuthToken(), // 未登录不发请求（避免游客 401 噪音）
    placeholderData: (previousData) => previousData, // 保持上一页数据，避免 loading 闪烁
  })
}

/**
 * 更新用户信息
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { name?: string; languagePreference?: 'ZH' | 'EN' }) =>
      updateProfile(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.user.me() })
    },
  })
}

/**
 * 登录
 */
export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: LoginData) => login(data),
    onSuccess: (data) => {
      setAuthToken(data.token)
      queryClient.setQueryData(queryKeys.user.me(), { user: data.user })
    },
  })
}

/**
 * 注册
 */
export function useRegister() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: RegisterData) => register(data),
    onSuccess: (data) => {
      setAuthToken(data.token)
      queryClient.setQueryData(queryKeys.user.me(), { user: data.user })
    },
  })
}

/**
 * 登出
 */
export function useLogout() {
  const queryClient = useQueryClient()

  return () => {
    logout()
    queryClient.clear()
  }
}
