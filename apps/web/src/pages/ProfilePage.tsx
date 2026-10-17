import { displayError } from '@/lib/errors'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Settings,
  ClipboardList,
  BarChart3,
  Bot,
  Bell,
  ChevronRight,
  LogOut,
  Trash2,
  X,
  Shield,
  FileText,
  Mail,
} from 'lucide-react'
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher'
import { ENGLISH_ONLY } from '@/lib/language-policy'
import { useUserProfile } from '@/hooks/useUserProfile'
import { useAuth } from '@/hooks/useAuth'
import { getAuthToken, decodeTokenInfo, deleteAccount, forgotPassword, resetPassword } from '@/lib/api'

// 隐私/条款在 App 内打开（见 /legal/:doc 路由）；联系走 mailto
const CONTACT_EMAIL = 'legal@gymlog.cn'

interface HubItem {
  to: string
  labelKey: string
  icon: typeof ClipboardList
  iconClass: string
}

const HUB_ITEMS: HubItem[] = [
  { to: '/my-plans', labelKey: 'nav.myPlans', icon: ClipboardList, iconClass: 'from-blue-400 to-blue-500' },
  { to: '/checkins/stats', labelKey: 'dashboard.checkinStats', icon: BarChart3, iconClass: 'from-cyan-400 to-cyan-500' },
  { to: '/ai-coach', labelKey: 'dashboard.aiCoach', icon: Bot, iconClass: 'from-amber-400 to-yellow-500' },
]

