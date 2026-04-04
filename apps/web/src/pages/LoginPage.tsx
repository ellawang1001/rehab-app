import { useState, FormEvent, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { login as loginApi, getAuthToken } from '../lib/api'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card'

export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 同步检查 token，避免 useAuth 异步初始化延迟
  const token = getAuthToken()
  useEffect(() => {
    if (token) {
      navigate('/dashboard', { replace: true })
      return
    }
  }, [token, navigate])

  // 如果已有 token，不渲染内容
  if (token) {
    return null
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)

    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    if (!email || !password) {
      setError(t('auth.emailAndPasswordRequired'))
      return
    }

    setLoading(true)
    try {
      // loginApi 直接返回 user 和 token，包含 role 信息
      const { user, token } = await loginApi({ email, password })

      // 设置 token
      localStorage.setItem('auth_token', token)

      // 确保 localStorage 写入完成（移动端兼容）
      // 移动浏览器 localStorage 写入可能有延迟
      await new Promise(resolve => setTimeout(resolve, 50))

      // 验证 token 已成功写入
      const verifyToken = localStorage.getItem('auth_token')
      if (verifyToken !== token) {
        throw new Error('Token 写入失败，请重试')
      }

      // 根据用户角色重定向
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败')
    } finally {
      setLoading(false)
    }
  }

  const displayError = error

  return (
    <div className="min-h-screen flex items-center justify-center gradient-bg px-4 py-12">
      <Card className="w-full max-w-md bg-white/90 backdrop-blur shadow-xl slide-up">
        <CardHeader className="space-y-1 pb-4">
          <div className="text-center mb-2 relative">
            <svg
              className="h-16 w-16 mx-auto mb-2"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
            </svg>
            <CardTitle className="text-3xl font-bold text-primary">{t('app.name')}</CardTitle>
            <CardDescription className="text-base">
              {t('auth.loginSubtitle')}
            </CardDescription>
          </div>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {displayError && (
              <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg animate-in fade-in slide-in-from-top-2 duration-200">
                {displayError}
              </div>
            )}
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium text-gray-700">
                {t('common.email')}
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="your@email.com"
                disabled={loading}
                required
                onInvalid={(e) => {
                  e.currentTarget.setCustomValidity('')
                  if (!e.currentTarget.value) {
                    e.currentTarget.setCustomValidity(t('auth.emailAndPasswordRequired'))
                  } else if (e.currentTarget.validity.typeMismatch) {
                    e.currentTarget.setCustomValidity(t('auth.invalidEmailFormat'))
                  }
                }}
                onChange={(e) => {
                  e.currentTarget.setCustomValidity('')
                }}
                className="bg-white/80"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-medium text-gray-700">
                {t('common.password')}
              </label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                disabled={loading}
                required
                onInvalid={(e) => {
                  e.currentTarget.setCustomValidity('')
                  if (!e.currentTarget.value) {
                    e.currentTarget.setCustomValidity(t('auth.emailAndPasswordRequired'))
                  }
                }}
                onChange={(e) => {
                  if (e.currentTarget.value) {
                    e.currentTarget.setCustomValidity('')
                  }
                }}
                className="bg-white/80"
              />
            </div>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 pt-4">
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-700 text-white shadow-lg transition-all duration-150"
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin">⏳</span> {t('common.loading')}
                </span>
              ) : (
                t('common.login')
              )}
            </Button>
            <p className="text-sm text-center text-gray-600">
              {t('auth.noAccount')}{' '}
              <Link to="/register" className="text-purple-600 hover:text-purple-700 font-medium hover:underline">
                {t('auth.registerNow')}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
