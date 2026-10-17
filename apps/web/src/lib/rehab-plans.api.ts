// 康复计划 API 客户端
import { ApiError } from './errors'
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface RehabTemplate {
  id: string
  nameZh: string
  nameEn: string
  surgeryType?: string
  rehabType?: 'REHAB' | 'FITNESS'
  descriptionZh: string | null
  descriptionEn: string | null
  totalWeeks: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  createdBy: string | null
  creator?: {
    id: string
    name: string | null
    email: string
  }
}

/**
 * 康复计划列表项（精简版，用于列表页面）
 */
export interface RehabPlanListItem {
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
 * 康复计划详情（完整版，用于详情页）
 */
export interface RehabPlan {
  id: string
  userId: string
  surgeryDate: string | null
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
  template: RehabTemplate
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
 * 获取可用的康复计划模板列表
 */
export async function getAvailableRehabPlans(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/available`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ templates: RehabTemplate[] }>(response)
}

/**
 * 生成康复计划（不需要 Surgery 记录，只需手术日期）
 */
export async function generateRehabPlan(data: {
  surgeryDate: string
  templateId: string
  userTimezone?: string
  side?: string
}): Promise<{ plan: RehabPlan; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/generate`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })

  const result = await response.json()

  if (!response.ok) {
    const error = new ApiError(response.status, result.error || result.message || '', result.message || result.error || '生成训练计划失败') as any
    error.error = result.error
    error.errorCode = result.error
    error.details = result.details
    throw error
  }

  return result
}

/**
 * 获取用户的康复计划列表
 */
export async function getUserRehabPlans(): Promise<{ plans: RehabPlanListItem[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ plans: RehabPlanListItem[] }>(response)
}

/**
 * 获取单个康复计划详情
 */
export async function getUserRehabPlan(id: string): Promise<{ plan: RehabPlan }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/${id}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ plan: RehabPlan }>(response)
}

/**
 * 尝试获取计划详情（康复或健身计划）
 */
export async function getPlanDetail(id: string): Promise<{
  plan: RehabPlan | null;
  planType: 'REHAB' | 'FITNESS' | null;
  error?: string;
}> {
  // 先尝试康复计划
  try {
    const response = await fetch(`${API_BASE_URL}/api/rehab-plans/${id}`, {
      ...getApiOptions(true),
    })
    if (response.ok) {
      const data = await response.json()
      return { plan: data.plan, planType: 'REHAB' }
    }
  } catch (e) {
    console.log('康复计划不存在，尝试健身计划')
  }

  // 尝试健身计划
  try {
    const response = await fetch(`${API_BASE_URL}/api/fitness-plans/${id}`, {
      ...getApiOptions(true),
    })
    if (response.ok) {
      const data = await response.json()
      return { plan: data.plan, planType: 'FITNESS' }
    }
  } catch (e) {
    console.log('健身计划不存在')
  }

  return { plan: null, planType: null, error: 'Plan not found' }
}

/**
 * 更新康复计划状态
 */
export async function updateRehabPlanStatus(
  id: string,
  data: { status?: string; currentWeek?: number }
): Promise<{ plan: RehabPlan; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/${id}/status`, {
    method: 'PUT',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ plan: RehabPlan; message: string }>(response)
}

// 管理员功能
/**
 * 获取康复计划模板列表（管理员）
 */
export async function getRehabTemplates(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/admin/templates`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ templates: RehabTemplate[] }>(response)
}

/**
 * 创建康复计划模板（管理员）
 */
export async function createRehabTemplate(data: {
  nameZh: string
  nameEn?: string
  surgeryType: string
  descriptionZh?: string
  descriptionEn?: string
  totalWeeks: number
}): Promise<{ template: RehabTemplate; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/admin/templates`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ template: RehabTemplate; message: string }>(response)
}
