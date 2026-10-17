/**
 * 统一 HTTP 客户端
 * 用于消除 API 文件中的重复代码
 */

import { ApiError } from './errors'
import { API_BASE_URL, getApiOptions, handleApiResponse } from './api-config'

/**
 * HTTP 请求方法
 */
export const http = {
  /**
   * GET 请求
   */
  get: async <T>(url: string, includeAuth = false): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, getApiOptions(includeAuth))
    return handleApiResponse<T>(response)
  },

  /**
   * POST 请求
   */
  post: async <T>(url: string, body?: unknown, includeAuth = false): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      method: 'POST',
      ...getApiOptions(includeAuth),
      body: body ? JSON.stringify(body) : undefined,
    })
    return handleApiResponse<T>(response)
  },

  /**
   * PUT 请求
   */
  put: async <T>(url: string, body?: unknown, includeAuth = false): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      method: 'PUT',
      ...getApiOptions(includeAuth),
      body: body ? JSON.stringify(body) : undefined,
    })
    return handleApiResponse<T>(response)
  },

  /**
   * DELETE 请求
   */
  delete: async <T>(url: string, includeAuth = false): Promise<T> => {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      method: 'DELETE',
      ...getApiOptions(includeAuth),
    })
    return handleApiResponse<T>(response)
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
      headers: token ? {
        Authorization: `Bearer ${token}`,
      } : undefined,
      body: formData,
    })

    const data = await response.json()

    if (!response.ok) {
      throw new ApiError(response.status, data.error || data.message || '', data.error || data.message || '上传失败')
    }

    return data
  },
}
