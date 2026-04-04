/**
 * 统一 HTTP 客户端
 * 用于消除 API 文件中的重复代码
 */

const API_BASE_URL = import.meta.env.DEV
  ? '' // 开发环境使用相对路径，通过 Vite 代理转发
  : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

/**
 * 获取请求选项
 */
function getRequestOptions(includeAuth = false, extraHeaders?: Record<string, string>): RequestInit {
  const options: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...extraHeaders,
    },
  }

  if (includeAuth) {
    const token = localStorage.getItem('auth_token')
    if (token) {
      ;(options.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
    }
  }

  return options
}

/**
 * 处理响应
 */
async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || data.message || '请求失败')
  }

  return data
}

/**
 * HTTP 请求方法
 */
export const http = {
  /**
   * GET 请求
   */
  get: async <T>(url: string, includeAuth = false): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, getRequestOptions(includeAuth))
    return handleResponse<T>(response)
  },

  /**
   * POST 请求
   */
  post: async <T>(url: string, body?: unknown, includeAuth = false): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      method: 'POST',
      ...getRequestOptions(includeAuth),
      body: body ? JSON.stringify(body) : undefined,
    })
    return handleResponse<T>(response)
  },

  /**
   * PUT 请求
   */
  put: async <T>(url: string, body?: unknown, includeAuth = false): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      method: 'PUT',
      ...getRequestOptions(includeAuth),
      body: body ? JSON.stringify(body) : undefined,
    })
    return handleResponse<T>(response)
  },

  /**
   * DELETE 请求
   */
  delete: async <T>(url: string, includeAuth = false): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      method: 'DELETE',
      ...getRequestOptions(includeAuth),
    })
    return handleResponse<T>(response)
  },

  /**
   * 上传图片
   */
  uploadImage: async (file: File): Promise<{ url: string; public_id: string; secure_url: string; message: string }> => {
    const formData = new FormData()
    formData.append('file', file)

    const token = localStorage.getItem('auth_token')
    const response = await fetch(`${API_BASE_URL}/api/upload/image`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || data.message || '上传失败')
    }

    return data
  },
}

// 导出工具函数供现有 API 文件使用
export { getRequestOptions, handleResponse, API_BASE_URL }
