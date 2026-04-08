import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/hooks/useAuth'
import { getAuthToken } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useTodayCheckinsAll } from '@/hooks/useCheckins'
import { getExerciseName } from '@/lib/localization'

export default function CheckinsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { user, isAuthenticated: authIsAuthenticated, loading: authLoading } = useAuth()
  // 使用同步 token 检查，避免 useAuth 异步初始化导致的误判
  const token = getAuthToken()
  const hasToken = token !== null

  // Tab 状态
  const [activeTab, setActiveTab] = useState<'pending' | 'completed'>('pending')

  // React Query hooks - 使用合并后的 API
  const { data: todayData, isLoading: todayLoading } = useTodayCheckinsAll()

  const pendingTasks = todayData?.pendingTasks ?? []
  const completedTasks = todayData?.completedTasks ?? []
  const isLoading = todayLoading

  // 格式化日期显示 - 使用 useMemo 缓存结果（必须在所有 early return 之前）
  const formattedDate = useMemo(() => {
    const today = new Date()
    const weekdaysZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
    const weekdaysEN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const monthsEN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

    return i18n.language === 'zh'
      ? `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日，${weekdaysZH[today.getDay()]}`
      : `${monthsEN[today.getMonth()]} ${today.getDate()}, ${today.getFullYear()}, ${weekdaysEN[today.getDay()]}`
  }, [i18n.language])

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
    navigate(`/my-plans/${planId}`)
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
        <main className="container mx-auto px-4 pt-6 pb-6">
          <div className="mb-6">
            <div className="rounded-2xl p-6 bg-gradient-to-r from-orange-500 to-pink-500 animate-pulse">
              <div className="h-6 w-3/4 bg-white/30 rounded mb-2" />
              <div className="h-4 w-1/2 bg-white/30 rounded" />
            </div>
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-xl p-4 bg-white border-gray-200 animate-pulse">
                <div className="h-5 w-3/4 bg-gray-200 rounded mb-2" />
                <div className="h-4 w-1/4 bg-gray-200 rounded" />
              </div>
            ))}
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
              <Link to="/dashboard">
                <Button variant="outline" size="sm">{t('nav.backToHome')}</Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* 日期标题 */}
        <div className="mb-6">
          <div className="bg-gradient-to-r from-orange-500 to-pink-500 rounded-2xl p-6 text-white shadow-lg">
            <h2 className="text-2xl font-bold mb-1">📅 {t('checkins.title')}</h2>
            <p className="text-sm opacity-90">{formattedDate}</p>
          </div>
        </div>

        {/* Tab 切换器 */}
        <div className="mb-6">
          <div className="flex gap-6 border-b border-gray-200 px-1">
            <button
              onClick={() => setActiveTab('pending')}
              className={`pb-3 text-sm font-medium transition-all duration-200 relative ${
                activeTab === 'pending'
                  ? 'text-gray-900'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('checkins.pendingCheckins')}
              <span className="ml-2 text-xs text-muted-foreground">({pendingTasks.length})</span>
              {activeTab === 'pending' && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('completed')}
              className={`pb-3 text-sm font-medium transition-all duration-200 relative ${
                activeTab === 'completed'
                  ? 'text-gray-900'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t('checkins.completedCheckins')}
              <span className="ml-2 text-xs text-muted-foreground">({completedTasks.length})</span>
              {activeTab === 'completed' && (
                <span className="absolute bottom-0 left-0 right-0 right-0 h-0.5 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full" />
              )}
            </button>
          </div>
        </div>

        {/* 待打卡计划 */}
        {activeTab === 'pending' && (
          <section className="slide-up">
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
        )}

        {/* 已完成计划 */}
        {activeTab === 'completed' && (
          <section className="slide-up">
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
        )}

        {/* 打卡小贴士 */}
        <Card className="mt-8 bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200 slide-up">
          <CardHeader>
            <CardTitle className="text-amber-800">💡 {t('checkins.tips.title')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-amber-900/80">
            <p>• {t('checkins.tips.tip1')}</p>
            <p>• {t('checkins.tips.tip2')}</p>
            <p>• {t('checkins.tips.tip3')}</p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
