import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface AiCoachExerciseInfo {
  id: string
  exerciseNameZh: string
  exerciseNameEn: string
  bodyPart: string
}

export interface AiCoachAngleConfig {
  side: 'left' | 'right'
  name: string
  landmarks: string[]
  labelZh: string
}

export interface AiCoachCompensationConfig {
  side?: 'left' | 'right'
  type: string
  watchJoints: string[]
  threshold: number
  tipZh: string
  tipEn: string
}

export interface AiCoachRepDetectionConfig {
  angleName: string
  thresholdMin: number
  thresholdMax: number
  direction: string
  /** 'increasing' (默认): 角度从小到大；'decreasing': 角度从大到小 */
  repDirection?: 'increasing' | 'decreasing'
}

export interface AiCoachConfigResponse {
  configId: string
  exerciseNameZh: string
  exerciseNameEn: string
  bodyPart: string
  targetJoints: string[]
  angleConfig: AiCoachAngleConfig[]
  repDetectionConfig: AiCoachRepDetectionConfig
  compensationConfig: AiCoachCompensationConfig[]
  standardAngle: any[] | null
  tempoConfig: any | null
  weekNumber: number
}

export interface AiCoachSessionData {
  id: string
  configId: string
  exerciseId: string | null
  userPlanId: string | null
  templateId: string | null
  weekNumber: number | null
  startTime: string
  endTime: string
  durationSeconds: number
  totalReps: number
  totalSets: number
  avgScore: number | null
  maxRomAngle: number | null
  targetRomAngle: number | null
  romAchievement: number | null
  voiceCorrectionCount: number
  voiceEnabled: boolean
  compensationEvents: number
  notes: string | null
  createdAt: string
  config?: {
    exerciseNameZh: string
    exerciseNameEn: string
    bodyPart: string
  }
}

export interface AiCoachRomTrendResponse {
  dataPoints: {
    date: string
    maxRom: number
    avgScore: number | null
    reps: number
  }[]
  improvement: number
  improvementPercent: number
  days: number
}

/**
 * 获取可用的 AI 教练动作列表
 */
export async function getAiCoachExercises(bodyPart?: string): Promise<{ exercises: Record<string, AiCoachExerciseInfo[]> }> {
  const params = new URLSearchParams()
  if (bodyPart) params.append('bodyPart', bodyPart)

  const response = await fetch(`${API_BASE_URL}/api/ai-coach/exercises?${params}`, {
    ...getApiOptions(false),
  })
  return handleApiResponse<{ exercises: Record<string, AiCoachExerciseInfo[]> }>(response)
}

/**
 * 获取动作的完整 AI 配置
 */
export async function getAiCoachConfig(params: {
  configId: string
  weekNumber?: number
  templateId?: string
}): Promise<{ config: AiCoachConfigResponse }> {
  const queryParams = new URLSearchParams()
  queryParams.append('configId', params.configId)
  if (params.weekNumber) queryParams.append('weekNumber', String(params.weekNumber))
  if (params.templateId) queryParams.append('templateId', params.templateId)

  const response = await fetch(`${API_BASE_URL}/api/ai-coach/config?${queryParams}`, {
    ...getApiOptions(false),
  })
  const data = await handleApiResponse<any>(response)
  return { config: data }
}

/**
 * 保存训练会话
 */
export async function saveAiCoachSession(data: {
  configId: string
  exerciseId?: string
  userPlanId?: string
  templateId?: string
  weekNumber?: number
  startTime: string
  endTime: string
  durationSeconds: number
  totalReps: number
  totalSets: number
  avgScore?: number | null
  maxRomAngle?: number | null
  targetRomAngle?: number | null
  romAchievement?: number | null
  voiceCorrectionCount: number
  voiceEnabled: boolean
  compensationEvents: number
  notes?: string
}): Promise<{ session: AiCoachSessionData }> {
  const options = getApiOptions(true)
  const response = await fetch(`${API_BASE_URL}/api/ai-coach/sessions`, {
    method: 'POST',
    ...options,
    headers: {
      ...options.headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })
  return handleApiResponse<{ session: AiCoachSessionData }>(response)
}

/**
 * 获取训练历史
 */
export async function getAiCoachSessions(params?: {
  configId?: string
  page?: number
  limit?: number
}): Promise<{ sessions: AiCoachSessionData[]; pagination: any }> {
  const queryParams = new URLSearchParams()
  if (params?.configId) queryParams.append('configId', params.configId)
  if (params?.page) queryParams.append('page', String(params.page))
  if (params?.limit) queryParams.append('limit', String(params.limit))

  const response = await fetch(`${API_BASE_URL}/api/ai-coach/sessions?${queryParams}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<{ sessions: AiCoachSessionData[]; pagination: any }>(response)
}

/**
 * 获取 ROM 趋势
 */
export async function getAiCoachRomTrend(params?: {
  configId?: string
  days?: number
}): Promise<AiCoachRomTrendResponse> {
  const queryParams = new URLSearchParams()
  if (params?.configId) queryParams.append('configId', params.configId)
  if (params?.days) queryParams.append('days', String(params.days))

  const response = await fetch(`${API_BASE_URL}/api/ai-coach/trends/rom?${queryParams}`, {
    ...getApiOptions(true),
  })
  return handleApiResponse<AiCoachRomTrendResponse>(response)
}
