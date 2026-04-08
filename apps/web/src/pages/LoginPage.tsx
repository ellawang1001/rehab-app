import { useState, FormEvent, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { getAuthToken } from '../lib/api'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/Card'
import { BrowserWarningModal } from '@/components/BrowserWarningModal'
import { checkBrowserCompatibility, type CheckResult } from '@/lib/browserCheck'

export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { login, user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 浏览器兼容性检测状态
  const [browserCheckResult, setBrowserCheckResult] = useState<{
    pass: boolean
    results: CheckResult[]
    criticalFailures: CheckResult[]
  } | null>(null)

  // 执行浏览器检测
  useEffect(() => {
    const result = checkBrowserCompatibility()
    setBrowserCheckResult(result)
  }, [])

  // 同步检查 token，避免 useAuth 异步初始化延迟
  const token = getAuthToken()

  // 登录后根据角色重定向
  useEffect(() => {
    if (user) {
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
    } else if (token) {
      navigate('/dashboard', { replace: true })
    }
  }, [user, token, navigate])

  // 如果已有 token，不渲染内容
  if (token) {
    return null
  }

  // 浏览器检测加载中
  if (browserCheckResult === null) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-bg">
        <div className="text-lg text-muted-foreground">Loading...</div>
      </div>
    )
  }

  // 浏览器检测失败：Block 用户
  if (!browserCheckResult.pass) {
    return (
      <>
        {/* 背景内容（模糊处理，阻止交互）*/}
        <div className="min-h-screen gradient-bg blur-sm pointer-events-none overflow-hidden">
          {/* Header */}
          <header className="glass border-b sticky top-0 z-50">
            <div className="container mx-auto px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg
                    className="h-8 w-8"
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
                  <h1 className="text-xl font-bold text-primary">{t('app.name')}</h1>
                </div>
              </div>
            </div>
          </header>
        </div>

        {/* 警告弹窗（模态，阻挡视线）*/}
        <BrowserWarningModal
          failures={browserCheckResult.criticalFailures}
          onRetry={() => {
            const result = checkBrowserCompatibility()
            setBrowserCheckResult(result)
          }}
        />
      </>
    )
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
      // 使用 useAuth 的 login 函数，自动设置全局状态
      await login({ email, password })
      // 重定向由 useEffect 处理
    } catch (err) {
      setError(err instanceof Error ? err.message : '登录失败')
    } finally {
      setLoading(false)
    }
  }

  const displayError = error

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg
                className="h-8 w-8"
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
              <h1 className="text-xl font-bold text-primary">{t('app.name')}</h1>
            </div>
          </div>
        </div>
      </header>

      {/* Login Card */}
      <main className="container mx-auto px-4 py-12">
        <Card className="w-full max-w-md mx-auto bg-white border-gray-200 shadow-lg">
          <CardHeader className="space-y-1 pb-4">
            <div className="text-center mb-2">
              <CardTitle className="text-2xl font-bold text-primary">{t('common.login')}</CardTitle>
              <CardDescription className="text-muted-foreground">
                {t('auth.loginSubtitle')}
              </CardDescription>
            </div>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {displayError && (
                <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg">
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
                  className="bg-white"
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
                  className="bg-white"
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col space-y-4 pt-4">
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-md"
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
              <p className="text-sm text-center text-muted-foreground">
                {t('auth.noAccount')}{' '}
                <Link to="/register" className="text-purple-600 hover:text-purple-700 font-medium hover:underline">
                  {t('auth.registerNow')}
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </main>
    </div>
  )
}
