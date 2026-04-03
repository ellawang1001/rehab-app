import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getBodyMeasurements,
  getBodyMeasurementStats,
  createBodyMeasurement,
  updateBodyMeasurement,
  deleteBodyMeasurement,
  type BodyMeasurement,
  type BodyMeasurementFormData,
} from '@/lib/body-measurements.api'

const queryKeys = {
  bodyMeasurements: {
    all: ['bodyMeasurements'] as const,
    lists: () => [...queryKeys.bodyMeasurements.all, 'list'] as const,
    stats: () => [...queryKeys.bodyMeasurements.all, 'stats'] as const,
  },
}

/**
 * 获取身体数据列表
 */
export function useBodyMeasurements(limit = 50, offset = 0) {
  return useQuery({
    queryKey: queryKeys.bodyMeasurements.lists(),
    queryFn: () => getBodyMeasurements(limit, offset),
    select: (data) => data.measurements,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取身体数据统计
 */
export function useBodyMeasurementStats() {
  return useQuery({
    queryKey: queryKeys.bodyMeasurements.stats(),
    queryFn: getBodyMeasurementStats,
    select: (data) => data.stats,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 创建身体数据记录
 */
export function useCreateBodyMeasurement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: BodyMeasurementFormData) => createBodyMeasurement(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bodyMeasurements.lists() })
      queryClient.invalidateQueries({ queryKey: queryKeys.bodyMeasurements.stats() })
    },
  })
}

/**
 * 更新身体数据记录
 */
export function useUpdateBodyMeasurement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<BodyMeasurementFormData> }) =>
      updateBodyMeasurement(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bodyMeasurements.lists() })
      queryClient.invalidateQueries({ queryKey: queryKeys.bodyMeasurements.stats() })
    },
  })
}

/**
 * 删除身体数据记录
 */
export function useDeleteBodyMeasurement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteBodyMeasurement(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bodyMeasurements.lists() })
    },
  })
}
