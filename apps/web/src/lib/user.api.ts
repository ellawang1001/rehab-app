// 用户 API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface UserRehabPlan {
  id: string
  userId: string
  surgeryId: string | null
  templateId: string
  status: 'ACTIVE' | 'COMPLETED'
  isCustomized: boolean
  startDate: string
  currentWeek: number
  expectedEndDate: string
  completedAt: string | null
  createdAt: string
  updatedAt: string
  template: {
    id: string
    nameZh: string
    nameEn: string
    surgeryType: string
    descriptionZh: string | null
    totalWeeks: number
    isActive: boolean
    createdAt: string
    updatedAt: string
    createdBy: string | null
  }
  surgery?: {
    id: string
    surgeryType: string
    surgeryDate: string
  }
}

export interface UserFitnessPlan {
  id: string
  userId: string
  templateId: string
  status: 'ACTIVE' | 'COMPLETED'
  isCustomized: boolean
  startDate: string
  currentWeek: number
  expectedEndDate: string
  completedAt: string | null
  createdAt: string
  updatedAt: string
  template: {
    id: string
    nameZh: string
    nameEn: string
    difficulty: string
    totalWeeks: number
    sessionsPerWeek: number
    isActive: boolean
    createdAt: string
    updatedAt: string
    createdBy: string | null
  }
}

/**
 * 获取用户的康复计划列表
 */
export async function getUserRehabPlans(): Promise<{ plans: UserRehabPlan[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ plans: UserRehabPlan[] }>(response)
}

/**
 * 获取用户的锻炼计划列表
 */
export async function getUserFitnessPlans(): Promise<{ plans: UserFitnessPlan[] }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ plans: UserFitnessPlan[] }>(response)
}
