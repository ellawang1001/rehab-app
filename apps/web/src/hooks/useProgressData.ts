import { useQuery } from '@tanstack/react-query'
import { API_BASE_URL, getApiOptions } from '@/lib/api-config'

export interface CheckinStats {
  totalCheckins: number
  completedCheckins: number
  missedCheckins: number
  completionRate: number
  currentStreak: number
  longestStreak: number
  weeklyCompletionRates: {
    week: string
    rate: number
  }[]
}

export interface RehabPlan {
  id: string
  status: string
  currentWeek: number
  template: {
    nameZh: string
    nameEn?: string | null
    totalWeeks: number
  }
  startDate: string
}

interface ProgressData {
  checkinStats: CheckinStats
  rehabPlans: RehabPlan[]
}

const queryKeys = {
  progress: {
    all: ['progress'] as const,
  },
}

/**
 * 获取进度页面数据（打卡统计 + 康复计划）
 */
export function useProgressData() {
  return useQuery({
    queryKey: queryKeys.progress.all,
    queryFn: async (): Promise<ProgressData> => {
      const [checkinsRes, plansRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/user/checkins/stats`, getApiOptions(true)),
        fetch(`${API_BASE_URL}/api/rehab-plans`, getApiOptions(true)),
      ])

      const checkinsData = await checkinsRes.json()
      const plansData = await plansRes.json()

      return {
        checkinStats: checkinsData.stats || null,
        rehabPlans: plansData.plans || [],
      }
    },
    staleTime: 5 * 60 * 1000, // 5 分钟
    gcTime: 30 * 60 * 1000, // 30 分钟
    retry: 1, // 失败后重试 1 次
  })
}

export { queryKeys }
