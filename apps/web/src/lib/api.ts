// API 客户端配置
// API_BASE_URL 统一从 api-config 取（按 build mode 区分区域：
// production.cn → api.gymlog.cn；overseas/默认未注入 VITE_API_URL → 回退 Railway）。
// 之前这里硬编码 Railway，导致中国版 auth（注册/登录/删账号）也打到国际库。
import { API_BASE_URL } from './api-config'

// 请求超时时间（毫秒）
const REQUEST_TIMEOUT = 10000 // 10 秒

// 通用请求选项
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

// 带超时的 fetch 封装
async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = REQUEST_TIMEOUT
): Promise<Response> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    })
    return response
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('请求超时，请检查网络连接')
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

// 带重试的 fetch 封装（弱网环境）
async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = REQUEST_TIMEOUT,
  maxRetries: number = 2
): Promise<Response> {
  let lastError: Error | null = null

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // 首次尝试不延迟，重试时指数退避
      if (attempt > 0) {
        const delay = Math.pow(2, attempt - 1) * 500 // 500ms, 1000ms
        await new Promise(resolve => setTimeout(resolve, delay))
      }

      const response = await fetchWithTimeout(url, options, timeoutMs)
      return response
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('请求失败')

      // 如果是 AbortError（超时），继续重试
      // 如果是网络错误，继续重试
      // 如果是 4xx/5xx 错误，不重试
      if (lastError.name === 'AbortError' || lastError.message.includes('网络') || attempt === maxRetries) {
        continue
      }
    }
  }

  throw lastError
}

// 通用错误处理
async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json()

  if (!response.ok) {
    // 翻译后端返回的中文错误消息
    const errorMessages: Record<string, string> = {
      // 认证相关
      '邮箱和密码是必填项': 'Email and password are required',
      '邮箱格式不正确': 'Invalid email format',
      '密码长度至少为 5 位': 'Password must be at least 5 characters',
      '该邮箱已被注册': 'This email is already registered',
      '邮箱或密码错误': 'Invalid email or password',
      '未授权': 'Unauthorized',
      '用户不存在': 'User not found',
      // 删除账号
      '请输入密码以确认删除': 'Please enter your password to confirm deletion',
      '密码错误': 'Incorrect password',
      '管理员账号不能自助删除': 'Administrator accounts cannot be self-deleted',
      // 必填字段验证
      '缺少必填字段': 'Missing required fields',
      '模板 ID 是必填项': 'Template ID is required',
      '恢复类型和起始日是必填项': 'Recovery type and start date are required',
      '记录日期是必填项': 'Record date is required',
      '动作 ID、开始周数和结束周数是必填项': 'Exercise ID, start week and end week are required',
      '中文标题是必填项': 'Chinese title is required',
      '恢复起始日和模板 ID 是必填项': 'Recovery start date and template ID are required',
      '请指定要删除的动作 ID': 'Please specify the exercise ID to delete',
      '这不是一个健身计划模板': 'This is not a fitness plan template',
      // 数值验证
      '开始周数不能大于结束周数': 'Start week cannot be greater than end week',
      '周数必须在 0-52 之间': 'Weeks must be between 0-52',
      // 业务逻辑
      '只能为已完成的康复计划输入恢复程度': 'Recovery level can only be entered for completed rehab plans',
      // 限流
      '请求过于频繁，请稍后再试': 'Too many requests, please try again later',
      // 文件上传
      '请选择要上传的图片': 'Please select an image to upload',
      '只允许上传图片文件（jpg/png/webp/gif）': 'Only image files are allowed (jpg/png/webp/gif)',
      '文件大小超过限制': 'File size exceeds the limit',
      '上传失败': 'Upload failed',
      '批量上传失败': 'Batch upload failed',
      // 通用错误
      '服务器错误': 'Server error',
      '请求失败': 'Request failed',
    }
    const errorMsg = data.error || '请求失败'
    const translatedError = errorMessages[errorMsg] || errorMsg
    throw new Error(translatedError)
  }

  return data
}

// ============================================
// 认证相关 API
// ============================================

export interface RegisterData {
  email: string
  password: string
  name?: string
  language?: 'ZH' | 'EN'
}

export interface LoginData {
  email: string
  password: string
}

export interface AuthResponse {
  user: {
    id: string
    email: string
    name: string | null
    role: 'ADMIN' | 'USER'
    languagePreference: 'ZH' | 'EN'
    createdAt: string
    lastLoginAt?: string
  }
  token: string
}

/**
 * 用户注册
 */
export async function register(data: RegisterData): Promise<AuthResponse> {
  const response = await fetchWithRetry(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    ...getOptions(),
    body: JSON.stringify(data),
  })
  return handleResponse<AuthResponse>(response)
}

/**
 * 用户登录
 */
