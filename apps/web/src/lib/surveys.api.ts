// Survey API 客户端
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

export interface BaselineSurvey {
  id: string
  userId: string
  userPlanId: string
  createdAt: string
  age: number
  gender: string
  surgeryType: string
  surgeryDate: string
  weeksPostop: number
  city: string
  occupation: string | null
  contact: string | null
  confidenceT0: number
  worryT0: number
  difficultyT0: number
  maxBarrierMulti: string[]
  maxBarrierText: string | null
  weeklyVisits: number
  costPerVisit: number
  insuranceRate: number
  travelTime: number
  transportCost: number
  needLeave: boolean
}

export interface FinalSurvey {
  id: string
  userId: string
  userPlanId: string
  createdAt: string
  vasPainT1: number
  improvementLevel: string
  confidenceT1: number
  worryT1: number
  difficultyT1: number
  confidenceChange: string | null
  worryChange: string | null
  susQ1: number
  susQ2: number
  susQ3: number
  susQ4: number
  susQ5: number
  susQ6: number
  susQ7: number
  susQ8: number
  susQ9: number
  susQ10: number
  susTotal: number | null
  savedVisits: number
  savedTime: number
  savedMoney: number
  withoutApp: string | null
  nps: number
  openBefore: string | null
  openHelpful: string | null
  familyObservation: string | null
  openSuggestion: string | null
  openContinue: string | null
}

export interface SurveyStatus {
  baselineSurvey: BaselineSurvey | null
  finalSurvey: FinalSurvey | null
  hasBaseline: boolean
  hasFinal: boolean
}

export interface BaselineSurveyData {
  userPlanId: string
  age: number
  gender: string
  surgeryType: string
  surgeryDate: string
  weeksPostop: number
  city: string
  occupation?: string
  contact?: string
  confidenceT0: number
  worryT0: number
  difficultyT0: number
  maxBarrierMulti: string[]
  maxBarrierText?: string
  weeklyVisits: number
  costPerVisit: number
  insuranceRate: number
  travelTime: number
  transportCost: number
  needLeave: boolean
}

export interface FinalSurveyData {
  userPlanId: string
  vasPainT1: number
  improvementLevel: string
  confidenceT1: number
  worryT1: number
  difficultyT1: number
  confidenceChange?: string
  worryChange?: string
  susQ1: number
  susQ2: number
  susQ3: number
  susQ4: number
  susQ5: number
  susQ6: number
  susQ7: number
  susQ8: number
  susQ9: number
  susQ10: number
  savedVisits: number
  savedTime: number
  savedMoney: number
  withoutApp?: string
  nps: number
  openBefore?: string
  openHelpful?: string
  familyObservation?: string
  openSuggestion?: string
  openContinue?: string
}

export interface SurveyCompareData {
  baselineSurvey: BaselineSurvey | null
  finalSurvey: FinalSurvey | null
  psychologicalChanges: {
    confidenceChange: number
    worryChange: number
    difficultyChange: number
  } | null
}

/**
 * 获取用户的 Survey 状态
 */
export async function getUserSurveys(userPlanId: string): Promise<SurveyStatus> {
  const url = new URL(`${API_BASE_URL}/api/user/surveys`)
  url.searchParams.set('userPlanId', userPlanId)
  const response = await fetch(url.toString(), getApiOptions(true))
  const data = await handleApiResponse<{ data: SurveyStatus }>(response)
  return data.data
}

/**
 * 创建基线 Survey
 */
export async function createBaselineSurvey(data: BaselineSurveyData): Promise<BaselineSurvey> {
  const response = await fetch(`${API_BASE_URL}/api/user/surveys/baseline`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  const result = await handleApiResponse<{ data: BaselineSurvey }>(response)
  return result.data
}

/**
 * 创建终期 Survey
 */
export async function createFinalSurvey(data: FinalSurveyData): Promise<FinalSurvey> {
  const response = await fetch(`${API_BASE_URL}/api/user/surveys/final`, {
    method: 'POST',
    ...getApiOptions(true),
    body: JSON.stringify(data),
  })
  const result = await handleApiResponse<{ data: FinalSurvey }>(response)
  return result.data
}

/**
 * 获取 Survey 对比数据（基线 vs 终期）
 */
export async function getSurveyCompareData(userPlanId: string): Promise<SurveyCompareData> {
  const url = new URL(`${API_BASE_URL}/api/user/surveys/compare`)
  url.searchParams.set('userPlanId', userPlanId)
  const response = await fetch(url.toString(), getApiOptions(true))
  const data = await handleApiResponse<{ data: SurveyCompareData }>(response)
  return data.data
}
