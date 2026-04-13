// Survey React Query hooks
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getUserSurveys,
  createBaselineSurvey,
  createFinalSurvey,
  getSurveyCompareData,
  type BaselineSurveyData,
  type FinalSurveyData,
} from '@/lib/surveys.api'

const queryKeys = {
  surveys: {
    all: ['surveys'] as const,
    status: (userPlanId: string) => ['surveys', 'status', userPlanId] as const,
    compare: (userPlanId: string) => ['surveys', 'compare', userPlanId] as const,
  },
}

/**
 * 获取用户 Survey 状态
 */
export function useSurveyStatus(userPlanId: string) {
  return useQuery({
    queryKey: queryKeys.surveys.status(userPlanId),
    queryFn: () => getUserSurveys(userPlanId),
    enabled: !!userPlanId,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 创建基线 Survey
 */
export function useCreateBaselineSurvey() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: BaselineSurveyData) => createBaselineSurvey(data),
    onSuccess: (data, variables) => {
      // 刷新 Survey 状态查询
      queryClient.invalidateQueries({
        queryKey: queryKeys.surveys.status(variables.userPlanId),
      })
      // 刷新 Survey 详情查询
      queryClient.invalidateQueries({
        queryKey: ['surveys', 'details', variables.userPlanId],
      })
    },
  })
}

/**
 * 创建终期 Survey
 */
export function useCreateFinalSurvey() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: FinalSurveyData) => createFinalSurvey(data),
    onSuccess: (data, variables) => {
      // 刷新 Survey 状态查询
      queryClient.invalidateQueries({
        queryKey: queryKeys.surveys.status(variables.userPlanId),
      })
      // 刷新 Survey 详情查询
      queryClient.invalidateQueries({
        queryKey: ['surveys', 'details', variables.userPlanId],
      })
    },
  })
}

/**
 * 获取 Survey 对比数据
 */
export function useSurveyCompareData(userPlanId: string) {
  return useQuery({
    queryKey: queryKeys.surveys.compare(userPlanId),
    queryFn: () => getSurveyCompareData(userPlanId),
    enabled: !!userPlanId,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * 获取用户 Survey 详情（包含完整数据）
 */
export function useSurveyDetails(userPlanId: string) {
  return useQuery({
    queryKey: ['surveys', 'details', userPlanId],
    queryFn: () => getUserSurveys(userPlanId),
    enabled: !!userPlanId,
    staleTime: 5 * 60 * 1000,
  })
}
