import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { getUserCheckins, deleteCheckin, type DailyCheckin } from '@/lib/checkins.api'
import { LoadingPage } from '@/components/ui/Loading'

export default function CheckinHistoryPage() {
  const { t, i18n } = useTranslation()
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
    if (!confirm(t('checkinHistory.confirmDelete'))) return

    setDeletingId(id)
    try {
      await deleteCheckin(id)
      setCheckins(checkins.filter(c => c.id !== id))
    } catch (err) {
      alert(err instanceof Error ? err.message : t('checkinHistory.deleteFailed'))
    } finally {
      setDeletingId(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US', {
      month: 'long',
      day: 'numeric',
      weekday: 'short',
    })
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      COMPLETED: t('checkins.stats.completed'),
      SKIPPED: t('checkins.stats.skipped'),
      MISSED: t('checkins.stats.missed'),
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
              <h1 className="text-2xl font-bold text-gradient">{t('app.name')}</h1>
              <p className="text-sm text-gray-600">{t('checkinHistory.title')}</p>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/checkins">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  {t('checkins.title')}
                </Button>
              </Link>
              <Link to="/checkins/stats">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
                  {t('checkins.stats.title')}
                </Button>
              </Link>
              <Link to="/">
                <Button variant="outline" className="bg-white/80 backdrop-blur">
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
          <h2 className="text-xl font-semibold text-gradient">{t('checkinHistory.title')}</h2>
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
              {t('checkinHistory.noRecords')}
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
                        <h4 className="font-medium">{t('checkinHistory.planCheckin')}</h4>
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
                        {checkin.planType === 'REHAB' ? t('checkinHistory.rehabPlan') : t('checkinHistory.fitnessPlan')}
                      </p>
                      <div className="flex gap-4 mt-2 text-sm text-gray-600 flex-wrap">
                        <span>📅 {formatDate(checkin.scheduledDate)}</span>
                        {checkin.rating && (
                          <span>⭐ {t('checkinHistory.rating')}：{checkin.rating}/5</span>
                        )}
                        {checkin.painLevel && (
                          <span>😌 {t('checkinHistory.painLevel')}：{checkin.painLevel}/10</span>
                        )}
                      </div>
                      {checkin.notes && (
                        <p className="text-sm text-gray-500 mt-2">{checkin.notes}</p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (confirm(t('checkinHistory.confirmDelete'))) {
                          handleDelete(checkin.id)
                        }
                      }}
                      disabled={deletingId === checkin.id}
                    >
                      {deletingId === checkin.id ? t('checkinHistory.deleting') : t('checkinHistory.delete')}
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
