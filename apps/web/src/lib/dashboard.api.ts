// Dashboard API 客户端

const API_BASE_URL = import.meta.env.DEV
  ? ''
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

export interface TodayCheckins {
  date: string
  pendingTasks: {
    planId: string
    planType: 'REHAB' | 'FITNESS'
    planName: string
    nameZh: string
    nameEn?: string | null
  }[]
  completedTasks: {
    planId: string
    planType: 'REHAB' | 'FITNESS'
    planName: string
    nameZh: string
    nameEn?: string | null
  }[]
  total: number
}

export interface RecoveryOverview {
  stats: {
    totalRecorded: number
    avgDifference: number
  }
}

export interface DashboardOverview {
  todayCheckins: TodayCheckins
  recoveryOverview: RecoveryOverview
}

/**
 * 获取 Dashboard 概览数据（合并今日打卡和康复效果统计）
 */
export async function getDashboardOverview(): Promise<DashboardOverview> {
  const response = await fetch(`${API_BASE_URL}/api/user/checkins/dashboard/overview`, getOptions(true))
  return handleResponse<DashboardOverview>(response)
}
