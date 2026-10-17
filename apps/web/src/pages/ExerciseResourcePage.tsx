import { displayError } from '@/lib/errors'
import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { getExercises, type Exercise } from '@/lib/exercises.api'
import { getExerciseName } from '@/lib/localization'

export default function ExerciseResourcePage() {
  const { t, i18n } = useTranslation()
  const [searchParams] = useSearchParams()
  const initialType = searchParams.get('type') || 'all'

  const [exercises, setExercises] = useState<Exercise[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>(initialType)

  // 加载动作列表
  const loadExercises = async () => {
    setLoading(true)
    setError(null)
    try {
      const params: any = {}
      if (filterType !== 'all') {
        params.type = filterType
      }
      if (searchTerm) {
        params.search = searchTerm
      }

      const { exercises } = await getExercises(params)
      setExercises(exercises)
    } catch (err) {
      setError(err instanceof Error ? displayError(err.message) : t('common.error'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadExercises()
  }, [filterType])

  // 处理搜索
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    loadExercises()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">
                {filterType === 'REHAB' ? t('exercises.surgeryType') : filterType === 'FITNESS' ? t('myPlans.fitness') : t('exercises.title')}
              </h1>
              <p className="text-sm text-gray-600">{t('exercises.title')}</p>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
                {t('dashboard.welcome')}
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* 类型切换 */}
        <div className="mb-6">
          <div className="flex gap-2">
            <Button
              variant={filterType === 'all' ? 'default' : 'outline'}
              onClick={() => setFilterType('all')}
            >
              {i18n.language === 'zh' ? '全部' : 'All'}
            </Button>
            <Button
              variant={filterType === 'REHAB' ? 'default' : 'outline'}
              onClick={() => setFilterType('REHAB')}
            >
              {i18n.language === 'zh' ? '恢复训练' : 'Recovery training'}
            </Button>
            <Button
              variant={filterType === 'FITNESS' ? 'default' : 'outline'}
              onClick={() => setFilterType('FITNESS')}
            >
              {i18n.language === 'zh' ? '锻炼' : 'Workouts'}
            </Button>
          </div>
        </div>

        {/* 搜索 */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex gap-4">
              <div className="flex-1">
                <Input
                  type="text"
                  placeholder={i18n.language === 'zh' ? '搜索动作名称...' : 'Search exercises...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button type="submit" variant="outline">
                {i18n.language === 'zh' ? '搜索' : 'Search'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-800">
            {error}
          </div>
        )}

        {/* Exercise List */}
        {loading ? (
          <div className="text-center py-12 text-gray-500">{t('common.loading')}</div>
        ) : exercises.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-gray-500">
              {t('exercises.noRehabPlans')}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {exercises.map((exercise) => (
              <Card key={exercise.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{getExerciseName(exercise, i18n.language)}</CardTitle>
                    <span className={`inline-block px-2 py-1 rounded text-xs ${
                      exercise.type === 'REHAB'
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {exercise.type === 'REHAB' ? t('templateDetail.rehabTraining') : t('templateDetail.fitness')}
                    </span>
                  </div>
                  <CardDescription>{i18n.language === 'zh' ? exercise.nameEn : exercise.nameZh}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                    {exercise.descriptionZh}
                  </p>
                  {exercise.mediaUrl && (
                    <div className="mb-4">
                      <img
                        src={exercise.mediaUrl}
                        alt={exercise.nameZh}
                        className="w-full h-32 object-cover rounded-md"
                      />
                    </div>
                  )}
                  {exercise.videoUrl && (
                    <div className="mb-4">
                      <video
                        src={exercise.videoUrl}
                        controls
                        className="w-full h-32 object-cover rounded-md"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