export async function login(data: LoginData): Promise<AuthResponse> {
  const response = await fetchWithRetry(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    ...getOptions(),
    body: JSON.stringify(data),
  })
  return handleResponse<AuthResponse>(response)
}

/**
 * 忘记密码：请求发送重置验证码
 */
export async function forgotPassword(email: string): Promise<{ message: string }> {
  const response = await fetchWithRetry(`${API_BASE_URL}/api/auth/forgot-password`, {
    method: 'POST',
    ...getOptions(),
    body: JSON.stringify({ email }),
  })
  return handleResponse<{ message: string }>(response)
}

/**
 * 重置密码：用验证码设置新密码（成功返回 token 自动登录）
 */
export async function resetPassword(data: { email: string; code: string; newPassword: string }): Promise<AuthResponse> {
  const response = await fetchWithRetry(`${API_BASE_URL}/api/auth/reset-password`, {
    method: 'POST',
    ...getOptions(),
    body: JSON.stringify(data),
  })
  return handleResponse<AuthResponse>(response)
}

/**
 * 用户登出
 */
export function logout(): void {
  safeRemoveItem('auth_token')
  // 清除 React Query 缓存，避免切换用户时数据混淆
  safeRemoveItem('rehab-app-query-cache')
}

/**
 * 获取当前用户信息
 */
export async function getMe(): Promise<{ user: AuthResponse['user'] }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    ...getOptions(true),
  })
  return handleResponse<{ user: AuthResponse['user'] }>(response)
}

/**
 * 更新用户信息
 */
export async function updateProfile(data: {
  name?: string
  languagePreference?: 'ZH' | 'EN'
}): Promise<{ user: AuthResponse['user'] }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
    method: 'PUT',
    ...getOptions(true),
    body: JSON.stringify(data),
  })
  return handleResponse<{ user: AuthResponse['user'] }>(response)
}

/**
 * 删除账号（不可恢复）
 */
export async function deleteAccount(password: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/account`, {
    method: 'DELETE',
    ...getOptions(true),
    body: JSON.stringify({ password }),
  })
  return handleResponse<{ message: string }>(response)
}

// ============================================
// 工具函数
// ============================================

/**
 * 安全的 localStorage 获取（兼容 Safari 隐私模式）
 */
function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch (e) {
    // Safari 隐私模式下 localStorage 不可用
    console.warn('[Safari Debug] localStorage.getItem failed:', e)
    return null
  }
}

/**
 * 安全的 localStorage 设置（兼容 Safari 隐私模式）
 */
function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch (e) {
    // Safari 隐私模式下 localStorage 不可用
    console.warn('[Safari Debug] localStorage.setItem failed:', e)
  }
}

/**
 * 安全的 localStorage 删除（兼容 Safari 隐私模式）
 */
function safeRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(key)
  } catch (e) {
    console.warn('[Safari Debug] localStorage.removeItem failed:', e)
  }
}

/**
 * 设置认证令牌
 */
export function setAuthToken(token: string): void {
  safeSetItem('auth_token', token)
}

/**
 * 获取认证令牌
 */
export function getAuthToken(): string | null {
  return safeGetItem('auth_token')
}

/**
 * 检查是否已登录
 */
export function isAuthenticated(): boolean {
  return !!getAuthToken()
}

/**
 * Token 刷新阈值（提前 1 天刷新）
 */
const REFRESH_THRESHOLD = 24 * 60 * 60 * 1000

/**
 * 检查 token 是否需要刷新
 */
export function shouldRefreshToken(token: string): boolean {
  try {
    // JWT payload 格式：header.payload.signature
    const parts = token.split('.')
    if (parts.length !== 3) return false

    // 解码 payload
    const payload = JSON.parse(atob(parts[1]))
    const expiresAt = payload.exp * 1000 // 转为毫秒
    const now = Date.now()

    // 距离过期时间小于阈值，需要刷新
    return expiresAt - now < REFRESH_THRESHOLD
  } catch {
    return false
  }
}

/**
 * 刷新 Token
 */
export async function refreshToken(): Promise<string | null> {
  const token = getAuthToken()
  if (!token) return null

  // 检查是否需要刷新
  if (!shouldRefreshToken(token)) {
    return token
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })

    if (!response.ok) {
      return null
    }

    const data = await response.json()
    if (data.token) {
      setAuthToken(data.token)
      return data.token
    }

    return null
  } catch {
    return null
  }
}

/**
 * 从 JWT token 中解码用户信息（不验证签名，仅用于显示）
 */
export function decodeTokenInfo(token: string): { email?: string; name?: string; role?: string; userId?: string } | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const decoded = JSON.parse(atob(payload))
    return {
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
      userId: decoded.userId
    }
  } catch {
    return null
  }
}

export { API_BASE_URL }
