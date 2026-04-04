// API 客户端配置
const API_BASE_URL = import.meta.env.DEV
  ? '' // 开发环境使用相对路径，通过 Vite 代理转发
  : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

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

// 通用错误处理
async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json()

  if (!response.ok) {
    // 翻译后端返回的中文错误消息
    const errorMessages: Record<string, string> = {
      '邮箱和密码是必填项': 'Email and password are required',
      '邮箱格式不正确': 'Invalid email format',
      '密码长度至少为 8 位': 'Password must be at least 8 characters',
      '该邮箱已被注册': 'This email is already registered',
      '邮箱或密码错误': 'Invalid email or password',
      '未授权': 'Unauthorized',
      '用户不存在': 'User not found',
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
  const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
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
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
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
  localStorage.removeItem('auth_token')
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

// ============================================
// 工具函数
// ============================================

/**
 * 设置认证令牌
 */
export function setAuthToken(token: string): void {
  localStorage.setItem('auth_token', token)
}

/**
 * 获取认证令牌
 */
export function getAuthToken(): string | null {
  return localStorage.getItem('auth_token')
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

export { API_BASE_URL }
