import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getTodayCheckinsAll,
  getCheckinStats,
  getUserCheckins,
  createCheckin,
  deleteCheckin,
  updateCheckin,
  type DailyCheckin,
  type CheckinStats,
  type CheckinFormData,
} from '@/lib/checkins.api'
import { getAuthToken } from '@/lib/api'

const queryKeys = {
  checkins: {
    all: ['checkins'] as const,
    today: () => [...queryKeys.checkins.all, 'today'] as const,
    stats: () => [...queryKeys.checkins.all, 'stats'] as const,
    statsByPlan: (planId: string | null, planType: 'REHAB' | 'FITNESS' | null) =>
      [...queryKeys.checkins.all, 'stats', 'plan', planId, planType] as const,
    history: () => [...queryKeys.checkins.all, 'history'] as const,
    historyWithFilters: (filters: { planId?: string }) => [...queryKeys.checkins.history(), filters] as const,
  },
}

interface UseCheckinOptions {
  enabled?: boolean
}

/**
 * 获取今日打卡任务（合并待打卡和已完成，只需一次请求）
 */
export function useTodayCheckinsAll(options?: UseCheckinOptions) {
  return useQuery({
    queryKey: queryKeys.checkins.today(),
    queryFn: getTodayCheckinsAll,
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
    enabled: (options?.enabled ?? true) && !!getAuthToken(), // 未登录不发请求（避免游客 401 噪音）
  })
}

/**
 * 获取打卡统计
 */
export function useCheckinStats(params?: { startDate?: string; endDate?: string }) {
  return useQuery({
    queryKey: queryKeys.checkins.stats(),
    queryFn: () => getCheckinStats(params),
    select: (data) => data.stats,
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
  })
}

/**
 * 获取按计划的打卡统计
 */
export function useCheckinStatsByPlan(planId: string | null, planType: 'REHAB' | 'FITNESS' | null) {
  return useQuery({
    queryKey: queryKeys.checkins.statsByPlan(planId, planType),
    queryFn: () => getCheckinStats({ planId: planId || undefined, planType: planType || undefined }),
    select: (data) => data.stats,
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
    enabled: !!planId && !!planType,
  })
}

/**
 * 获取打卡历史
 */
export function useCheckinHistory(filters?: { planId?: string; startDate?: string; endDate?: string }) {
  return useQuery({
    queryKey: queryKeys.checkins.historyWithFilters(filters || {}),
    queryFn: () => getUserCheckins(filters),
    select: (data) => data.checkins,
    staleTime: 10 * 60 * 1000, // 10 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
  })
}

/**
 * 创建打卡记录
 */
export function useCreateCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CheckinFormData) => createCheckin(data),
    onSuccess: (_, variables) => {
      //  invalidate 今日打卡数据（合并后的查询）
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.stats() })
      // Invalidate 按计划统计数据（用于 stats 页面）
      queryClient.invalidateQueries({
        queryKey: queryKeys.checkins.statsByPlan(variables.planId, variables.planType)
      })
    },
  })
}

/**
 * 更新打卡记录
 */
export function useUpdateCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CheckinFormData> }) =>
      updateCheckin(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.history() })
      // Invalidate 统计数据
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.stats() })
    },
  })
}

/**
 * 删除打卡记录
 */
export function useDeleteCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteCheckin(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.history() })
      // Invalidate 统计数据
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.stats() })
    },
  })
}
