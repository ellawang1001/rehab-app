import { displayError } from '@/lib/errors'
import { useState, FormEvent, useEffect } from 'react'
import { Logo } from '@/components/ui/Logo'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../hooks/useAuth'
import { getAuthToken } from '../lib/api'
import { BrowserWarningModal } from '@/components/BrowserWarningModal'
import { checkBrowserCompatibility, type CheckResult } from '@/lib/browserCheck'

export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { login, user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [browserCheckResult, setBrowserCheckResult] = useState<{
    pass: boolean
    results: CheckResult[]
    criticalFailures: CheckResult[]
  } | null>(null)

  useEffect(() => {
    setBrowserCheckResult(checkBrowserCompatibility())
  }, [])

  const token = getAuthToken()

  useEffect(() => {
    if (user) {
      navigate(user.role === 'ADMIN' ? '/admin/dashboard' : '/library', { replace: true })
    } else if (token) {
      navigate('/dashboard', { replace: true })
    }
  }, [user, token, navigate])

  if (token) return null

  if (browserCheckResult === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F6F3]">
        <div className="text-sm text-gray-400">{t('common.loading')}</div>
      </div>
    )
  }

  if (!browserCheckResult.pass) {
    return (
      <BrowserWarningModal
        failures={browserCheckResult.criticalFailures}
        onRetry={() => setBrowserCheckResult(checkBrowserCompatibility())}
      />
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
      await login({ email, password })
    } catch (err) {
      setError(err instanceof Error ? displayError(err.message) : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6F3] px-4">
      <div className="flex flex-1 flex-col items-center justify-center py-10">
        {/* 品牌 */}
        <div className="mb-6 flex flex-col items-center gap-2">
          <Logo className="h-12 w-12" />
          <span className="text-lg font-bold text-[#34322E]">{t('app.name')}</span>
        </div>

        {/* 登录卡 */}
        <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-soft">
          <h1 className="mb-1 text-2xl font-bold text-[#34322E]">{t('common.login')}</h1>
          <p className="mb-5 text-sm text-gray-500">{t('auth.loginSubtitle')}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</div>
            )}
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gray-700">
                {t('common.email')}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="your@email.com"
                disabled={loading}
                required
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gray-700">
                {t('common.password')}
              </label>
              <input
                id="password"
                name="password"
                type="password"
                placeholder="••••••••"
                disabled={loading}
                required
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-md transition-opacity disabled:opacity-60"
            >
              {loading ? t('common.loading') : t('common.login')}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-gray-500">
            {t('auth.noAccount')}{' '}
            <Link to="/register" className="font-semibold text-blue-600">
              {t('auth.registerNow')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
