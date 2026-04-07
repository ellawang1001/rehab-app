import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useTemplateDetail } from '@/hooks/useTemplateList'
import { DetailPageSkeleton } from '@/components/skeletons'
import { getTemplateName, getExerciseName, getDailyFrequency, getSetsReps } from '@/lib/localization'
import { useToast } from '@/components/ui/Toast'
import { useCallback, memo } from 'react'

import { API_BASE_URL } from '@/lib/api-config'

// 头部组件
const PageHeader = memo(() => {
  const { t } = useTranslation()
  return (
    <header className="glass border-b sticky top-0 z-50">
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
            <div>
              <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
            </div>
          </div>
          <nav className="flex items-center gap-4">
            <Link to="/exercises">
              <Button variant="outline">
                {t('templateDetail.backToList')}
              </Button>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  )
})

// 训练计划卡片组件
const WeekCard = memo(function WeekCard({
  weekKey,
  weekExercises,
  index,
  i18n,
  t,
}: {
  weekKey: string
  weekExercises: any[]
  index: number
  i18n: { language: string }
  t: (key: string, options?: Record<string, any>) => string
}) {
  return (
    <Card key={weekKey} className="overflow-hidden bg-white/80 backdrop-blur">
      <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 border-b">
        <div className="flex items-center gap-3">
          <div className="flex-shrink-0 w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center font-bold text-lg">
            {index + 1}
          </div>
          <div>
            <CardTitle className="text-lg">{weekKey}</CardTitle>
            <CardDescription>
              {t('templateDetail.totalExercises', { count: weekExercises.length })}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y">
          {weekExercises.map((te, exerciseIndex) => (
            <ExerciseItem
              key={te.id}
              te={te}
              exerciseIndex={exerciseIndex}
              i18n={i18n}
              t={t}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
})

// 单个动作组件
const ExerciseItem = memo(function ExerciseItem({
  te,
  exerciseIndex,
  i18n,
  t,
}: {
  te: any
  exerciseIndex: number
  i18n: { language: string }
  t: (key: string) => string
}) {
  const getExerciseDescription = useCallback(() => {
    return i18n.language === 'zh' ? te.exercise.descriptionZh : (te.exercise.descriptionEn || te.exercise.descriptionZh)
  }, [i18n.language, te.exercise.descriptionZh, te.exercise.descriptionEn])

  const getMediaUrl = useCallback(() => {
    return te.exercise.mediaUrl?.startsWith('/') ? `${API_BASE_URL}${te.exercise.mediaUrl}` : te.exercise.mediaUrl
  }, [te.exercise.mediaUrl])

  const getVideoUrl = useCallback(() => {
    return te.exercise.videoUrl?.startsWith('/') ? `${API_BASE_URL}${te.exercise.videoUrl}` : te.exercise.videoUrl
  }, [te.exercise.videoUrl])

  return (
    <div className="p-6 hover:bg-gray-50 transition-colors border-b last:border-b-0">
      <div className="flex items-start gap-3 mb-4">
        <div className="flex-shrink-0 w-8 h-8 bg-gray-200 text-gray-700 rounded-full flex items-center justify-center text-sm font-medium">
          {exerciseIndex + 1}
        </div>
        <div className="flex-1">
          <p className="font-medium text-lg text-gray-900">
            {getExerciseName(te.exercise, i18n.language)}
          </p>
        </div>
      </div>

      {getExerciseDescription() && (
        <p className="text-gray-700 mb-4 ml-11">
          {getExerciseDescription()}
        </p>
      )}

      <div className="flex flex-wrap gap-3 mb-4 ml-11">
        {(te.dailyFrequencyZh || te.dailyFrequencyEn) && (
          <span className="inline-flex items-center px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm">
            📅 {getDailyFrequency(te.dailyFrequencyZh, te.dailyFrequencyEn, i18n.language)}
          </span>
        )}
        {(te.setsRepsZh || te.setsRepsEn) && (
          <span className="inline-flex items-center px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm">
            💪 {getSetsReps(te.setsRepsZh, te.setsRepsEn, i18n.language)}
          </span>
        )}
      </div>

      {(te.exercise.mediaUrl || te.exercise.videoUrl) && (
        <div className="border-t pt-4 mt-4 ml-11">
          <div className="flex flex-wrap gap-6">
            {te.exercise.mediaUrl && (
              <div>
                <p className="text-sm text-gray-500 mb-2">{t('templateDetail.exerciseDemoImage')}</p>
                <img
                  src={getMediaUrl()}
                  alt={te.exercise.nameZh}
                  className="w-56 h-56 object-cover rounded-lg border shadow-sm"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                  }}
                />
              </div>
            )}
            {te.exercise.videoUrl && (
              <div>
                <p className="text-sm text-gray-500 mb-2">{t('templateDetail.tutorialVideo')}</p>
                <a
                  href={getVideoUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center w-56 h-56 bg-gray-100 hover:bg-gray-200 rounded-lg border-2 border-dashed border-gray-300 transition-colors group"
                >
                  <div className="text-center">
                    <svg className="w-16 h-16 mx-auto text-gray-400 group-hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-gray-600 mt-2">{t('templateDetail.clickToWatchVideo')}</p>
                  </div>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
})

export default function UserRehabTemplateDetailPage() {
  const { t, i18n } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { data: template, isLoading } = useTemplateDetail(id || null)
  const { showToast, ToastComponent } = useToast()

  const fromTab = (searchParams.get('from') as 'rehab' | 'fitness') || 'rehab'

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <PageHeader />
        <main className="container mx-auto px-4 py-8">
          <DetailPageSkeleton />
        </main>
      </div>
    )
  }

  if (!template) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <Card className="max-w-md bg-white/80 backdrop-blur">
          <CardHeader>
            <CardTitle>{t('templateDetail.loadFailed')}</CardTitle>
            <CardDescription>{t('templateDetail.templateNotExist')}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate(`/exercises?tab=${fromTab}`)}>
              {t('templateDetail.back')}
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const sortedExercises = [...(template.exercises || [])].sort((a, b) => a.startWeek - b.startWeek)

  const exercisesByWeek = new Map<string, typeof sortedExercises>()
  sortedExercises.forEach((exercise) => {
    const weekKey = t('templateDetail.weekRange', { start: exercise.startWeek, end: exercise.endWeek })
    const existing = exercisesByWeek.get(weekKey) || []
    existing.push(exercise)
    exercisesByWeek.set(weekKey, existing)
  })

  const isRehab = template.rehabType === 'REHAB'
  const listPath = `/exercises?tab=${fromTab}`

  return (
    <div className="min-h-screen gradient-bg">
      <PageHeader />

      <main className="container mx-auto px-4 py-8">
        {/* 模板信息卡片 */}
        <Card className="mb-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 text-gray-800 shadow-lg slide-up">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="text-2xl text-blue-900">{getTemplateName(template, i18n.language)}</CardTitle>
              </div>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                isRehab ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
              }`}>
                {isRehab ? t('templateDetail.rehabTraining') : t('templateDetail.fitness')}
              </span>
            </div>
          </CardHeader>
          {template.exercises && template.exercises.length > 0 && (
            <CardContent>
              <div className="flex items-center gap-6 text-sm text-blue-800">
                <div>
                  <span className="font-medium">{t('templateDetail.containsExercises')}：</span>
                  <span>{template.exercises.length} {t('templateDetail.exercisesCount')}</span>
                </div>
              </div>
            </CardContent>
          )}
        </Card>

        {/* 计划说明 */}
        {template.descriptions && template.descriptions.length > 0 && (
          <div className="mb-6 space-y-4">
            <h2 className="text-lg font-semibold">{t('templateDetail.planDescription')}</h2>
            {template.descriptions.map((desc) => (
              <Card key={desc.id} className="bg-white/80 backdrop-blur slide-up">
                <CardHeader>
                  <CardTitle>{i18n.language === 'zh' ? desc.titleZh : (desc.titleEn || desc.titleZh)}</CardTitle>
                </CardHeader>
                <CardContent>
                  {(i18n.language === 'zh' ? desc.contentZh : desc.contentEn) && (
                    <p className="text-gray-700 whitespace-pre-line mb-4">
                      {i18n.language === 'zh' ? desc.contentZh : (desc.contentEn || desc.contentZh)}
                    </p>
                  )}
                  {desc.imageUrl && (
                    <div className="mt-4">
                      <img
                        src={desc.imageUrl.startsWith('/') ? `${API_BASE_URL}${desc.imageUrl}` : desc.imageUrl}
                        alt={i18n.language === 'zh' ? desc.titleZh : (desc.titleEn || desc.titleZh)}
                        className="w-56 h-56 object-cover rounded-lg border shadow-sm bg-gray-100"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement
                          target.style.display = 'none'
                        }}
                      />
                    </div>
                  )}
                  {desc.videoUrl && (
                    <div className="mt-4">
                      <a
                        href={desc.videoUrl.startsWith('/') ? `${API_BASE_URL}${desc.videoUrl}` : desc.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-blue-600 hover:underline"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {t('templateDetail.viewRelatedVideo')}
                      </a>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* 周训练计划 */}
        {template.exercises && template.exercises.length > 0 ? (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold mb-4">{t('templateDetail.trainingPlanDetails')}</h2>

            {Array.from(exercisesByWeek.entries()).map(([weekKey, weekExercises], index) => (
              <WeekCard
                key={weekKey}
                weekKey={weekKey}
                weekExercises={weekExercises}
                index={index}
                i18n={i18n}
                t={t}
              />
            ))}
          </div>
        ) : (
          <Card className="bg-white/80 backdrop-blur slide-up">
            <CardContent className="py-12 text-center text-gray-500">
              {t('templateDetail.noExercises')}
            </CardContent>
          </Card>
        )}

        {/* 返回按钮 */}
        <div className="mt-8 flex justify-center slide-up">
          <Link to={listPath}>
            <Button variant="outline">
              {t('templateDetail.backToList')}
            </Button>
          </Link>
        </div>
      </main>

      {/* Toast 通知 */}
      {ToastComponent}
    </div>
  )
}
