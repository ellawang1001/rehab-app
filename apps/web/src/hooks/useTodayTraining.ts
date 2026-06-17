import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { API_BASE_URL, getApiOptions, handleApiResponse } from '@/lib/api-config'

export interface TodayTrainingExercise {
  id: string
  exerciseId: string
  reps: string | null
  sets: number | null
  notes: string | null
  exercise: {
    id: string
    nameZh: string
    nameEn: string
    descriptionZh: string
    descriptionEn: string
    precautionZh?: string | null
    precautionEn?: string | null
    videoUrl: string | null
    mediaUrl: string | null
    lottieUrl?: string | null
    bodyPart?: string | null
    aiCoachConfigId: string | null
  }
}

export interface TodayTrainingData {
  date: string
  week: number
  dayOfWeek: number
  planType: 'REHAB' | 'FITNESS'
  status: 'ACTIVE' | 'COMPLETED'
  startDate: string
  surgeryDate?: string | null
  expectedEndDate: string
  template: {
    nameZh: string
    nameEn: string
    totalWeeks: number
    bodyPart?: string | null
  }
  side: string | null
  exercises: TodayTrainingExercise[]
}

const queryKeys = {
  todayTraining: {
    all: ['todayTraining'] as const,
    byPlan: (planId: string) => [...queryKeys.todayTraining.all, planId] as const,
  },
}

/**
 * 获取当天训练内容（Today 视图专用 - 轻量级接口）
 */
export function useTodayTraining(planId: string | null) {
  return useQuery({
    queryKey: queryKeys.todayTraining.byPlan(planId!),
    queryFn: () => getTodayTraining(planId!),
    staleTime: 2 * 60 * 1000, // 2 分钟
    gcTime: 10 * 60 * 1000, // 10 分钟
    retry: 1, // 失败后重试 1 次
    enabled: !!planId,
  })
}

/**
 * API 调用：获取当天训练
 */
export async function getTodayTraining(planId: string): Promise<TodayTrainingData> {
  const response = await fetch(
    `${API_BASE_URL}/api/user-plans/${planId}/today`,
    { ...getApiOptions(true) }
  )
  return handleApiResponse<TodayTrainingData>(response)
}

/**
 * 创建当天打卡（快捷方式）
 */
export function useCreateTodayCheckin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ planId, planType }: { planId: string; planType: 'REHAB' | 'FITNESS' }) => {
      const today = new Date().toISOString().split('T')[0]
      const response = await fetch(
        `${API_BASE_URL}/api/user/checkins`,
        {
          ...getApiOptions(true),
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            planId,
            planType,
            scheduledDate: today,
            status: 'COMPLETED',
            rating: 5,
          }),
        }
      )
      return handleApiResponse(response)
    },
    onSuccess: (_, { planId }) => {
      // 刷新当天训练数据
      queryClient.invalidateQueries({ queryKey: queryKeys.todayTraining.byPlan(planId) })
      // 刷新打卡状态
      queryClient.invalidateQueries({ queryKey: ['checkins', 'plan', planId] })
    },
  })
}

export { queryKeys }
