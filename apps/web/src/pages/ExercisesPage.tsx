import { useState, lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useRehabTemplates, useFitnessTemplates, prefetchTemplateDetail } from '@/hooks/useTemplateList'
import { useGenerateRehabPlan } from '@/hooks/useRehabPlans'
import { useCreateFitnessPlan } from '@/hooks/useFitnessPlans'
import { PlanListSkeleton } from '@/components/skeletons'
import { getTemplateName } from '@/lib/localization'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/ui/Toast'

// Lazy load 手术日期选择器
const DatePickerComponent = lazy(() => import('@/components/ui/DatePicker').then(module => ({
  default: module.DatePickerComponent
})))

export default function ExercisesPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const { showToast, ToastComponent } = useToast()

  // Tab 状态 - 支持 URL 参数设置默认激活的 Tab
  const [activeTab, setActiveTab] = useState<'rehab' | 'fitness'>(
    (searchParams.get('tab') as 'rehab' | 'fitness') || 'rehab'
  )
  const [creatingId, setCreatingId] = useState<string | null>(null)

  // React Query hooks - 按需加载对应类型的数据
  const { data: rehabTemplates = [], isLoading: rehabLoading } = useRehabTemplates({
    enabled: activeTab === 'rehab'
  })
  const { data: fitnessTemplates = [], isLoading: fitnessLoading } = useFitnessTemplates({
    enabled: activeTab === 'fitness'
  })
  const generateRehabPlan = useGenerateRehabPlan()
  const createFitnessPlan = useCreateFitnessPlan()

  // 手术日期模态框状态
  const [showSurgeryModal, setShowSurgeryModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)
  const [surgeryDate, setSurgeryDate] = useState('')

  // 预取模板详情（鼠标悬停时）
  const handleMouseEnterCard = (templateId: string) => {
    prefetchTemplateDetail(queryClient, templateId)
  }

  // 数据加载中（只检查当前 Tab 的数据）
  const isDataLoading = activeTab === 'rehab' ? rehabLoading : fitnessLoading

  // 开始锻炼计划
  const handleStartFitnessPlan = async (template: RehabTemplate) => {
    const templateName = i18n.language === 'zh' ? template.nameZh : (template.nameEn || template.nameZh || 'Unknown')
    if (!confirm(t('exercises.confirmStart', { name: templateName }))) {
      return
    }

    setCreatingId(template.id)
    try {
      await createFitnessPlan.mutateAsync({ templateId: template.id })
      showToast(t('exercises.planAdded', { name: templateName }), 'success')
      navigate('/my-plans')
    } catch (err: any) {
      const errorCode = err.error?.error || err.errorCode
      if (errorCode === 'DUPLICATE_REHAB_PLAN') {
        showToast(t('errors.rehabPlanDuplicate'), 'error')
      } else {
        showToast(err.message || t('errors.generic'), 'error')
      }
    } finally {
      setCreatingId(null)
    }
  }

  // 开始康复计划 - 打开手术日期模态框
  const handleStartRehabPlan = (template: RehabTemplate) => {
    setSelectedTemplate(template.id)
    setShowSurgeryModal(true)
  }

  // 确认手术日期，生成康复计划
  const handleConfirmSurgery = async () => {
    if (!surgeryDate) {
      showToast(t('exercises.surgeryDateRequired'), 'error')
      return
    }

    // 验证日期不能超过今天
    const today = new Date().toISOString().split('T')[0]
    if (surgeryDate > today) {
      showToast(t('exercises.surgeryDateFuture'), 'error')
      return
    }

    if (!selectedTemplate || generateRehabPlan.isPending) return

    try {
      await generateRehabPlan.mutateAsync({
        surgeryDate,
        templateId: selectedTemplate,
      })

      const template = rehabTemplates.find(t => t.id === selectedTemplate)
      const templateName = template ? getTemplateName(template, i18n.language) : 'Unknown'
      showToast(t('exercises.planAdded', { name: templateName }), 'success')
      setShowSurgeryModal(false)
      setSurgeryDate('')
      setSelectedTemplate(null)
      navigate('/my-plans')
    } catch (err: any) {
      console.error('创建康复计划失败:', err)
      const errorCode = err.error?.error || err.errorCode
      if (errorCode === 'DUPLICATE_REHAB_PLAN') {
        showToast(t('errors.rehabPlanDuplicate'), 'error')
      } else if (errorCode === 'SURGERY_DATE_TOO_EARLY') {
        const details = err.error?.details || {}
        showToast(t('errors.surgeryDateTooEarly', {
          weeks: details.maxEndWeek,
          date: details.maxStartDate
        }), 'error')
      } else {
        showToast(err.message || t('errors.generic'), 'error')
      }
    }
  }

  if (isDataLoading) {
    return (
      <div className="min-h-screen gradient-bg">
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
                  <p className="text-sm text-muted-foreground">{t('exercises.title')}</p>
                </div>
              </div>
            </div>
          </div>
        </header>
        <main className="container mx-auto px-4 py-8">
          <PlanListSkeleton count={6} />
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
                <p className="text-sm text-muted-foreground">{t('exercises.title')}</p>
              </div>
            </div>
            <nav className="flex items-center gap-4">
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
        {/* Tab 切换器 - 分段控制器 */}
        <div className="mb-8">
          <div className="flex p-1 bg-gray-200 rounded-xl shadow-inner">
            <button
              onClick={() => setActiveTab('rehab')}
              className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${
                activeTab === 'rehab'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-300/50'
              }`}
            >
              {t('checkins.statsPage.rehabPlans')}
            </button>
            <button
              onClick={() => setActiveTab('fitness')}
              className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all duration-200 shadow-sm ${
                activeTab === 'fitness'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-300/50'
              }`}
            >
              {t('checkins.statsPage.fitnessPlans')}
            </button>
          </div>
        </div>

        {/* 康复训练资源 - 只在激活时渲染 */}
        {activeTab === 'rehab' && (
          <section className="slide-up">
            {rehabTemplates.length === 0 ? (
              <Card className="bg-white border-gray-200">
                <CardContent className="py-12 text-center text-muted-foreground">
                  {t('exercises.noRehabPlans')}
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {rehabTemplates.map((template) => (
                  <Card
                    key={template.id}
                    className="bg-white border-gray-200 card-hover"
                    onMouseEnter={() => handleMouseEnterCard(template.id)}
                  >
                    <CardHeader>
                      <CardTitle className="text-lg">{getTemplateName(template, i18n.language)}</CardTitle>
                      <CardDescription className="text-muted-foreground">
                        {t('exercises.surgeryType')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {template.descriptionZh && (
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                          {template.descriptionZh}
                        </p>
                      )}
                      {template.exercises && template.exercises.length > 0 && (
                        <p className="text-sm text-muted-foreground mb-4">
                          {t('exercises.contains')} {template.exercises.length} {t('exercises.exercises')}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Link to={`/exercises/${template.id}?from=rehab`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full">
                            {t('exercises.viewDetails')}
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-md"
                          onClick={() => handleStartRehabPlan(template)}
                          disabled={creatingId === template.id || generateRehabPlan.isPending}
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
        )}

        {/* 锻炼资源 - 只在激活时渲染 */}
        {activeTab === 'fitness' && (
          <section className="slide-up">
            {fitnessTemplates.length === 0 ? (
              <Card className="bg-white border-gray-200">
                <CardContent className="py-12 text-center text-muted-foreground">
                  {t('exercises.noFitnessPlans')}
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {fitnessTemplates.map((template) => (
                  <Card
                    key={template.id}
                    className="bg-white border-gray-200 card-hover"
                    onMouseEnter={() => handleMouseEnterCard(template.id)}
                  >
                    <CardHeader>
                      <CardTitle className="text-lg">{getTemplateName(template, i18n.language)}</CardTitle>
                      <CardDescription className="text-muted-foreground">
                        {t('myPlans.fitness')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {template.descriptionZh && (
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                          {template.descriptionZh}
                        </p>
                      )}
                      {template.exercises && template.exercises.length > 0 && (
                        <p className="text-sm text-muted-foreground mb-4">
                          {t('exercises.contains')} {template.exercises.length} {t('exercises.exercises')}
                        </p>
                      )}
                      <div className="flex gap-2">
                        <Link to={`/exercises/${template.id}?from=fitness`} className="flex-1">
                          <Button variant="outline" size="sm" className="w-full">
                            {t('exercises.viewDetails')}
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          className="flex-1 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-md"
                          onClick={() => handleStartFitnessPlan(template)}
                          disabled={creatingId === template.id || createFitnessPlan.isPending}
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
        )}
      </main>

      {/* 手术日期输入模态框 */}
      {showSurgeryModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 fade-in">
          <div className="bg-white dark:bg-[#1E1E1E] rounded-2xl max-w-md w-full p-6 shadow-2xl scale-in">
            <h3 className="text-lg font-medium mb-4 text-primary">{t('exercises.surgeryDate')}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {t('exercises.surgeryDateDescription')}
            </p>
            <Suspense fallback={<div className="h-32 flex items-center justify-center">{t('common.loading')}...</div>}>
              <DatePickerComponent
                value={surgeryDate}
                onChange={setSurgeryDate}
                maxDate={new Date()}
                minDate={new Date('1950-01-01')}
                language={i18n.language === 'zh' ? 'zh' : 'en'}
                placeholder={i18n.language === 'zh' ? '选择手术日期' : 'Select surgery date'}
                className="mb-4"
              />
            </Suspense>
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowSurgeryModal(false)
                  setSurgeryDate('')
                  setSelectedTemplate(null)
                }}
                disabled={generateRehabPlan.isPending}
              >
                {t('common.cancel')}
              </Button>
              <Button
                className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                onClick={handleConfirmSurgery}
                disabled={generateRehabPlan.isPending}
              >
                {generateRehabPlan.isPending ? t('exercises.processing') : t('common.confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Toast 通知 */}
      {ToastComponent}
    </div>
  )
}

interface RehabTemplate {
  id: string
  nameZh: string
  nameEn: string
  rehabType: 'REHAB' | 'FITNESS'
  descriptionZh: string | null
  descriptionEn: string | null
  isActive: boolean
  exercises?: any[]
}
