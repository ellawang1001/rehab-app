import { useState, useEffect, useCallback, useRef } from 'react'
import i18n from '../i18n'
import { ApiError, displayError } from '../lib/errors'
import { ENGLISH_ONLY } from '../lib/language-policy'
import {
  login as loginApi,
  register as registerApi,
  logout as logoutApi,
  getMe,
  setAuthToken,
  getAuthToken,
  decodeTokenInfo,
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
let authVerifyInProgress = false

// 多 Tab 状态同步 - BroadcastChannel
let authChannel: BroadcastChannel | null = null

// 初始化 BroadcastChannel（仅客户端）
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  authChannel = new BroadcastChannel('auth-channel')

  // 监听其他 Tab 的登出事件
  authChannel.onmessage = (event) => {
    if (event.data.type === 'logout') {
      // 使用 safeRemoveItem 兼容 Safari 隐私模式
      logoutApi()
      authInitialized = false
      authUser = null
      authVerifyInProgress = false
      // 触发状态更新事件
      window.dispatchEvent(new Event('auth-logout'))
    }
  }
}

/**
 * 认证 Hook - 管理用户认证状态
 * 优化：非阻塞式验证，优先使用 token 解码显示用户信息
 */
export function useAuth(): UseAuthReturn {
  const initAttempted = useRef(false)

  // 优先从 token 解码获取用户信息（非阻塞）
  const [user, setUser] = useState<User | null>(() => {
    if (authUser) return authUser
    const token = getAuthToken()
    if (token) {
      try {
        const decoded = decodeTokenInfo(token)
        // 确保返回正确的 User 类型
        if (decoded && 'id' in decoded && 'languagePreference' in decoded) {
          return decoded as User
        }
      } catch {
        return null
      }
    }
    return null
  })

  // 初始状态设为不阻塞（优化：不等待 API 验证）
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 初始化时后台验证 token（非阻塞）
  useEffect(() => {
    if (authInitialized || initAttempted.current || authVerifyInProgress) {
      return
    }

    initAttempted.current = true
    authVerifyInProgress = true

    const initAuth = async () => {
      const token = getAuthToken()
      if (token) {
        try {
          const { user: serverUser } = await getMe()
          setUser(serverUser)
          authUser = serverUser
          // 根据用户语言偏好设置界面语言
          if (ENGLISH_ONLY || serverUser.languagePreference === 'EN') {
            i18n.changeLanguage('en')
          } else if (serverUser.languagePreference === 'ZH') {
            i18n.changeLanguage('zh')
          }
        } catch (err) {
          // 只在 token 过期或无效时清除，网络错误时保留 token
          const errorMessage = err instanceof Error ? err.message : ''
          if ((err instanceof ApiError && err.status === 401) || errorMessage.includes('过期') || errorMessage.includes('无效') ||
              errorMessage.includes('Token') || errorMessage.includes('Unauthorized')) {
            logoutApi()
            authUser = null
            setUser(null)
          } else {
            // 网络错误等其他问题，保留从 token 解码的用户信息
            console.warn('验证用户信息失败，使用缓存数据:', err)
          }
        }
      }
      authInitialized = true
      authVerifyInProgress = false
      setLoading(false)
    }

    // 后台验证，不阻塞 UI
    initAuth()

    // 监听其他 Tab 的登出事件
    const handleLogout = () => {
      setUser(null)
      authUser = null
      authInitialized = false
      authVerifyInProgress = false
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
      if (ENGLISH_ONLY || user.languagePreference === 'EN') {
        i18n.changeLanguage('en')
      } else if (user.languagePreference === 'ZH') {
        i18n.changeLanguage('zh')
      }
    } catch (err) {
      setError(displayError(err instanceof Error ? err.message : '登录失败'))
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
      if (ENGLISH_ONLY || user.languagePreference === 'EN') {
        i18n.changeLanguage('en')
      } else if (user.languagePreference === 'ZH') {
        i18n.changeLanguage('zh')
      }
    } catch (err) {
      setError(displayError(err instanceof Error ? err.message : '注册失败'))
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
