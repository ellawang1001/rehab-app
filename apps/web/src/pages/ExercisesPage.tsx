import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { getRehabTemplates, getFitnessTemplates, type RehabTemplate } from '@/lib/resources.api'
import { createFitnessPlan } from '@/lib/fitness-plans.api'
import { generateRehabPlan } from '@/lib/rehab-plans.api'
import { LoadingPage } from '@/components/ui/Loading'
import { getTemplateName } from '@/lib/localization'

export default function ExercisesPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [rehabTemplates, setRehabTemplates] = useState<RehabTemplate[]>([])
  const [fitnessTemplates, setFitnessTemplates] = useState<RehabTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [creatingId, setCreatingId] = useState<string | null>(null)

  // 手术日期模态框状态
  const [showSurgeryModal, setShowSurgeryModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<RehabTemplate | null>(null)
  const [surgeryDate, setSurgeryDate] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const loadTemplates = async () => {
    setLoading(true)
    setError(null)
    try {
      const [rehabRes, fitnessRes] = await Promise.all([
        getRehabTemplates(),
        getFitnessTemplates(),
      ])
      setRehabTemplates(rehabRes.templates)
      setFitnessTemplates(fitnessRes.templates)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTemplates()
  }, [])

  // 开始锻炼计划
  const handleStartFitnessPlan = async (template: RehabTemplate) => {
    const templateName = i18n.language === 'zh' ? template.nameZh : (template.nameEn || template.nameZh || 'Unknown')
    if (!confirm(t('exercises.confirmStart', { name: templateName }))) {
      return
    }

    setCreatingId(template.id)
    try {
      await createFitnessPlan({ templateId: template.id })
      alert(t('exercises.planAdded', { name: templateName }))
      navigate('/my-plans')
    } catch (err: any) {
      const errorCode = err.error?.error || err.errorCode
      if (errorCode === 'DUPLICATE_REHAB_PLAN') {
        alert(t('errors.rehabPlanDuplicate'))
      } else {
        alert(err.message || t('errors.generic'))
      }
    } finally {
      setCreatingId(null)
    }
  }

  // 开始康复计划 - 打开手术日期模态框
  const handleStartRehabPlan = (template: RehabTemplate) => {
    setSelectedTemplate(template)
    setShowSurgeryModal(true)
  }

  // 确认手术日期，生成康复计划
  const handleConfirmSurgery = async () => {
    if (!surgeryDate) {
      alert(t('exercises.surgeryDateRequired'))
      return
    }

    if (!selectedTemplate || submitting) return

    setSubmitting(true)
    try {
      // 直接生成康复计划（不需要先创建 Surgery 记录）
      await generateRehabPlan({
        surgeryDate,
        templateId: selectedTemplate.id,
      })

      const templateName = i18n.language === 'zh' ? selectedTemplate.nameZh : (selectedTemplate.nameEn || selectedTemplate.nameZh || 'Unknown')
      alert(t('exercises.planAdded', { name: templateName }))
      setShowSurgeryModal(false)
      setSurgeryDate('')
      setSelectedTemplate(null)
      navigate('/my-plans')
    } catch (err: any) {
      console.error('创建康复计划失败:', err)
      const errorCode = err.error?.error || err.errorCode
      if (errorCode === 'DUPLICATE_REHAB_PLAN') {
        alert(t('errors.rehabPlanDuplicate'))
      } else if (errorCode === 'SURGERY_DATE_TOO_EARLY') {
        const details = err.error?.details || {}
        alert(t('errors.surgeryDateTooEarly', {
          weeks: details.maxEndWeek,
          date: details.maxStartDate
        }))
      } else {
        alert(err.message || t('errors.generic'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  // 过滤模板
  const filteredRehabTemplates = rehabTemplates
  const filteredFitnessTemplates = fitnessTemplates

  if (loading) {
    return <LoadingPage text={t('exercises.loading')} />
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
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
                <h1 className="text-2xl font-bold text-gradient">{t('app.name')}</h1>
                <p className="text-sm text-gray-600">{t('exercises.title')}</p>
              </div>
            </div>
            <nav className="flex items-center gap-4">
              <Link to="/dashboard">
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
        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-red-800 animate-pulse">
            {error}
          </div>
        )}

        {/* 上半部分：康复训练资源 */}
        <section className="mb-12 slide-up">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-gradient-to-b from-blue-400 to-blue-600 rounded-full"></span>
            <span className="text-gradient font-semibold">{t('exercises.optionalRehabPlans')}</span>
          </h3>
          {filteredRehabTemplates.length === 0 ? (
            <Card className="bg-white/80 backdrop-blur">
              <CardContent className="py-12 text-center text-gray-500">
                {t('exercises.noRehabPlans')}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredRehabTemplates.map((template) => (
                <Card key={template.id} className="bg-white/80 backdrop-blur card-hover">
                  <CardHeader>
                    <CardTitle className="text-lg">{getTemplateName(template, i18n.language)}</CardTitle>
                    <CardDescription>
                      {t('exercises.surgeryType')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {template.descriptionZh && (
                      <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                        {template.descriptionZh}
                      </p>
                    )}
                    {template.exercises && template.exercises.length > 0 && (
                      <p className="text-sm text-gray-500 mb-4">
                        {t('exercises.contains')} {template.exercises.length} {t('exercises.exercises')}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Link to={`/exercises/${template.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          {t('exercises.viewDetails')}
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-md"
                        onClick={() => handleStartRehabPlan(template)}
                        disabled={creatingId === template.id}
                      >
                        {creatingId === template.id ? t('exercises.processing') : t('exercises.startTraining')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* 锻炼资源 */}
        <section className="slide-up">
          <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
            <span className="w-1 h-6 bg-gradient-to-b from-purple-400 to-purple-600 rounded-full"></span>
            <span className="text-gradient font-semibold">{t('exercises.optionalFitnessPlans')}</span>
          </h3>
          {filteredFitnessTemplates.length === 0 ? (
            <Card className="bg-white/80 backdrop-blur">
              <CardContent className="py-12 text-center text-gray-500">
                {t('exercises.noFitnessPlans')}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredFitnessTemplates.map((template) => (
                <Card key={template.id} className="bg-white/80 backdrop-blur card-hover">
                  <CardHeader>
                    <CardTitle className="text-lg">{getTemplateName(template, i18n.language)}</CardTitle>
                    <CardDescription>
                      {t('myPlans.fitness')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {template.descriptionZh && (
                      <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                        {template.descriptionZh}
                      </p>
                    )}
                    {template.exercises && template.exercises.length > 0 && (
                      <p className="text-sm text-gray-500 mb-4">
                        {t('exercises.contains')} {template.exercises.length} {t('exercises.exercises')}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Link to={`/exercises/${template.id}`} className="flex-1">
                        <Button variant="outline" size="sm" className="w-full">
                          {t('exercises.viewDetails')}
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        className="flex-1 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-md"
                        onClick={() => handleStartFitnessPlan(template)}
                        disabled={creatingId === template.id}
                      >
                        {creatingId === template.id ? t('exercises.processing') : t('exercises.startTraining')}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* 手术日期输入模态框 */}
      {showSurgeryModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl scale-in">
            <h3 className="text-lg font-medium mb-4 text-gradient">{t('exercises.surgeryDate')}</h3>
            <p className="text-sm text-gray-600 mb-4">
              {t('exercises.surgeryDateDescription')}
            </p>
            <Input
              type="date"
              value={surgeryDate}
              onChange={(e) => setSurgeryDate(e.target.value)}
              className="mb-4 bg-white/80"
              lang={i18n.language === 'zh' ? 'zh-CN' : 'en-US'}
              max={new Date().toISOString().split('T')[0]}
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowSurgeryModal(false)
                  setSurgeryDate('')
                  setSelectedTemplate(null)
                }}
                disabled={submitting}
              >
                {t('common.cancel')}
              </Button>
              <Button
                className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                onClick={handleConfirmSurgery}
                disabled={submitting}
              >
                {submitting ? t('exercises.processing') : t('common.confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
