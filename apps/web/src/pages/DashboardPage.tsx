import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/Sheet'
import { Menu } from 'lucide-react'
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

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user, isAuthenticated, loading: authLoading } = useAuth()

  // React Query hooks
  const { data: todayData } = useTodayCheckins()
  const { data: recoveryData } = useRecoveryOverview()

  const pendingPlans = todayData?.total ?? 0
  const totalRecorded = recoveryData?.stats?.totalRecorded ?? 0
  const avgDifference = recoveryData?.stats?.avgDifference ?? 0

  // 认证加载中显示全局 loading
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-lg text-muted-foreground">验证用户...</div>
      </div>
    )
  }

  // 未登录跳转到登录页
  if (!isAuthenticated) {
    navigate('/login')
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
              <div className="hidden md:flex items-center gap-4">
                <Link to="/profile" className="text-sm text-muted-foreground hover:text-gray-900">
                  {t('nav.profile')}
                </Link>
              </div>
              {/* 移动端菜单按钮 */}
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="sm" className="md:hidden p-2">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[280px] bg-white border-gray-200">
                  <SheetHeader>
                    <SheetTitle>{t('nav.dashboard')}</SheetTitle>
                  </SheetHeader>
                  <div className="py-4">
                    <p className="text-sm text-muted-foreground mb-4 pb-4 border-gray-200 border-b">
                      {user?.name || user?.email}
                    </p>
                    <nav className="flex flex-col gap-2">
                      <Link
                        to="/dashboard"
                        className="px-4 py-2 text-sm hover:bg-gray-50 rounded-md text-gray-900"
                      >
                        {t('nav.dashboard')}
                      </Link>
                      <Link
                        to="/my-plans"
                        className="px-4 py-2 text-sm hover:bg-gray-50 rounded-md text-gray-900"
                      >
                        {t('nav.myPlans')}
                      </Link>
                      <Link
                        to="/exercises"
                        className="px-4 py-2 text-sm hover:bg-gray-50 rounded-md text-gray-900"
                      >
                        {t('nav.exercises')}
                      </Link>
                      <Link
                        to="/checkins"
                        className="px-4 py-2 text-sm hover:bg-gray-50 rounded-md text-gray-900"
                      >
                        {t('nav.checkins')}
                      </Link>
                      <Link
                        to="/checkins/history"
                        className="px-4 py-2 text-sm hover:bg-gray-50 rounded-md text-gray-900"
                      >
                        {t('nav.checkinHistory')}
                      </Link>
                      <Link
                        to="/profile"
                        className="px-4 py-2 text-sm hover:bg-gray-50 rounded-md text-gray-900"
                      >
                        {t('nav.profile')}
                      </Link>
                    </nav>
                  </div>
                </SheetContent>
              </Sheet>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* 欢迎卡片 */}
        <div className="mb-6 fade-in">
          <div className="rounded-2xl p-6 shadow-lg bg-white border-gray-200">
            <p className="text-lg text-gray-900">{t('dashboard.welcome')}, {user?.name || user?.email?.split('@')[0]}! {t('dashboard.today')} {formatDateWithWeekday(new Date(), i18n.language)}</p>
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
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 mb-6 slide-up">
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
              <p className="text-sm text-muted-foreground mb-4">
                {totalRecorded > 0 ? (
                  <>
                    {t('recovery.totalRecorded', { count: totalRecorded })}
                    {avgDifference !== 0 && (
                      <>
                        <br />
                        {t('recovery.avgDifference')} <span className={`font-medium ${avgDifference > 0 ? 'text-green-500' : 'text-red-500'}`}>
                          {avgDifference > 0 ? '+' : ''}{avgDifference}
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  t('recovery.noPlansDesc')
                )}
              </p>
              <Link to="/recovery-effect">
                <Button className="w-full bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-md hover:shadow-lg">{t('dashboard.analyze')}</Button>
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
