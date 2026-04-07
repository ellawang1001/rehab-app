import { useState, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useCheckinHistory, useDeleteCheckin } from '@/hooks/useCheckins'
import { CheckinListSkeleton } from '@/components/skeletons'

export default function CheckinHistoryPage() {
  const { t, i18n } = useTranslation()
  const { data: checkins = [], isLoading } = useCheckinHistory()
  const deleteCheckin = useDeleteCheckin()
  const [filter, setFilter] = useState<string>('all')

  // 格式化日期 - 使用 useCallback 缓存函数引用
  const formatDate = useCallback((dateString: string) => {
    return new Date(dateString).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US', {
      month: 'long',
      day: 'numeric',
      weekday: 'short',
    })
  }, [i18n.language])

  const getStatusLabel = useCallback((status: string) => {
    const labels: Record<string, string> = {
      COMPLETED: t('checkins.stats.completed'),
      SKIPPED: t('checkins.stats.skipped'),
      MISSED: t('checkins.stats.missed'),
    }
    return labels[status] || status
  }, [t])

  const handleDelete = useCallback(async (id: string) => {
    if (!confirm(t('checkinHistory.confirmDelete'))) return
    await deleteCheckin.mutateAsync(id)
  }, [deleteCheckin, t])

  // 过滤打卡记录 - 使用 useMemo 避免每次渲染重新计算
  const filteredCheckins = useMemo(() =>
    filter === 'all' ? checkins : checkins.filter(c => c.status === filter),
    [checkins, filter]
  )

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
                <p className="text-sm text-muted-foreground">{t('checkinHistory.title')}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <CheckinListSkeleton count={5} />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="glass border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
              <p className="text-sm text-muted-foreground">{t('checkinHistory.title')}</p>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/checkins">
                <Button variant="outline">
                  {t('checkins.title')}
                </Button>
              </Link>
              <Link to="/checkins/stats">
                <Button variant="outline">
                  {t('checkins.stats.title')}
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button variant="outline">
                  {t('common.backToHome')}
                </Button>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 fade-in">
          <h2 className="text-xl font-semibold text-primary">{t('checkinHistory.title')}</h2>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('all')}
              className={filter === 'all' ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white' : ''}
            >
              {t('checkinHistory.all')}
            </Button>
            <Button
              variant={filter === 'COMPLETED' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('COMPLETED')}
              className={filter === 'COMPLETED' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white' : ''}
            >
              {t('checkinHistory.completed')}
            </Button>
            <Button
              variant={filter === 'MISSED' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('MISSED')}
              className={filter === 'MISSED' ? 'bg-gradient-to-r from-red-500 to-red-600 text-white' : ''}
            >
              {t('checkinHistory.missed')}
            </Button>
          </div>
        </div>

        {/* Checkins List */}
        {filteredCheckins.length === 0 ? (
          <Card className="bg-white border-gray-200">
            <CardContent className="py-12 text-center text-muted-foreground">
              {t('checkinHistory.noRecords')}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4 slide-up">
            {filteredCheckins.map((checkin) => (
              <Card key={checkin.id} className="bg-white border-gray-200 card-hover">
                <CardContent className="py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">{t('checkinHistory.planCheckin')}</h4>
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs ${
                            checkin.status === 'COMPLETED'
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : checkin.status === 'MISSED'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                          }`}
                        >
                          {getStatusLabel(checkin.status)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {checkin.planType === 'REHAB' ? t('checkinHistory.rehabPlan') : t('checkinHistory.fitnessPlan')}
                      </p>
                      <div className="flex gap-4 mt-2 text-sm text-muted-foreground flex-wrap">
                        <span>📅 {formatDate(checkin.scheduledDate)}</span>
                        {checkin.rating && (
                          <span>⭐ {t('checkinHistory.rating')}：{checkin.rating}/5</span>
                        )}
                        {checkin.painLevel && (
                          <span>😌 {t('checkinHistory.painLevel')}：{checkin.painLevel}/10</span>
                        )}
                      </div>
                      {checkin.notes && (
                        <p className="text-sm text-muted-foreground mt-2">{checkin.notes}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(checkin.id)}
                      disabled={deleteCheckin.isPending}
                    >
                      {deleteCheckin.isPending ? t('checkinHistory.deleting') : t('checkinHistory.delete')}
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
