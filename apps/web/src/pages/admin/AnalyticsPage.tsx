import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card'
import { StatsCardSkeleton } from '../../components/skeletons'

interface AnalyticsData {
  totalUsers: number
  totalCheckins: number
  totalRehabPlans: number
  totalFitnessPlans: number
  totalSurgeries: number
  activeUsers: number
  completionRate: number
  checkinTrend: { date: string; count: number }[]
  topExercises: { name: string; count: number }[]
  planStats: {
    active: number
    completed: number
  }
  userStats: {
    total: number
    admins: number
    regularUsers: number
  }
}

const API_BASE_URL = import.meta.env.DEV
  ? '' // 开发环境使用相对路径
  : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

function getOptions(includeAuth = false): RequestInit {
  const options: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
    },
  }

  if (includeAuth) {
    const token = localStorage.getItem('auth_token')
    if (token) {
      (options.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
    }
  }

  return options
}

export default function AnalyticsPage() {
  const { t } = useTranslation()
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/analytics`, getOptions(true))

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || '加载数据失败')
      }

      const data = await response.json()
      setData(data.analytics)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载数据失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role === 'ADMIN') {
      loadData()
    }
  }, [authLoading, isAuthenticated, user, loadData])

  // 认证加载中显示全局 loading
  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="text-lg">加载中...</div></div>
  }

  // 检查管理员权限
  if (!isAuthenticated || user?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>权限不足</CardTitle>
            <CardDescription>
              您需要管理员权限才能访问此页面
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/login" className="text-blue-600 hover:underline">
              登录后重试
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="h-8 w-48 bg-gray-200 animate-pulse rounded-md" />
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <StatsCardSkeleton count={7} />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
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
              <h1 className="text-2xl font-bold">康复助手 - 管理后台</h1>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/admin/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
                返回主页
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <h2 className="text-xl font-semibold mb-6">数据分析</h2>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-800">
            {error}
          </div>
        )}

        {/* Overview Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>总用户数</CardDescription>
              <CardTitle className="text-3xl">{data?.totalUsers}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">注册用户总数</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>总打卡次数</CardDescription>
              <CardTitle className="text-3xl">{data?.totalCheckins}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">累计打卡记录</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>康复计划</CardDescription>
              <CardTitle className="text-3xl">{data?.totalRehabPlans}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">康复计划总数（所有状态）</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>健身计划</CardDescription>
              <CardTitle className="text-3xl">{data?.totalFitnessPlans}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">健身计划总数（所有状态）</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>活跃用户</CardDescription>
              <CardTitle className="text-3xl">{data?.activeUsers}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-gray-500">近 7 天有打卡的用户</p>
            </CardContent>
          </Card>
        </div>

        {/* Second Row Stats - 计划统计 */}
        <div className="grid gap-4 md:grid-cols-4 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>进行中计划</CardTitle>
              <CardDescription>康复 + 健身计划</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-blue-600">{data?.planStats.active}</p>
              <p className="text-sm text-gray-500 mt-2">个进行中计划</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>已完成计划</CardTitle>
              <CardDescription>康复 + 健身计划</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-green-600">{data?.planStats.completed}</p>
              <p className="text-sm text-gray-500 mt-2">个已完成计划</p>
            </CardContent>
          </Card>


          <Card>
            <CardHeader>
              <CardTitle>完成率</CardTitle>
              <CardDescription>已完成 / 总计划数</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-purple-600">{data?.completionRate}%</p>
              <p className="text-sm text-gray-500 mt-2">计划完成比例</p>
            </CardContent>
          </Card>
        </div>

        {/* Third Row Stats */}
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>手术记录</CardTitle>
              <CardDescription>平台记录的手术总数</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-purple-600">{data?.totalSurgeries}</p>
              <p className="text-sm text-gray-500 mt-2">条手术记录</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>管理员</CardTitle>
              <CardDescription>系统管理员数量</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-red-600">{data?.userStats.admins}</p>
              <p className="text-sm text-gray-500 mt-2">个管理员</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>普通用户</CardTitle>
              <CardDescription>注册用户数量</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-indigo-600">{data?.userStats.regularUsers}</p>
              <p className="text-sm text-gray-500 mt-2">个普通用户</p>
            </CardContent>
          </Card>
        </div>

        {/* Checkin Trend */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>打卡趋势</CardTitle>
            <CardDescription>近 7 天打卡次数统计</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-end justify-between gap-2">
              {data?.checkinTrend.map((item) => {
                const maxValue = Math.max(...(data?.checkinTrend.map(d => d.count) || [1]))
                const height = (item.count / maxValue) * 100
                return (
                  <div key={item.date} className="flex-1 flex flex-col items-center gap-2">
                    <div
                      className="w-full bg-primary rounded-t transition-all hover:bg-primary/80"
                      style={{ height: `${height}%` }}
                    />
                    <div className="text-xs text-gray-500 text-center">
                      {new Date(item.date).toLocaleDateString('zh-CN', { weekday: 'short' })}
                    </div>
                    <div className="text-xs font-medium">{item.count}</div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Top Exercises */}
        <Card>
          <CardHeader>
            <CardTitle>热门动作 TOP 5</CardTitle>
            <CardDescription>被打卡次数最多的训练动作</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data?.topExercises.map((exercise, index) => (
                <div key={exercise.name} className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{exercise.name}</p>
                  </div>
                  <div className="text-sm text-gray-500">{exercise.count} 次打卡</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
