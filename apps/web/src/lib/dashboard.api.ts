// Dashboard API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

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
  const response = await fetch(`${API_BASE_URL}/api/user/checkins/dashboard/overview`, getApiOptions(true))
  return handleApiResponse<DashboardOverview>(response)
}
