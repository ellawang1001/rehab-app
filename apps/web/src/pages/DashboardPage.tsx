import { useEffect, useRef, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { getAuthToken } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useTodayCheckins } from '@/hooks/useCheckins'
import { useRecoveryOverview } from '@/hooks/useRecoveryLevels'

// 格式化日期
function formatDateWithWeekday(date: Date, lang: string): string {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekdaysZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const weekdaysEN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

  if (lang === 'zh') {
    return `${year}年${month}月${day}日，${weekdaysZH[date.getDay()]}`
  } else {
    return `${monthsEN[date.getMonth()]} ${day}, ${year}, ${weekdaysEN[date.getDay()]}`
  }
}

// 从 token 中解码用户信息（不验证签名，仅用于显示）
function decodeTokenInfo(token: string): { email?: string; userId?: string } | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const decoded = JSON.parse(atob(payload))
    return { email: decoded.email, userId: decoded.userId }
  } catch {
    return null
  }
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()

  // 防止重复重定向
  const hasRedirected = useRef(false)

  // 同步检查 token，避免 useAuth 异步初始化延迟
  const token = getAuthToken()
  const hasToken = token !== null

  // 移动端兼容：token 可能延迟写入，显示 loading 而不是 null
  const [isChecking, setIsChecking] = useState(!hasToken)

  // 轮询检查 token（最多 5 次，500ms）
  useEffect(() => {
    if (hasToken) {
      setIsChecking(false)
      return
    }

    let attempts = 0
    const checkToken = () => {
      const currentToken = getAuthToken()
      if (currentToken) {
        setIsChecking(false)
        return
      }

      attempts++
      if (attempts < 5) {
        setTimeout(checkToken, 100)
      } else {
        // 5 次后仍无 token，重定向到登录页
        if (!hasRedirected.current) {
          hasRedirected.current = true
          navigate('/login', { replace: true })
        }
      }
    }

    checkToken()
  }, [navigate])

  // 从 token 或 useAuth 获取用户信息（优先使用 token 解码，避免等待 getMe 请求）
  const userEmail = useMemo(() => {
    if (user?.email) return user.email
    if (token) {
      const tokenInfo = decodeTokenInfo(token)
      if (tokenInfo?.email) return tokenInfo.email
    }
    return ''
  }, [user, token])

  // React Query hooks
  const { data: todayData } = useTodayCheckins()
  const { data: recoveryData } = useRecoveryOverview()

  const pendingPlans = todayData?.total ?? 0
  const totalRecorded = recoveryData?.stats?.totalRecorded ?? 0
  const avgDifference = recoveryData?.stats?.avgDifference ?? 0

  // 认证检查与重定向 - 使用 useEffect
  useEffect(() => {
    if (!hasToken && !hasRedirected.current && !isChecking) {
      hasRedirected.current = true
      navigate('/login', { replace: true })
    }
  }, [hasToken, navigate, isChecking])

  // token 检查中显示 loading
  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center gradient-bg">
        <div className="text-center">
          <div className="animate-spin text-4xl mb-4">⏳</div>
          <p className="text-muted-foreground">加载数据中...</p>
        </div>
      </div>
    )
  }

  // 无 token 时显示 loading（等待 useEffect 重定向）
  if (!hasToken) {
    return null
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
            <nav className="flex items-center gap-2">
              <Link to="/profile" className="text-sm font-medium text-primary hover:text-gray-900">
                {t('nav.profile')}
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* 欢迎卡片 */}
        <div className="mb-6 fade-in">
          <div className="rounded-2xl p-6 shadow-lg bg-white border-gray-200">
            <p className="text-lg text-gray-900">{t('dashboard.welcome')}, {user?.name || userEmail?.split('@')[0] || '用户'}! {t('dashboard.today')} {formatDateWithWeekday(new Date(), i18n.language)}</p>
          </div>
        </div>

        {/* 统计卡片 */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 mb-6 slide-up">
          <Card className="bg-white border-gray-200 border-l-4 border-l-orange-500 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">📅</span>
                  <CardDescription className="text-muted-foreground font-medium">{t('dashboard.todayCheckins')}</CardDescription>
                </div>
                <Link to="/checkins">
                  <Button className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-md">
                    {t('dashboard.viewCheckins')}
                  </Button>
                </Link>
              </div>
              <CardTitle className="text-3xl text-gray-900 mt-3">
                {t('dashboard.pendingPlans')}：<span className="font-bold text-orange-500">{pendingPlans}</span>
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* 主要功能入口 */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mb-6 slide-up">
          {/* 我的锻炼计划 */}
          <Card className="bg-white border-gray-200">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-500 flex items-center justify-center text-2xl shadow-md">
                  📋
                </div>
                <div>
                  <CardTitle className="text-lg text-gray-900">{t('nav.myPlans')}</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Link to="/my-plans">
                <Button className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-md hover:shadow-lg">{t('dashboard.managePlans')}</Button>
              </Link>
            </CardContent>
          </Card>

          {/* 锻炼资源 */}
          <Card className="bg-white border-gray-200">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-500 flex items-center justify-center text-2xl shadow-md">
                  📚
                </div>
                <div>
                  <CardTitle className="text-lg text-gray-900">{t('dashboard.rehabResources')}</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Link to="/exercises">
                <Button className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-md hover:shadow-lg">{t('dashboard.createPlan')}</Button>
              </Link>
            </CardContent>
          </Card>

          {/* 康复效果对比 */}
          <Card className="bg-white border-gray-200">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-400 to-purple-500 flex items-center justify-center text-2xl shadow-md">
                  📊
                </div>
                <div>
                  <CardTitle className="text-lg text-gray-900">{t('nav.recoveryEffect')}</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Link to="/recovery-effect">
                <Button className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg">{t('dashboard.analyze')}</Button>
              </Link>
            </CardContent>
          </Card>

          {/* 通知设置 */}
          <Card className="bg-white border-gray-200">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-400 to-pink-500 flex items-center justify-center text-2xl shadow-md">
                  🔔
                </div>
                <div>
                  <CardTitle className="text-lg text-gray-900">{t('profile.notificationSettings')}</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Link to="/notifications">
                <Button className="w-full bg-gradient-to-r from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white shadow-md hover:shadow-lg">{t('common.settings')}</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-6 mt-8 bg-white/50 backdrop-blur">
        <div className="container text-center text-xs text-muted-foreground">
          <p>© 2026 {t('app.name')}. All rights reserved.</p>
          <p className="mt-1">{t('app.tagline')}</p>
        </div>
      </footer>
    </div>
  )
}
