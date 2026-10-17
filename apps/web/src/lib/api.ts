import { resetUserCache } from './query-client'
// API 客户端配置
// API_BASE_URL 统一从 api-config 取（按 build mode 区分区域：
// production.cn → api.gymlog.cn；overseas/默认未注入 VITE_API_URL → 回退 Railway）。
// 之前这里硬编码 Railway，导致中国版 auth（注册/登录/删账号）也打到国际库。
import { API_BASE_URL } from './api-config'
import { ApiError, displayError, translateLegacyError } from './errors'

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
      throw new Error(displayError('请求超时，请检查网络连接', 'Request timed out. Please check your connection.'))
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

    const errorMsg = data.error || '请求失败'
    throw new ApiError(response.status, errorMsg, translateLegacyError(errorMsg))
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
  resetUserCache()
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
  if (getAuthToken() !== token) resetUserCache()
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
