// 康复计划 API 客户端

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

export interface RehabPlan {
  id: string
  userId: string
  surgeryId: string | null
  surgeryDate: string | null  // 手术日期（不依赖 Surgery 记录）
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

export interface MatchedPlan {
  surgery: {
    id: string
    surgeryType: string
    surgeryDate: string
  }
  template: RehabTemplate
  daysSinceSurgery: number
}

/**
 * 获取可用的康复计划（基于手术匹配）
 */
export async function getAvailableRehabPlans(): Promise<{ plans: MatchedPlan[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/available`, {
    ...getOptions(true),
  })
  return handleResponse<{ plans: MatchedPlan[] }>(response)
}

/**
 * 生成康复计划（不需要 Surgery 记录，只需手术日期）
 */
export async function generateRehabPlan(data: {
  surgeryDate: string
  templateId: string
}): Promise<{ plan: RehabPlan; message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/generate`, {
    method: 'POST',
    ...getOptions(true),
    body: JSON.stringify(data),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.error || '生成康复计划失败')
  }

  return result
}

/**
 * 获取用户的康复计划列表
 */
export async function getUserRehabPlans(): Promise<{ plans: RehabPlan[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans`, {
    ...getOptions(true),
  })
  return handleResponse<{ plans: RehabPlan[] }>(response)
}

/**
 * 获取单个康复计划详情
 */
export async function getUserRehabPlan(id: string): Promise<{ plan: RehabPlan }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/${id}`, {
    ...getOptions(true),
  })
  return handleResponse<{ plan: RehabPlan }>(response)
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
      ...getOptions(true),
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
      ...getOptions(true),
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
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ plan: RehabPlan; message: string }>(response)
}

// 管理员功能
/**
 * 获取康复计划模板列表（管理员）
 */
export async function getRehabTemplates(): Promise<{ templates: RehabTemplate[] }> {
  const response = await fetch(`${API_BASE_URL}/api/rehab-plans/admin/templates`, {
    ...getOptions(true),
  })
  return handleResponse<{ templates: RehabTemplate[] }>(response)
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
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ template: RehabTemplate; message: string }>(response)
}
