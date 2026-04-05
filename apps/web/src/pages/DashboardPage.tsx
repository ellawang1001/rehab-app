import { useEffect, useRef, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { getAuthToken, decodeTokenInfo, logout } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { useTodayCheckinsAll } from '@/hooks/useCheckins'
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
// 已移至 @/lib/api 中的 decodeTokenInfo 函数

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user } = useAuth()

  // 防止重复重定向
  const hasRedirected = useRef(false)

  // 页面加载时重置滚动位置
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  // 同步检查 token，避免 useAuth 异步初始化延迟
  const token = getAuthToken()
  const hasToken = token !== null

  // 直接从 token 派生 loading 状态，避免 useState 导致的额外渲染和闪烁
  const isChecking = !hasToken && !hasRedirected.current

  // React Query hooks
  const { data: todayData, isLoading: isTodayLoading } = useTodayCheckinsAll()
  const { data: recoveryData } = useRecoveryOverview()

  const pendingPlans = todayData?.pendingTasks?.length ?? 0
  const totalRecorded = recoveryData?.stats?.totalRecorded ?? 0
  const avgDifference = recoveryData?.stats?.avgDifference ?? 0

  // 从 token 或 useAuth 获取用户信息（优先使用 token 解码，避免等待 getMe 请求）
  const userEmail = useMemo(() => {
    if (user?.email) return user.email
    if (token) {
      const tokenInfo = decodeTokenInfo(token)
      if (tokenInfo?.email) return tokenInfo.email
    }
    return ''
  }, [user, token])

  const handleLogout = () => {
    logout()
    window.location.href = '/login'
  }

  // 无 token 时重定向到登录页（仅执行一次）
  useEffect(() => {
    if (!hasToken && !hasRedirected.current) {
      hasRedirected.current = true
      navigate('/login', { replace: true })
    }
  }, [hasToken, navigate])

  // token 检查中或数据加载中显示骨架屏（移除闪烁：有 token 时直接显示内容，不等待 React Query）
  if (isChecking) {
    return (
      <div className="min-h-screen gradient-bg">
        {/* Header */}
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
                </svg>
                <h1 className="text-xl font-bold text-primary">{t('app.name')}</h1>
              </div>
            </div>
          </div>
        </header>
        {/* 欢迎卡片骨架屏 */}
        <main className="container mx-auto px-4 py-6">
          <div className="mb-6">
            <div className="rounded-2xl p-6 shadow-lg bg-white border-gray-200">
              <Skeleton variant="text" className="h-6 w-3/4" />
            </div>
          </div>
          {/* 统计卡片骨架屏 */}
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 mb-6">
            <Card className="bg-white border-gray-200">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Skeleton variant="circle" className="h-8 w-8" />
                  <Skeleton variant="text" className="h-4 w-24" />
                </div>
                <Skeleton variant="title" className="h-8 w-1/2 mt-3" />
              </CardHeader>
            </Card>
          </div>
          {/* 功能卡片骨架屏 */}
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="bg-white border-gray-200">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <Skeleton variant="circle" className="h-12 w-12" />
                    <Skeleton variant="title" className="h-5 w-24" />
                  </div>
                </CardHeader>
                <CardContent>
                  <Skeleton variant="button" className="w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </main>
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
              <Button variant="outline" onClick={handleLogout} className="text-sm">
                {t('common.logout')}
              </Button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* 欢迎卡片 */}
        <div className="mb-6">
          <div className="rounded-2xl p-6 shadow-lg bg-white border-gray-200">
            <p className="text-lg text-gray-900">{t('dashboard.welcome')}, {user?.name || userEmail?.split('@')[0] || '用户'}! {t('dashboard.today')} {formatDateWithWeekday(new Date(), i18n.language)}</p>
          </div>
        </div>

        {/* 统计卡片 */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 mb-6">
          <Card className="bg-white border-gray-200 border-l-4 border-l-orange-500 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-orange-500 flex items-center justify-center text-2xl shadow-md">
                  📅
                </div>
                <CardTitle className="text-2xl text-gray-900">
                  {t('dashboard.pendingPlans')}：<span className="font-bold text-orange-500">{pendingPlans}</span>
                </CardTitle>
              </div>
              <div className="mt-4">
                <Link to="/checkins" className="block">
                  <Button className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white shadow-md">
                    {t('dashboard.viewCheckins')}
                  </Button>
                </Link>
              </div>
            </CardHeader>
          </Card>
        </div>

        {/* 主要功能入口 */}
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mb-6">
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

          {/* 打卡统计 */}
          <Card className="bg-white border-gray-200">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-cyan-500 flex items-center justify-center text-2xl shadow-md">
                  📈
                </div>
                <div>
                  <CardTitle className="text-lg text-gray-900">{t('dashboard.checkinStats')}</CardTitle>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Link to="/checkins/stats">
                <Button className="w-full bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-600 hover:to-cyan-700 text-white shadow-md hover:shadow-lg">{t('dashboard.viewCheckinStats')}</Button>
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
