import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { BrowserWarningModal } from '@/components/BrowserWarningModal'
import { checkBrowserCompatibility, type CheckResult } from '@/lib/browserCheck'
import { API_BASE_URL } from '@/lib/api-config'

// 公开英文法务页（后端根路径 /privacy /terms）
const LEGAL_BASE = API_BASE_URL || 'https://rehab-app-production.up.railway.app'

export default function LandingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isAuthenticated, loading, user } = useAuth()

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

  // 认证检查与重定向
  useEffect(() => {
    if (!loading && isAuthenticated) {
      if (user?.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
      } else {
        navigate('/dashboard', { replace: true })
      }
      return
    }
  }, [isAuthenticated, loading, user, navigate])

  // Loading 状态（包括浏览器检测）
  if (loading || browserCheckResult === null) {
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
                <LanguageSwitcher />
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
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-12 flex flex-col min-h-[60vh]">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-primary mb-4">
            {t('landing.welcome')}
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            {t('landing.tagline')}
          </p>

          <div className="flex gap-4 justify-center">
            <Link to="/login">
              <Button className="bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white shadow-md">
                {t('common.login')}
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="outline">
                {t('common.register')}
              </Button>
            </Link>
          </div>
        </div>

        {/* 特性卡片 - Footer 上方 */}
        <div className="grid grid-cols-3 gap-12 max-w-2xl mx-auto mt-auto mb-0 pt-8">
          <div className="text-center">
            <span className="text-sm">📋</span>
            <p className="text-xs text-muted-foreground mt-1">{t('exercises.title')}</p>
          </div>
          <div className="text-center">
            <span className="text-sm">📊</span>
            <p className="text-xs text-muted-foreground mt-1">{t('recovery.title')}</p>
          </div>
          <div className="text-center">
            <span className="text-sm">🔔</span>
            <p className="text-xs text-muted-foreground mt-1">{t('profile.notificationSettings')}</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-auto py-6">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-gray-500">
              © 2026 {t('app.name')}. All rights reserved.
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm text-gray-500">
              <a href={`${LEGAL_BASE}/privacy`} target="_blank" rel="noopener noreferrer" className="hover:text-gray-700 transition-colors">
                {t('landing.privacy')}
              </a>
              <a href={`${LEGAL_BASE}/terms`} target="_blank" rel="noopener noreferrer" className="hover:text-gray-700 transition-colors">
                {t('landing.terms')}
              </a>
              <a href="mailto:legal@gymlog.cn" className="hover:text-gray-700 transition-colors">
                {t('landing.contact')}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
