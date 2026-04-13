// ROM Measurement React Query hooks
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getRomWeeks,
  getRomMeasurements,
  batchUpsertRomMeasurements,
  deleteRomMeasurement,
  getRomCompareData,
  type RomInputData,
} from '@/lib/rom-measurements.api'

const queryKeys = {
  rom: {
    all: ['rom'] as const,
    weeks: (userPlanId?: string) => ['rom', 'weeks', userPlanId] as const,
    measurements: (filters?: { userPlanId?: string; week?: number; bodyPart?: string }) =>
      ['rom', 'measurements', filters] as const,
    compare: (userPlanId: string) => ['rom', 'compare', userPlanId] as const,
  },
}

/**
 * 获取 ROM 周数列表
 */
export function useRomWeeks(userPlanId?: string) {
  return useQuery({
    queryKey: queryKeys.rom.weeks(userPlanId),
    queryFn: () => getRomWeeks(userPlanId),
    enabled: !!userPlanId,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取 ROM 测量数据
 */
export function useRomMeasurements(filters?: {
  userPlanId?: string
  week?: number
  bodyPart?: string
}) {
  return useQuery({
    queryKey: queryKeys.rom.measurements(filters),
    queryFn: () => getRomMeasurements(filters),
    enabled: !!filters?.userPlanId,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 批量保存 ROM 数据
 */
export function useBatchUpsertRomMeasurements() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: RomInputData) => batchUpsertRomMeasurements(data),
    onSuccess: (data, variables) => {
      // 刷新相关查询
      queryClient.invalidateQueries({
        queryKey: queryKeys.rom.measurements({
          userPlanId: variables.userPlanId,
          week: variables.week,
          bodyPart: variables.bodyPart,
        }),
      })
      queryClient.invalidateQueries({
        queryKey: queryKeys.rom.weeks(variables.userPlanId),
      })
      queryClient.invalidateQueries({
        queryKey: queryKeys.rom.compare(variables.userPlanId),
      })
    },
  })
}

/**
 * 删除 ROM 数据
 */
export function useDeleteRomMeasurement() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteRomMeasurement(id),
    onSuccess: () => {
      // 刷新所有 ROM 相关查询
      queryClient.invalidateQueries({ queryKey: queryKeys.rom.all })
    },
  })
}

/**
 * 获取 ROM 对比数据
 */
export function useRomCompareData(userPlanId: string) {
  return useQuery({
    queryKey: queryKeys.rom.compare(userPlanId),
    queryFn: () => getRomCompareData(userPlanId),
    enabled: !!userPlanId,
    staleTime: 5 * 60 * 1000,
  })
}
