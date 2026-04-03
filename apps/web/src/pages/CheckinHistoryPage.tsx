import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { getUserCheckins, deleteCheckin, type DailyCheckin } from '@/lib/checkins.api'
import { LoadingPage } from '@/components/ui/Loading'

export default function CheckinHistoryPage() {
  const { t } = useTranslation()
  const [checkins, setCheckins] = useState<DailyCheckin[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('all')

  const loadCheckins = async () => {
    setLoading(true)
    setError(null)
    try {
      const { checkins } = await getUserCheckins()
      setCheckins(checkins)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCheckins()
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这条打卡记录吗？')) return

    setDeletingId(id)
    try {
      await deleteCheckin(id)
      setCheckins(checkins.filter(c => c.id !== id))
    } catch (err) {
      alert(err instanceof Error ? err.message : '删除失败')
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('zh-CN', {
      month: 'long',
      day: 'numeric',
      weekday: 'short',
    })
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      COMPLETED: '已完成',
      SKIPPED: '已跳过',
      MISSED: '未打卡',
    }
    return labels[status] || status
  }

  const filteredCheckins = filter === 'all'
    ? checkins
    : checkins.filter(c => c.status === filter)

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
              <p className="text-sm text-gray-600">打卡历史</p>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/checkins">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  今日打卡
                </Button>
              </Link>
              <Link to="/checkins/stats">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  统计报表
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
        <div className="flex items-center justify-between mb-6 fade-in">
          <h2 className="text-xl font-semibold text-gradient">打卡历史</h2>
          <div className="flex gap-2">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('all')}
              className={filter === 'all' ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white' : ''}
            >
              全部
            </Button>
            <Button
              variant={filter === 'COMPLETED' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('COMPLETED')}
              className={filter === 'COMPLETED' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' : ''}
            >
              已完成
            </Button>
            <Button
              variant={filter === 'MISSED' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('MISSED')}
              className={filter === 'MISSED' ? 'bg-gradient-to-r from-red-500 to-red-600 text-white' : ''}
            >
              未打卡
            </Button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-800 animate-pulse">
            {error}
          </div>
        )}

        {/* Checkins List */}
        {filteredCheckins.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur">
            <CardContent className="py-12 text-center text-gray-500">
              暂无打卡记录
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4 slide-up">
            {filteredCheckins.map((checkin) => (
              <Card key={checkin.id} className="bg-white/80 backdrop-blur card-hover">
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">计划打卡</h4>
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs ${
                            checkin.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
                            checkin.status === 'MISSED' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {getStatusLabel(checkin.status)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">
                        {checkin.planType === 'REHAB' ? '康复计划' : '锻炼计划'}
                      </p>
                      <div className="flex gap-4 mt-2 text-sm text-gray-600">
                        <span>📅 {formatDate(checkin.scheduledDate)}</span>
                        {checkin.rating && (
                          <span>⭐ 评分：{checkin.rating}/5</span>
                        )}
                        {checkin.painLevel && (
                          <span>😌 疼痛等级：{checkin.painLevel}/10</span>
                        )}
                      </div>
                      {checkin.notes && (
                        <p className="text-sm text-gray-500 mt-2">{checkin.notes}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(checkin.id)}
                      disabled={deletingId === checkin.id}
                    >
                      {deletingId === checkin.id ? '删除中...' : '删除'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
