import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getTodayCheckins,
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

const queryKeys = {
  checkins: {
    all: ['checkins'] as const,
    today: () => [...queryKeys.checkins.all, 'today'] as const,
    todayCompleted: () => [...queryKeys.checkins.all, 'today', 'completed'] as const,
    stats: () => [...queryKeys.checkins.all, 'stats'] as const,
    history: () => [...queryKeys.checkins.all, 'history'] as const,
    historyWithFilters: (filters: { planId?: string }) => [...queryKeys.checkins.history(), filters] as const,
  },
}

/**
 * 获取今日打卡任务（合并待打卡和已完成，只需一次请求）
 */
export function useTodayCheckinsAll() {
  return useQuery({
    queryKey: queryKeys.checkins.today(),
    queryFn: getTodayCheckinsAll,
    select: (data) => ({
      pendingTasks: data.pendingTasks,
      completedTasks: data.completedTasks,
      total: data.total,
      date: data.date,
    }),
    staleTime: 5 * 60 * 1000, // 5 分钟
  })
}

/**
 * 获取今日打卡任务
 * @deprecated 使用 useTodayCheckinsAll 代替，只需一次请求
 */
export function useTodayCheckins() {
  return useQuery({
    queryKey: queryKeys.checkins.today(),
    queryFn: getTodayCheckins,
    select: (data) => ({ tasks: data.tasks, total: data.total, date: data.date }),
    staleTime: 5 * 60 * 1000, // 5 分钟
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
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取按计划的打卡统计
 */
export function useCheckinStatsByPlan(planId: string | null, planType: 'REHAB' | 'FITNESS' | null) {
  return useQuery({
    queryKey: queryKeys.checkins.stats(),
    queryFn: () => getCheckinStats({ planId: planId || undefined, planType: planType || undefined }),
    select: (data) => data.stats,
    staleTime: 5 * 60 * 1000,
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
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 创建打卡记录
 */
export function useCreateCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CheckinFormData) => createCheckin(data),
    onSuccess: () => {
      //  invalidate 今日打卡数据（合并后的查询）
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.stats() })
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.history() })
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
    },
  })
}
