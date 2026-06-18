// 锻炼计划 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

/**
 * 健身计划列表项（精简版，用于列表页面）
 */
export interface FitnessPlanListItem {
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
  }
}

/**
 * 健身计划详情（完整版，用于详情页）
 */
export interface FitnessPlan {
  id: string
  userId: string
  templateId: string
  status: 'ACTIVE' | 'COMPLETED'
  isCustomized: boolean
  startDate: string
  currentWeek: number
  totalWeeks: number
  expectedEndDate: string
  completedAt: string | null
  createdAt: string
  updatedAt: string
  template: {
    id: string
    nameZh: string
    nameEn: string
    rehabType: 'REHAB' | 'FITNESS'
    descriptionZh: string | null
    descriptionEn: string | null
    totalWeeks: number
    isActive: boolean
    createdAt: string
    updatedAt: string
    createdBy: string | null
  }
  planExercises?: PlanExercise[]
  exercisesByWeek?: Record<string, Record<string, PlanExercise[]>>
}

export interface PlanExercise {
  id: string
  exerciseId: string
  customNameZh: string | null
  reps: string | null
  frequency: string | null
  notes: string | null
  sortOrder: number
  isActive: boolean
  startWeek: number
  endWeek: number
  weeklyFrequency: number | null
  scheduledDays: number[] | null
  intervalDays?: number | null
  exercise: {
    id: string
    nameZh: string
    nameEn: string
    type: 'REHAB' | 'FITNESS'
    category: string
    descriptionZh: string
    videoUrl: string | null
    mediaUrl: string | null
    lottieUrl: string | null
  }
}

/**
 * 获取用户的锻炼计划列表
 */
export async function getUserFitnessPlans(): Promise<{ plans: FitnessPlanListItem[] }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ plans: FitnessPlanListItem[] }>(response)
}

/**
 * 获取单个锻炼计划详情
 */
export async function getUserFitnessPlan(id: string): Promise<{ plan: FitnessPlan }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans/${id}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ plan: FitnessPlan }>(response)
}

/**
 * 更新锻炼计划状态
 */
export async function updateFitnessPlanStatus(
  id: string,
  data: { status?: string; currentWeek?: number }
): Promise<{ plan: FitnessPlan; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans/${id}/status`, {
    method: 'PUT',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ plan: FitnessPlan; message: string }>(response)
}

/**
 * 创建锻炼计划
 */
export async function createFitnessPlan(data: {
  templateId: string
  startDate?: string
  userTimezone?: string
  side?: string
}): Promise<{ plan: FitnessPlan; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans/generate`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ plan: FitnessPlan; message: string }>(response)
}
