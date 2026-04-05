// 打卡 API 客户端（按天打卡）
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface DailyCheckin {
  id: string
  userId: string
  planId: string
  planType: 'REHAB' | 'FITNESS'
  scheduledDate: string
  checkinDate: string | null
  status: 'COMPLETED' | 'SKIPPED' | 'MISSED'
  notes: string | null
  rating: number | null
  painLevel: number | null
  createdAt: string
}

export interface CheckinStats {
  totalCheckins: number
  completedCheckins: number
  missedCheckins: number
  skippedCheckins: number
  completionRate: number
  streak: number
  longestStreak: number
  weeklyCompletionRates: {
    week: string
    rate: number
  }[]
}

export interface TodayTask {
  planId: string
  planType: 'REHAB' | 'FITNESS'
  planName: string
  nameZh: string
  nameEn?: string | null
}

export interface CheckinFormData {
  planId: string
  planType: 'REHAB' | 'FITNESS'
  scheduledDate: string
  status?: 'COMPLETED' | 'SKIPPED' | 'MISSED'
  notes?: string
  rating?: number
  painLevel?: number
}

/**
 * 获取今日打卡任务（合并待打卡和已完成）
 */
export async function getTodayCheckinsAll(): Promise<{
  date: string
  pendingTasks: TodayTask[]
  completedTasks: TodayTask[]
  total: number
}> {
  const response = await fetch(`${API_BASE_URL}/api/user/checkins/today/all`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ date: string; pendingTasks: TodayTask[]; completedTasks: TodayTask[]; total: number }>(response)
}

/**
 * 获取今日打卡任务
 */
export async function getTodayCheckins(): Promise<{
  date: string
  tasks: TodayTask[]
  total: number
}> {
  const response = await fetch(`${API_BASE_URL}/api/user/checkins/today`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ date: string; tasks: TodayTask[]; total: number }>(response)
}

/**
 * 获取今日已完成打卡的计划
 */
export async function getTodayCompletedCheckins(): Promise<{
  date: string
  tasks: TodayTask[]
  total: number
}> {
  const response = await fetch(`${API_BASE_URL}/api/user/checkins/today/completed`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ date: string; tasks: TodayTask[]; total: number }>(response)
}

/**
 * 获取打卡统计
 */
export async function getCheckinStats(params?: {
  startDate?: string
  endDate?: string
  planId?: string
  planType?: 'REHAB' | 'FITNESS'
}): Promise<{ stats: CheckinStats }> {
  const queryParams = new URLSearchParams()
  if (params?.startDate) queryParams.append('startDate', params.startDate)
  if (params?.endDate) queryParams.append('endDate', params.endDate)
  if (params?.planId) queryParams.append('planId', params.planId)
  if (params?.planType) queryParams.append('planType', params.planType)

  const response = await fetch(
    `${API_BASE_URL}/api/user/checkins/stats?${queryParams}`,
    {
      ...getApiOptions(true),
    }
  )
  return handleApiResponse<{ stats: CheckinStats }>(response)
}

/**
 * 获取打卡列表
 */
export async function getUserCheckins(params?: {
  planId?: string
  startDate?: string
  endDate?: string
}): Promise<{ checkins: DailyCheckin[] }> {
  const queryParams = new URLSearchParams()
  if (params?.planId) queryParams.append('planId', params.planId)
  if (params?.startDate) queryParams.append('startDate', params.startDate)
  if (params?.endDate) queryParams.append('endDate', params.endDate)

  const response = await fetch(
    `${API_BASE_URL}/api/user/checkins?${queryParams}`,
    {
      ...getApiOptions(true),
    }
  )
  return handleApiResponse<{ checkins: DailyCheckin[] }>(response)
}

/**
 * 创建打卡记录（按天）
 */
export async function createCheckin(data: CheckinFormData): Promise<{ checkin: DailyCheckin; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/checkins`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ checkin: DailyCheckin; message: string }>(response)
}

/**
 * 更新打卡记录
 */
export async function updateCheckin(
  id: string,
  data: Partial<CheckinFormData>
): Promise<{ checkin: DailyCheckin; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/checkins/${id}`, {
    method: 'PUT',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ checkin: DailyCheckin; message: string }>(response)
}

/**
 * 删除打卡记录
 */
export async function deleteCheckin(id: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/user/checkins/${id}`, {
    method: 'DELETE',
    ...getApiOptions(true),
  })
  return handleApiResponse<{ message: string }>(response)
}

/**
 * 获取某个计划的打卡状态
 */
export async function getPlanCheckins(planId: string): Promise<{ checkins: Record<string, string> }> {
  const response = await fetch(`${API_BASE_URL}/api/user/checkins/plan/${planId}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ checkins: Record<string, string> }>(response)
}
