// 用户 API 客户端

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
    ...getOptions(true),
  })
  return handleResponse<{ plans: UserRehabPlan[] }>(response)
}

/**
 * 获取用户的锻炼计划列表
 */
export async function getUserFitnessPlans(): Promise<{ plans: UserFitnessPlan[] }> {
  const response = await fetch(`${API_BASE_URL}/api/fitness-plans`, {
    ...getOptions(true),
  })
  return handleResponse<{ plans: UserFitnessPlan[] }>(response)
}