export default function ProfilePage() {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')
  const navigate = useNavigate()
  const { logout, isAuthenticated, login, register } = useAuth()
  const { data: user } = useUserProfile()

  const token = getAuthToken()
  const tokenInfo = token ? decodeTokenInfo(token) : null
  const displayUser = user || {
    email: tokenInfo?.email || '',
    name: tokenInfo?.name,
  }
  const username = displayUser.name || displayUser.email?.split('@')[0] || t('common.nickname')

  const [showSettings, setShowSettings] = useState(false)
  const [showDelete, setShowDelete] = useState(false)
  const [delPassword, setDelPassword] = useState('')
  const [delError, setDelError] = useState('')
  const [deleting, setDeleting] = useState(false)

  // 未登录时「我的」页内嵌登录/注册表单（成功后原地切到已登录态，无需跳转）
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot' | 'reset'>('login')
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [regName, setRegName] = useState('')
  const [regConfirm, setRegConfirm] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [resetNewPassword, setResetNewPassword] = useState('')
  const [resetConfirm, setResetConfirm] = useState('')
  const [loginError, setLoginError] = useState('')
  const [authInfo, setAuthInfo] = useState('')
  const [loggingIn, setLoggingIn] = useState(false)

  const switchAuthMode = (mode: 'login' | 'register' | 'forgot' | 'reset') => {
    setAuthMode(mode)
    setLoginError('')
    setAuthInfo('')
  }

  // 忘记密码：发送验证码
  const handleForgotSend = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    setAuthInfo('')
    if (!loginEmail) {
      setLoginError(isZh ? '请输入邮箱' : 'Please enter your email')
      return
    }
    setLoggingIn(true)
    try {
      await forgotPassword(loginEmail)
      setAuthMode('reset')
      setAuthInfo(isZh ? `验证码已发送至 ${loginEmail}，15 分钟内有效` : `A code was sent to ${loginEmail} (valid 15 min)`)
    } catch (err) {
      setLoginError(err instanceof Error ? displayError(err.message) : isZh ? '发送失败' : 'Failed to send')
    } finally {
      setLoggingIn(false)
    }
  }

  // 重置密码：校验验证码 + 设新密码 → 自动登录
  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    if (!resetCode || !resetNewPassword) {
      setLoginError(isZh ? '请输入验证码和新密码' : 'Please enter the code and new password')
      return
    }
    if (resetNewPassword.length < 5) {
      setLoginError(isZh ? '密码至少 5 位' : 'Password must be at least 5 characters')
      return
    }
    if (resetNewPassword !== resetConfirm) {
      setLoginError(isZh ? '两次输入的密码不一致' : 'Passwords do not match')
      return
    }
    setLoggingIn(true)
    try {
      await resetPassword({ email: loginEmail, code: resetCode, newPassword: resetNewPassword })
      // 重置成功后用新密码自动登录（走 useAuth 设置登录态）
      await login({ email: loginEmail, password: resetNewPassword })
    } catch (err) {
      setLoginError(err instanceof Error ? displayError(err.message) : isZh ? '重置失败' : 'Reset failed')
      setLoggingIn(false)
    }
  }

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    if (!loginEmail || !loginPassword) {
      setLoginError(isZh ? '请输入邮箱和密码' : 'Please enter email and password')
      return
    }
    setLoggingIn(true)
    try {
      await login({ email: loginEmail, password: loginPassword })
      // isAuthenticated 变 true，本页自动切换到已登录视图
    } catch (err) {
      setLoginError(err instanceof Error ? displayError(err.message) : isZh ? '登录失败' : 'Login failed')
      setLoggingIn(false)
    }
  }

  const handleInlineRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginError('')
    if (!loginEmail || !loginPassword) {
      setLoginError(isZh ? '请输入邮箱和密码' : 'Please enter email and password')
      return
    }
    if (loginPassword.length < 5) {
      setLoginError(isZh ? '密码至少 5 位' : 'Password must be at least 5 characters')
      return
    }
    if (loginPassword !== regConfirm) {
      setLoginError(isZh ? '两次输入的密码不一致' : 'Passwords do not match')
      return
    }
    setLoggingIn(true)
    try {
      await register({
        email: loginEmail,
        password: loginPassword,
        name: regName || undefined,
        language: ENGLISH_ONLY || i18n.language === 'en' ? 'EN' : 'ZH',
      })
      // isAuthenticated 变 true，本页自动切换到已登录视图
    } catch (err) {
      setLoginError(err instanceof Error ? displayError(err.message) : isZh ? '注册失败' : 'Registration failed')
      setLoggingIn(false)
    }
  }

  const handleLogout = () => {
    logout()
    window.location.href = '/profile'
  }

  const handleDelete = async () => {
    if (!delPassword) {
      setDelError(isZh ? '请输入密码' : 'Please enter your password')
      return
    }
    setDeleting(true)
    setDelError('')
    try {
      await deleteAccount(delPassword)
      logout()
      window.location.href = '/profile'
    } catch (e: any) {
      setDelError(displayError(e?.message, isZh ? '删除失败' : 'Failed to delete'))
      setDeleting(false)
    }
  }

  return (
    <div className="pt-safe-page px-4 pb-2 fade-in">
      {/* 头部：头像 + 登录/用户名 ··· 注册 + 设置 */}
      <div className="mb-7 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/favicon-192.png" alt="" className="h-12 w-12 rounded-2xl shadow-sm" draggable={false} />
          {isAuthenticated ? (
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-[#34322E]">{username}</p>
              <p className="truncate text-xs text-gray-400">{displayUser.email}</p>
            </div>
          ) : (
            <p className="text-lg font-bold text-[#34322E]">
              {authMode === 'login'
                ? isZh ? '登录' : 'Log in'
                : authMode === 'register'
                  ? isZh ? '注册' : 'Sign up'
                  : isZh ? '找回密码' : 'Reset password'}
            </p>
          )}
        </div>

        <div className="flex items-center gap-5">
          <button
            onClick={() => setShowSettings(true)}
            className="flex flex-col items-center gap-0.5 text-gray-500 transition-transform active:scale-95"
          >
            <Settings className="h-6 w-6" />
            <span className="text-[11px]">{isZh ? '设置' : 'Settings'}</span>
          </button>
        </div>
      </div>

      {/* 功能入口（登录后）/ 登录引导卡（未登录） */}
      {isAuthenticated ? (
        <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white shadow-soft">
          {HUB_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-3 px-4 py-3.5 transition-colors active:bg-gray-50"
              >
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${item.iconClass} text-white shadow-sm`}>
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <span className="flex-1 text-[15px] font-medium text-[#34322E]">{t(item.labelKey)}</span>
                <ChevronRight className="h-4 w-4 text-gray-300" />
              </Link>
            )
          })}
        </div>
      ) : (
        <div className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="mb-1 text-base font-bold text-[#34322E]">
            {authMode === 'login'
              ? isZh ? '登录后开启你的训练' : 'Log in to start training'
              : authMode === 'register'
                ? isZh ? '创建账号开启你的训练' : 'Create an account to start'
                : authMode === 'forgot'
                  ? isZh ? '找回密码' : 'Reset your password'
                  : isZh ? '输入验证码设置新密码' : 'Enter the code and a new password'}
          </p>
          <p className="mb-5 text-sm text-gray-500">
            {authMode === 'forgot'
              ? isZh ? '输入注册邮箱，我们会发送验证码' : "Enter your email and we'll send a code"
              : authMode === 'reset'
                ? isZh ? '验证码已发送到你的邮箱' : 'A code has been sent to your email'
                : isZh ? '创建训练计划 · 每日打卡 · 追踪进度' : 'Create plans · daily check-ins · track progress'}
          </p>

          {authInfo && (
            <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{authInfo}</div>
          )}
          {loginError && (
            <div className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">{loginError}</div>
          )}

          {authMode === 'login' && (
            <form onSubmit={handleInlineLogin} className="space-y-3">
              <input
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={isZh ? '邮箱' : 'Email'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <input
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder={isZh ? '密码' : 'Password'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <div className="text-right">
                <button type="button" onClick={() => switchAuthMode('forgot')} className="text-xs text-gray-400 hover:text-blue-600">
                  {isZh ? '忘记密码？' : 'Forgot password?'}
                </button>
              </div>
              <button
                type="submit"
                disabled={loggingIn}
                className="block w-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-md transition-opacity disabled:opacity-60"
              >
                {loggingIn ? (isZh ? '登录中…' : 'Logging in…') : isZh ? '登录' : 'Log in'}
              </button>
            </form>
          )}

          {authMode === 'register' && (
            <form onSubmit={handleInlineRegister} className="space-y-3">
              <input
                type="text"
                autoComplete="nickname"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder={isZh ? '昵称（选填）' : 'Nickname (optional)'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <input
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={isZh ? '邮箱' : 'Email'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <input
                type="password"
                autoComplete="new-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder={isZh ? '密码（至少 5 位）' : 'Password (min 5)'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <input
                type="password"
                autoComplete="new-password"
                value={regConfirm}
                onChange={(e) => setRegConfirm(e.target.value)}
                placeholder={isZh ? '确认密码' : 'Confirm password'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <button
                type="submit"
                disabled={loggingIn}
                className="block w-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-md transition-opacity disabled:opacity-60"
              >
                {loggingIn ? (isZh ? '注册中…' : 'Signing up…') : isZh ? '注册' : 'Sign up'}
              </button>
            </form>
          )}

          {authMode === 'forgot' && (
            <form onSubmit={handleForgotSend} className="space-y-3">
              <input
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={isZh ? '注册邮箱' : 'Your email'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <button
                type="submit"
                disabled={loggingIn}
                className="block w-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-md transition-opacity disabled:opacity-60"
              >
                {loggingIn ? (isZh ? '发送中…' : 'Sending…') : isZh ? '发送验证码' : 'Send code'}
              </button>
            </form>
          )}

          {authMode === 'reset' && (
            <form onSubmit={handleReset} className="space-y-3">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={isZh ? '6 位验证码' : '6-digit code'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm tracking-widest outline-none transition-colors focus:border-blue-400"
              />
              <input
                type="password"
                autoComplete="new-password"
                value={resetNewPassword}
                onChange={(e) => setResetNewPassword(e.target.value)}
                placeholder={isZh ? '新密码（至少 5 位）' : 'New password (min 5)'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <input
                type="password"
                autoComplete="new-password"
                value={resetConfirm}
                onChange={(e) => setResetConfirm(e.target.value)}
                placeholder={isZh ? '确认新密码' : 'Confirm new password'}
                disabled={loggingIn}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-blue-400"
              />
              <button
                type="submit"
                disabled={loggingIn}
                className="block w-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 py-2.5 text-sm font-semibold text-white shadow-md transition-opacity disabled:opacity-60"
              >
                {loggingIn ? (isZh ? '重置中…' : 'Resetting…') : isZh ? '重置并登录' : 'Reset & log in'}
              </button>
              <button type="button" onClick={handleForgotSend} disabled={loggingIn} className="block w-full text-center text-xs text-gray-400 hover:text-blue-600">
                {isZh ? '没收到？重新发送' : "Didn't get it? Resend"}
              </button>
            </form>
          )}

          <p className="mt-4 text-center text-sm text-gray-500">
            {authMode === 'login' && (
              <>
                {isZh ? '还没有账号？' : "Don't have an account? "}
                <button type="button" onClick={() => switchAuthMode('register')} className="font-semibold text-blue-600">
                  {isZh ? '注册' : 'Sign up'}
                </button>
              </>
            )}
            {authMode === 'register' && (
              <>
                {isZh ? '已有账号？' : 'Already have an account? '}
                <button type="button" onClick={() => switchAuthMode('login')} className="font-semibold text-blue-600">
                  {isZh ? '登录' : 'Log in'}
                </button>
              </>
            )}
            {(authMode === 'forgot' || authMode === 'reset') && (
              <button type="button" onClick={() => switchAuthMode('login')} className="font-semibold text-blue-600">
                {isZh ? '返回登录' : 'Back to login'}
              </button>
            )}
          </p>
        </div>
      )}

      {/* 设置（居中模态） */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 fade-in"
          onClick={() => setShowSettings(false)}
        >
          <div className="scale-in w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#34322E]">{isZh ? '设置' : 'Settings'}</h3>
              <button onClick={() => setShowSettings(false)} aria-label="close">
                <X className="h-5 w-5 text-gray-400" />
              </button>
            </div>

            {/* 语言切换 */}
            {!ENGLISH_ONLY && <div className="flex items-center justify-between py-2.5">
              <span className="text-[15px] text-[#34322E]">{isZh ? '语言' : 'Language'}</span>
              <LanguageSwitcher />
            </div>}

            {/* 法律 / 关于（游客与登录用户都可见，App 内打开） */}
            <button
              onClick={() => { setShowSettings(false); navigate('/legal/privacy') }}
              className="flex w-full items-center gap-3 border-t border-gray-100 py-3.5 text-left"
            >
              <Shield className="h-5 w-5 text-gray-500" />
              <span className="flex-1 text-[15px] text-[#34322E]">{t('landing.privacy')}</span>
              <ChevronRight className="h-4 w-4 text-gray-300" />
            </button>
            <button
              onClick={() => { setShowSettings(false); navigate('/legal/terms') }}
              className="flex w-full items-center gap-3 border-t border-gray-100 py-3.5 text-left"
            >
              <FileText className="h-5 w-5 text-gray-500" />
              <span className="flex-1 text-[15px] text-[#34322E]">{t('landing.terms')}</span>
              <ChevronRight className="h-4 w-4 text-gray-300" />
            </button>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="flex w-full items-center gap-3 border-t border-gray-100 py-3.5 text-left"
            >
              <Mail className="h-5 w-5 text-gray-500" />
              <span className="flex-1 text-[15px] text-[#34322E]">{t('landing.contact')}</span>
              <ChevronRight className="h-4 w-4 text-gray-300" />
            </a>

            {isAuthenticated && (
              <>
                <button
                  onClick={() => {
                    setShowSettings(false)
                    navigate('/notifications')
                  }}
                  className="flex w-full items-center gap-3 border-t border-gray-100 py-3.5 text-left"
                >
                  <Bell className="h-5 w-5 text-gray-500" />
                  <span className="flex-1 text-[15px] text-[#34322E]">{t('nav.notifications')}</span>
                  <ChevronRight className="h-4 w-4 text-gray-300" />
                </button>

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 border-t border-gray-100 py-3.5 text-left"
                >
                  <LogOut className="h-5 w-5 text-gray-500" />
                  <span className="flex-1 text-[15px] text-[#34322E]">{t('common.logout')}</span>
                </button>

                <button
                  onClick={() => {
                    setShowSettings(false)
                    setShowDelete(true)
                  }}
                  className="flex w-full items-center gap-3 border-t border-gray-100 py-3.5 text-left"
                >
                  <Trash2 className="h-5 w-5 text-red-500" />
                  <span className="flex-1 text-[15px] text-red-500">{isZh ? '删除账号' : 'Delete account'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* 删除账号确认 */}
      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 fade-in">
          <div className="scale-in w-full max-w-xs rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-base font-bold text-red-600">{isZh ? '删除账号' : 'Delete account'}</p>
              <button onClick={() => { setShowDelete(false); setDelPassword(''); setDelError('') }} aria-label="close">
                <X className="h-5 w-5 text-gray-400" />
              </button>
            </div>
            <p className="mb-3 text-sm text-gray-500">
              {isZh
                ? '此操作不可恢复，你的所有数据将被永久删除。请输入密码确认。'
                : 'This cannot be undone. All your data will be permanently deleted. Enter your password to confirm.'}
            </p>
            <input
              type="password"
              value={delPassword}
              onChange={(e) => setDelPassword(e.target.value)}
              placeholder={isZh ? '当前密码' : 'Current password'}
              className="mb-2 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-red-400"
            />
            {delError && <p className="mb-2 text-xs text-red-500">{delError}</p>}
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => { setShowDelete(false); setDelPassword(''); setDelError('') }}
                className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {deleting ? (isZh ? '删除中…' : 'Deleting…') : isZh ? '确认删除' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
