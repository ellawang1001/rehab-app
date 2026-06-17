// 用户计划 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

/**
 * 用户计划列表项（精简版，仅包含列表页需要的字段）
 */
export interface UserPlanListItem {
  id: string
  planType: 'REHAB' | 'FITNESS'
  status: 'ACTIVE' | 'COMPLETED'
  startDate: string
  surgeryDate: string | null
  expectedEndDate: string
  createdAt: string
  template: {
    nameZh: string
    nameEn: string
    bodyPart: string | null
  }
}

/**
 * 用户计划详情（包含完整字段）
 */
export interface UserPlan {
  id: string
  userId: string
  planType: 'REHAB' | 'FITNESS'
  status: 'ACTIVE' | 'COMPLETED'
  startDate: string
  surgeryDate?: string | null
  currentWeek: number
  totalWeeks: number
  expectedEndDate: string
  completedAt?: string | null
  createdAt: string
  template: {
    id: string
    nameZh: string
    nameEn: string
    rehabType: 'REHAB' | 'FITNESS'
    totalWeeks: number
  }
  planExercises?: {
    id: string
    exerciseId: string
    startWeek: number
    endWeek: number
    scheduledDays: number[]
    weeklyFrequency: number
    sets: number | null
    reps: string | null
    notes: string | null
    sortOrder: number
    isActive: boolean
    createdAt: string
    exercise: {
      id: string
      nameZh: string
      nameEn: string
      descriptionZh: string | null
      descriptionEn: string | null
      mediaUrl: string | null
      videoUrl: string | null
      lottieUrl: string | null
    }
  }[]
  // 前端计算的字段（按周分组）
  exercisesByWeek?: Record<string, Record<string, any[]>>
}

/**
 * 获取单个用户计划详情（统一接口）
 */
export async function getUserPlan(id: string): Promise<{ plan: UserPlan }> {
  const response = await fetch(
    `${API_BASE_URL}/api/user-plans/${id}`,
    { ...getApiOptions(true) }
  )
  return handleApiResponse<{ plan: UserPlan }>(response)
}

/**
 * 获取用户计划列表（统一接口）
 * @param status 筛选状态：'all' | 'ACTIVE' | 'COMPLETED'
 * @param planType 筛选类型：'all' | 'REHAB' | 'FITNESS'
 */
export async function getUserPlans(params?: {
  status?: 'all' | 'ACTIVE' | 'COMPLETED'
  planType?: 'all' | 'REHAB' | 'FITNESS'
}): Promise<{ plans: UserPlanListItem[] }> {
  const queryParams = new URLSearchParams()
  if (params?.status) queryParams.append('status', params.status)
  if (params?.planType) queryParams.append('planType', params.planType)

  const response = await fetch(
    `${API_BASE_URL}/api/user-plans?${queryParams}`,
    { ...getApiOptions(true) }
  )
  return handleApiResponse<{ plans: UserPlanListItem[] }>(response)
}
