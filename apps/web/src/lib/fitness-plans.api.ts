// 锻炼计划 API 客户端

const API_BASE_URL = import.meta.env.DEV
  ? '' // 开发环境使用相对路径，通过 Vite 代理转发
  : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

function getOptions(includeAuth = false): RequestInit {
  const options: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
  }

  if (includeAuth) {
    const token = localStorage.getItem('auth_token')
    if (token) {
      (options.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
    }
  }

  return options
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || '请求失败')
  }

  return data
}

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
  exercise: {
    id: string
    nameZh: string
    nameEn: string
    type: 'REHAB' | 'FITNESS'
    category: string
    descriptionZh: string
    videoUrl: string | null
    mediaUrl: string | null
  }
}

/**
 * 获取用户的锻炼计划列表
 */
export async function getUserFitnessPlans(): Promise<{ plans: FitnessPlan[] }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans`, {
    ...getOptions(true),
  })
  return handleResponse<{ plans: FitnessPlan[] }>(response)
}

/**
 * 获取单个锻炼计划详情
 */
export async function getUserFitnessPlan(id: string): Promise<{ plan: FitnessPlan }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans/${id}`, {
    ...getOptions(true),
  })
  return handleResponse<{ plan: FitnessPlan }>(response)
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
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ plan: FitnessPlan; message: string }>(response)
}

/**
 * 创建锻炼计划
 */
export async function createFitnessPlan(data: {
  templateId: string
  startDate?: string
}): Promise<{ plan: FitnessPlan; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans/generate`, {
    method: 'POST',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ plan: FitnessPlan; message: string }>(response)
}
