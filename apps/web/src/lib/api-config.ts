/**
 * API 基础 URL 配置
 *
 * 开发环境：使用环境变量 VITE_API_URL（默认 http://localhost:3000）或通过 Vite 代理
 * 生产环境：始终使用 Railway API 地址
 *
 * 注意：优先使用环境变量，避免部署平台配置错误
 */
export const API_BASE_URL = import.meta.env.DEV
  ? (import.meta.env.VITE_API_URL || '')
  : 'https://rehab-app-production.up.railway.app'

/**
 * 获取通用请求选项
 * @param includeAuth 是否包含认证 token
 */
export function getApiOptions(includeAuth = false): RequestInit {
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

/**
 * 处理 API 响应
 */
export async function handleApiResponse<T>(response: Response): Promise<T> {
  const data = await response.json()

  if (!response.ok) {
    const error = new Error(data.message || data.error || '请求失败') as any
    error.error = data.error
    error.errorCode = data.error
    error.message = data.message
    throw error
  }

  return data
}
