import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { getAuthToken } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/Sheet'
import { Menu } from 'lucide-react'
import { useTodayCheckins, useTodayCompletedCheckins, useCheckinStats } from '@/hooks/useCheckins'
import { TodayCheckinSkeleton, StatsCardSkeleton } from '@/components/skeletons'
import { getExerciseName } from '@/lib/localization'

export default function CheckinsPage() {
  const { t, i18n } = useTranslation()
  const { user, isAuthenticated: authIsAuthenticated, loading: authLoading } = useAuth()
  // 使用同步 token 检查，避免 useAuth 异步初始化导致的误判
  const token = getAuthToken()
  const hasToken = token !== null

  // React Query hooks
  const { data: todayData, isLoading: todayLoading } = useTodayCheckins()
  const { data: completedData, isLoading: completedLoading } = useTodayCompletedCheckins()
  const { data: stats, isLoading: statsLoading } = useCheckinStats()

  const pendingTasks = todayData?.tasks ?? []
  const completedTasks = completedData?.tasks ?? []
  const isLoading = todayLoading || completedLoading || statsLoading

  // 认证加载中显示全局 loading（使用同步 token 检查，避免异步状态不同步）
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><div className="text-lg text-muted-foreground">{t('common.loading')}</div></div>
  }

  // 使用同步 token 检查优先，避免 useAuth 异步初始化导致的"请先登录"误判
  if (!hasToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md bg-white border-gray-200">
          <CardHeader>
            <CardTitle>{t('checkins.loginRequired')}</CardTitle>
            <CardDescription className="text-muted-foreground">{t('checkins.loginRequiredDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/login" className="text-primary hover:underline">
              {t('common.login')}
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleGoToPlan = (planId: string) => {
    window.location.href = `/my-plans/${planId}`
  }

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
                </svg>
                <h1 className="text-xl font-bold text-primary">{t('app.name')}</h1>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-6">
          <TodayCheckinSkeleton count={3} />
          <div className="mt-6">
            <StatsCardSkeleton count={3} />
          </div>
        </main>
      </div>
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
                className="h-6 w-6"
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
                <Link to="/dashboard" className="text-sm font-medium text-primary">
                  {t('nav.dashboard')}
                </Link>
              </div>
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="sm" className="md:hidden p-2">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[280px] bg-white border-gray-200">
                  <SheetHeader>
                    <SheetTitle>{t('nav.menu')}</SheetTitle>
                  </SheetHeader>
                  <div className="py-4">
                    <p className="text-sm text-muted-foreground mb-4 pb-4 border-gray-200 border-b">
                      {user?.name || user?.email}
                    </p>
                    <nav className="flex flex-col gap-2">
                      <Link to="/dashboard" className="px-4 py-2 text-sm hover:bg-accent rounded-md text-foreground">
                        {t('nav.dashboard')}
                      </Link>
                      <Link to="/my-plans" className="px-4 py-2 text-sm hover:bg-accent rounded-md text-foreground">
                        {t('nav.myPlans')}
                      </Link>
                      <Link to="/exercises" className="px-4 py-2 text-sm hover:bg-accent rounded-md text-foreground">
                        {t('nav.exercises')}
                      </Link>
                      <Link to="/checkins" className="px-4 py-2 text-sm hover:bg-accent rounded-md text-foreground">
                        {t('nav.checkins')}
                      </Link>
                      <Link to="/checkins/history" className="px-4 py-2 text-sm hover:bg-accent rounded-md text-foreground">
                        {t('nav.checkinHistory')}
                      </Link>
                      <Link to="/profile?tab=notifications" className="px-4 py-2 text-sm hover:bg-accent rounded-md text-foreground">
                        {t('nav.notifications')}
                      </Link>
                      <Link to="/profile" className="px-4 py-2 text-sm hover:bg-accent rounded-md text-foreground">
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
        {/* 待打卡计划 */}
        <section className="mb-6 slide-up">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-gradient-to-b from-orange-400 to-orange-600 rounded-full"></span>
            <span className="text-primary font-semibold">{t('checkins.pendingCheckins')}</span>
            <span className="text-sm text-muted-foreground font-normal">({pendingTasks.length})</span>
          </h3>

          {pendingTasks.length === 0 ? (
            <Card className="bg-white border-gray-200">
              <CardContent className="py-12 text-center text-muted-foreground">
                <div className="text-6xl mb-4">🎉</div>
                <p className="text-muted-foreground">{t('checkins.allCompleted')}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {pendingTasks.map((task) => (
                <Card key={task.planId} className="bg-white border-gray-200 border-l-4 border-l-orange-500">
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-lg text-foreground">{getExerciseName(task, i18n.language)}</h4>
                        <p className="text-sm text-muted-foreground">
                          {task.planType === 'REHAB' ? t('checkins.rehabPlan') : t('checkins.fitnessPlan')}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleGoToPlan(task.planId)}
                        className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white shadow-md"
                      >
                        {t('checkins.goToCheckin')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* 已完成计划 */}
        <section className="mb-6 slide-up">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-gradient-to-b from-green-400 to-green-600 rounded-full"></span>
            <span className="text-primary font-semibold">{t('checkins.completedCheckins')}</span>
            <span className="text-sm text-muted-foreground font-normal">({completedTasks.length})</span>
          </h3>

          {completedTasks.length === 0 ? (
            <Card className="bg-white border-gray-200">
              <CardContent className="py-12 text-center text-muted-foreground">
                <p className="text-muted-foreground">{t('checkins.noCompleted')}</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {completedTasks.map((task) => (
                <Card key={task.planId} className="bg-white border-gray-200 border-l-4 border-l-green-500">
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-lg text-foreground">{getExerciseName(task, i18n.language)}</h4>
                        <p className="text-sm text-muted-foreground">
                          {task.planType === 'REHAB' ? t('checkins.rehabPlan') : t('checkins.fitnessPlan')}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => handleGoToPlan(task.planId)}
                        className="border-green-300 text-green-700 hover:bg-green-50 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900/20"
                      >
                        {t('common.view')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* 统计数据 */}
        <section className="slide-up">
          <h2 className="text-xl font-semibold mb-4 text-primary">{t('checkins.stats.title')}</h2>

          {stats && (
            <>
              <div className="grid grid-cols-3 gap-2 mb-6">
                <Card className="bg-gradient-to-br from-orange-400 to-orange-500 border-0 text-white">
                  <CardContent className="pt-4 text-center">
                    <div className="text-2xl font-bold">{stats.streak}</div>
                    <div className="text-xs text-orange-100 mt-1">{t('checkins.stats.streak')}</div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-green-400 to-green-500 border-0 text-white">
                  <CardContent className="pt-4 text-center">
                    <div className="text-2xl font-bold">{stats.completedCheckins || 0}</div>
                    <div className="text-xs text-green-100 mt-1">{t('checkins.stats.completed')}</div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-red-400 to-red-500 border-0 text-white">
                  <CardContent className="pt-4 text-center">
                    <div className="text-2xl font-bold">{stats.missedCheckins || 0}</div>
                    <div className="text-xs text-red-100 mt-1">{t('checkins.stats.missed')}</div>
                  </CardContent>
                </Card>
              </div>

              {/* 近 8 周完成率趋势图 */}
              <Card className="bg-white border-gray-200 mb-6">
                <CardHeader>
                  <CardTitle className="text-primary">{t('checkins.stats.weeklyTrend')}</CardTitle>
                </CardHeader>
                <CardContent>
                  {stats.weeklyCompletionRates && stats.weeklyCompletionRates.length > 0 ? (
                    <div className="flex items-end justify-between h-40 gap-2">
                      {stats.weeklyCompletionRates.map((item, index) => {
                        const height = item.rate * 100
                        return (
                          <div key={index} className="flex-1 flex flex-col items-center gap-2">
                            <div className="text-xs text-muted-foreground font-medium">{Math.round(item.rate * 100)}%</div>
                            <div
                              className="w-full bg-gradient-to-t from-purple-500 to-indigo-500 rounded-t transition-all hover:from-purple-600 hover:to-indigo-600"
                              style={{ height: `${height}%`, minHeight: item.rate > 0 ? '8px' : '0' }}
                            />
                            <div className="text-xs text-muted-foreground">{item.week}</div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="text-center text-muted-foreground py-12">
                      {t('checkins.stats.noData')}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* 完成率分析 */}
              <Card className="bg-white border-gray-200">
                <CardHeader>
                  <CardTitle className="text-primary">{t('checkins.stats.analysis')}</CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const completionRate = stats.completionRate || 0
                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground text-sm">{t('checkins.stats.completionRate')}</span>
                          <span className="text-2xl font-bold text-primary">{completionRate}%</span>
                        </div>
                        <div className="w-full h-4 bg-muted rounded-full overflow-hidden shadow-inner">
                          <div
                            className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-500"
                            style={{ width: `${completionRate}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{t('checkins.stats.completed')}: {stats.completedCheckins || 0}</span>
                          <span>{t('checkins.stats.missed')}: {stats.missedCheckins || 0}</span>
                          <span>{t('checkins.stats.skipped')}: {stats.skippedCheckins || 0}</span>
                        </div>
                      </div>
                    )
                  })()}
                </CardContent>
              </Card>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
