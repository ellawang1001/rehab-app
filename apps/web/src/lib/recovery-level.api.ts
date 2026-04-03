// 康复效果 API 客户端

const API_BASE_URL = import.meta.env.DEV
  ? '' // 开发环境使用相对路径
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

export interface RecoveryLevel {
  id: string
  userId: string
  userRehabPlanId: string
  recoveryLevel: number
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface RecoveryLevelCompare {
  planId: string
  planName: string
  nameZh: string
  nameEn?: string | null
  completedAt: string
  templateRecoveryLevel: number
  userRecoveryLevel: number | null
  difference: number | null
  hasUserInput: boolean
}

export interface RecoveryLevelFormData {
  userRehabPlanId: string
  recoveryLevel: number
  notes?: string
}

export interface ActivePlan {
  planId: string
  planName: string
  nameZh: string
  nameEn?: string | null
  currentWeek: number
  totalWeeks: number
  expectedEndDate: string
}

export interface PendingPlan {
  planId: string
  planName: string
  nameZh: string
  nameEn?: string | null
  completedAt: string
  templateRecoveryLevel: number
}

export interface CompletedWithRecovery {
  planId: string
  planName: string
  nameZh: string
  nameEn?: string | null
  completedAt: string
  totalWeeks: number
  templateRecoveryLevel: number
  userRecoveryLevel: number | null
  difference: number | null
  recoveryGrade: string
  gradeIcon: string
}

export interface RecoveryOverview {
  status: 'NO_PLANS' | 'HAS_ACTIVE' | 'HAS_PENDING' | 'ALL_COMPLETED'
  activePlans: ActivePlan[]
  pendingPlans: PendingPlan[]
  completedWithRecovery: CompletedWithRecovery[]
  stats: {
    totalRecorded: number
    avgDifference: number
  }
}

/**
 * 获取康复效果概览数据
 */
export async function getRecoveryOverview(): Promise<RecoveryOverview> {
  const response = await fetch(`${API_BASE_URL}/api/user/recovery-levels/overview`, getOptions(true))
  return handleResponse<RecoveryOverview>(response)
}

/**
 * 创建/更新恢复程度记录
 */
export async function createOrUpdateRecoveryLevel(data: RecoveryLevelFormData): Promise<{ recoveryLevel: RecoveryLevel; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/recovery-levels`, {
    method: 'POST',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ recoveryLevel: RecoveryLevel; message: string }>(response)
}

/**
 * 删除恢复程度记录
 */
export async function deleteRecoveryLevel(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/recovery-levels/${id}`, {
    method: 'DELETE',
    ...getOptions(true),
  })
  return handleResponse<{ message: string }>(response)
}

/**
 * 获取用户恢复程度对比数据
 */
export async function getRecoveryLevelCompare(): Promise<{ compareData: RecoveryLevelCompare[] }> {
  const response = await fetch(`${API_BASE_URL}/api/user/recovery-levels/compare`, getOptions(true))
  return handleResponse<{ compareData: RecoveryLevelCompare[] }>(response)
}
