import { useState, useEffect, useCallback } from 'react'
import i18n from '../i18n'
import {
  login as loginApi,
  register as registerApi,
  logout as logoutApi,
  getMe,
  setAuthToken,
  getAuthToken,
  type LoginData,
  type RegisterData,
} from '../lib/api'

interface User {
  id: string
  email: string
  name: string | null
  role: 'ADMIN' | 'USER'
  languagePreference: 'ZH' | 'EN'
}

interface UseAuthReturn {
  user: User | null
  loading: boolean
  error: string | null
  login: (data: LoginData) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  isAuthenticated: boolean
}

// 认证初始化完成标志
let authInitialized = false
let authUser: User | null = null

// 多 Tab 状态同步 - BroadcastChannel
let authChannel: BroadcastChannel | null = null

// 初始化 BroadcastChannel（仅客户端）
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  authChannel = new BroadcastChannel('auth-channel')

  // 监听其他 Tab 的登出事件
  authChannel.onmessage = (event) => {
    if (event.data.type === 'logout') {
      localStorage.removeItem('auth_token')
      authInitialized = false
      authUser = null
      // 触发状态更新事件
      window.dispatchEvent(new Event('auth-logout'))
    }
  }
}

/**
 * 认证 Hook - 管理用户认证状态
 */
export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(() => authUser)
  const [loading, setLoading] = useState(!authInitialized)
  const [error, setError] = useState<string | null>(null)

  // 初始化时检查登录状态
  useEffect(() => {
    // 如果已经初始化过，直接返回
    if (authInitialized) {
      setLoading(false)
      return
    }

    const initAuth = async () => {
      const token = getAuthToken()
      if (token) {
        try {
          const { user } = await getMe()
          setUser(user)
          authUser = user
          // 根据用户语言偏好设置界面语言
          if (user.languagePreference === 'EN') {
            i18n.changeLanguage('en')
          } else if (user.languagePreference === 'ZH') {
            i18n.changeLanguage('zh')
          }
        } catch (err) {
          // 只在 token 过期或无效时清除，网络错误时保留 token
          const errorMessage = err instanceof Error ? err.message : ''
          if (errorMessage.includes('过期') || errorMessage.includes('无效') ||
              errorMessage.includes('Token') || errorMessage.includes('Unauthorized')) {
            logoutApi()
            authUser = null
          } else {
            // 网络错误等其他问题，仍然认为用户已登录
            console.warn('验证用户信息失败，但保留登录状态:', err)
          }
        }
      }
      authInitialized = true
      setLoading(false)
    }

    initAuth()

    // 监听其他 Tab 的登出事件
    const handleLogout = () => {
      setUser(null)
      authUser = null
      authInitialized = false
      setLoading(false)
    }

    window.addEventListener('auth-logout', handleLogout)
    return () => window.removeEventListener('auth-logout', handleLogout)
  }, [])

  // 登录
  const login = useCallback(async (data: LoginData) => {
    setError(null)
    try {
      const { user, token } = await loginApi(data)
      setAuthToken(token)
      setUser(user)
      authUser = user
      authInitialized = true
      // 根据用户语言偏好设置界面语言
      if (user.languagePreference === 'EN') {
        i18n.changeLanguage('en')
      } else if (user.languagePreference === 'ZH') {
        i18n.changeLanguage('zh')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败')
      throw err
    }
  }, [])

  // 注册
  const register = useCallback(async (data: RegisterData) => {
    setError(null)
    try {
      const { user, token } = await registerApi(data)
      setAuthToken(token)
      setUser(user)
      authUser = user
      authInitialized = true
      // 根据用户语言偏好设置界面语言
      if (user.languagePreference === 'EN') {
        i18n.changeLanguage('en')
      } else if (user.languagePreference === 'ZH') {
        i18n.changeLanguage('zh')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '注册失败')
      throw err
    }
  }, [])

  // 登出
  const logout = useCallback(() => {
    logoutApi()
    setUser(null)
    authUser = null
    authInitialized = false
    setError(null)
    // 广播登出事件到其他 Tab
    authChannel?.postMessage({ type: 'logout' })
  }, [])

  // 刷新用户信息
  const refreshUser = useCallback(async () => {
    try {
      const { user } = await getMe()
      setUser(user)
      authUser = user
    } catch (err) {
      logoutApi()
      setUser(null)
      authUser = null
    }
  }, [])

  // 从 user 状态派生认证状态，避免不同步
  const isAuthenticated = !!user

  return {
    user,
    loading,
    error,
    login,
    register,
    logout,
    refreshUser,
    isAuthenticated,
  }
}
