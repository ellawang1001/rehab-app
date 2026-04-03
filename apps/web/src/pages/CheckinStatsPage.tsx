import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { getCheckinStats, type CheckinStats } from '@/lib/checkins.api'
import { LoadingPage } from '@/components/ui/Loading'

export default function CheckinStatsPage() {
  const { t } = useTranslation()
  const [stats, setStats] = useState<CheckinStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const statsRes = await getCheckinStats()
      setStats(statsRes.stats)
    } catch (err) {
      console.error('加载统计数据失败:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <LoadingPage text={t('checkins.loading') || 'Loading...'} />
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gradient">康复助手</h1>
              <p className="text-sm text-gray-600">统计报表</p>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/checkins">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  今日打卡
                </Button>
              </Link>
              <Link to="/checkins/history">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  打卡历史
                </Button>
              </Link>
              <Link to="/">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  返回主页
                </Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 fade-in">
          <div className="bg-gradient-to-r from-green-500 to-teal-500 rounded-2xl p-6 text-white shadow-lg">
            <h2 className="text-2xl font-bold mb-1">训练统计</h2>
            <p className="text-sm opacity-90">查看您的打卡数据和进度分析</p>
          </div>
        </div>

        {/* 总览统计 */}
        {stats && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 slide-up">
              <Card className="bg-gradient-to-br from-blue-400 to-blue-500 border-0 text-white">
                <CardContent className="pt-6 text-center">
                  <div className="text-3xl font-bold">{stats.totalCheckins}</div>
                  <div className="text-sm text-blue-100 mt-1">总打卡次数</div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-green-400 to-green-500 border-0 text-white">
                <CardContent className="pt-6 text-center">
                  <div className="text-3xl font-bold">{stats.completedCheckins}</div>
                  <div className="text-sm text-green-100 mt-1">已完成打卡</div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-orange-400 to-orange-500 border-0 text-white">
                <CardContent className="pt-6 text-center">
                  <div className="text-3xl font-bold">{stats.streak}</div>
                  <div className="text-sm text-orange-100 mt-1">当前连续天数</div>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-purple-400 to-purple-500 border-0 text-white">
                <CardContent className="pt-6 text-center">
                  <div className="text-3xl font-bold">{stats.longestStreak || 0}</div>
                  <div className="text-sm text-purple-100 mt-1">最长连续天数</div>
                </CardContent>
              </Card>
            </div>

            {/* 周统计图表 - 使用 API 返回的每周完成率数据 */}
            <Card className="mb-8 bg-white/80 backdrop-blur slide-up">
              <CardHeader>
                <CardTitle className="text-gradient">近 8 周完成率趋势</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.weeklyCompletionRates && stats.weeklyCompletionRates.length > 0 ? (
                  <div className="flex items-end justify-between h-48 gap-2">
                    {stats.weeklyCompletionRates.map((item, index) => {
                      const height = item.rate * 100
                      return (
                        <div key={index} className="flex-1 flex flex-col items-center gap-2">
                          <div className="text-xs text-gray-500 font-medium">{Math.round(item.rate * 100)}%</div>
                          <div
                            className="w-full bg-gradient-to-t from-green-500 to-teal-500 rounded-t transition-all hover:from-green-600 hover:to-teal-600"
                            style={{ height: `${height}%`, minHeight: item.rate > 0 ? '8px' : '0' }}
                          />
                          <div className="text-xs text-gray-500">{item.week}</div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center text-gray-500 py-12">
                    暂无统计数据
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 完成率分析 */}
            <Card className="bg-white/80 backdrop-blur slide-up">
              <CardHeader>
                <CardTitle className="text-gradient">打卡完成率</CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const completionRate = stats.completionRate || 0
                  return (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">完成率</span>
                        <span className="text-2xl font-bold text-gradient">{completionRate}%</span>
                      </div>
                      <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden shadow-inner">
                        <div
                          className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-500"
                          style={{ width: `${completionRate}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-sm text-gray-500">
                        <span>已完成：{stats.completedCheckins || 0}</span>
                        <span>未打卡：{stats.missedCheckins || 0}</span>
                        <span>已跳过：{stats.skippedCheckins || 0}</span>
                      </div>
                    </div>
                  )
                })()}
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </div>
  )
}
