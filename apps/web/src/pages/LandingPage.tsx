import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import PrivacyModal from '@/components/modals/PrivacyModal'
import TermsModal from '@/components/modals/TermsModal'
import ContactModal from '@/components/modals/ContactModal'
import { BrowserWarningModal } from '@/components/BrowserWarningModal'
import { checkBrowserCompatibility, type CheckResult } from '@/lib/browserCheck'

export default function LandingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { isAuthenticated, loading, user } = useAuth()
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  const [showTermsModal, setShowTermsModal] = useState(false)
  const [showContactModal, setShowContactModal] = useState(false)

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
              <button onClick={() => setShowPrivacyModal(true)} className="hover:text-gray-700 transition-colors">
                {t('landing.privacy')}
              </button>
              <button onClick={() => setShowTermsModal(true)} className="hover:text-gray-700 transition-colors">
                {t('landing.terms')}
              </button>
              <button onClick={() => setShowContactModal(true)} className="hover:text-gray-700 transition-colors">
                {t('landing.contact')}
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="modal-overlay" onClick={() => setShowPrivacyModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-xl font-bold">隐私政策</h3>
              <button onClick={() => setShowPrivacyModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <div className="modal-body">
              <p><strong>1. 信息收集</strong></p>
              <p>我们收集您在使用本应用时主动提供的信息，包括姓名、电子邮件、训练记录、训练数据等，用于为您提供个性化的训练计划。</p>

              <p><strong>2. 信息使用</strong></p>
              <p>我们使用收集的信息来生成训练计划、追踪您的训练进度、发送训练提醒，并持续优化服务质量。</p>

              <p><strong>3. 信息保护</strong></p>
              <p>我们采取严格的安全措施保护您的个人信息，未经授权不会向任何第三方披露。</p>

              <p><strong>4. 用户权利</strong></p>
              <p>您有权访问、更正、删除您的个人信息，也可以随时注销账户。</p>

              <p><strong>5. 政策更新</strong></p>
              <p>我们可能会不时更新本隐私政策，并在页面上发布更新版本。</p>
            </div>
          </div>
        </div>
      )}

      {/* Terms of Service Modal */}
      {showTermsModal && (
        <div className="modal-overlay" onClick={() => setShowTermsModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-xl font-bold">服务条款</h3>
              <button onClick={() => setShowTermsModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <div className="modal-body">
              <p><strong>1. 服务说明</strong></p>
              <p>本应用是一款个人训练记录工具，提供训练计划记录、训练进度追踪、训练提醒等功能，帮助您管理日常训练。</p>

              <p><strong>2. 用户责任</strong></p>
              <p>用户应根据自身情况安排训练强度，注意训练安全。如训练过程中身体出现不适，应立即停止训练。</p>

              <p><strong>3. 免责声明</strong></p>
              <p>因用户未按照指导进行训练或隐瞒健康状况而导致的任何损害，本平台不承担责任。</p>

              <p><strong>4. 知识产权</strong></p>
              <p>本平台所有内容、设计、代码均受版权保护，未经授权不得转载或使用。</p>
            </div>
          </div>
        </div>
      )}

      {/* Contact Modal */}
      {showContactModal && (
        <div className="modal-overlay" onClick={() => setShowContactModal(false)}>
          <div className="modal-content modal-content-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="text-xl font-bold">联系我们</h3>
              <button onClick={() => setShowContactModal(false)} className="text-gray-500 hover:text-gray-700 text-2xl">&times;</button>
            </div>
            <div className="modal-body">
              <div className="flex items-center gap-3">
                <span className="text-xl">📧</span>
                <div>
                  <p className="font-medium">邮箱</p>
                  <p className="text-sm">rehab_admin@163.com</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
