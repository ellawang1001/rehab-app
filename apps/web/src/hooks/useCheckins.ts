import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getTodayCheckins,
  getTodayCompletedCheckins,
  getCheckinStats,
  getUserCheckins,
  createCheckin,
  deleteCheckin,
  updateCheckin,
  type DailyCheckin,
  type CheckinStats,
  type TodayTask,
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
 * 获取今日打卡任务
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
 * 获取今日已完成打卡
 */
export function useTodayCompletedCheckins() {
  return useQuery({
    queryKey: queryKeys.checkins.todayCompleted(),
    queryFn: getTodayCompletedCheckins,
    select: (data) => ({ tasks: data.tasks, total: data.total, date: data.date }),
    staleTime: 5 * 60 * 1000,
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
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.today() })
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.todayCompleted() })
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
      queryClient.invalidateQueries({ queryKey: queryKeys.checkins.todayCompleted() })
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
