import { useState, lazy, Suspense, memo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { useTemplates } from '@/hooks/useTemplateList'
import { useGenerateRehabPlan } from '@/hooks/useRehabPlans'
import { useCreateFitnessPlan } from '@/hooks/useFitnessPlans'
import { PlanListSkeleton } from '@/components/skeletons'
import { getTemplateName } from '@/lib/localization'
import { useToast } from '@/components/ui/Toast'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'
import type { TemplateListData } from '@/lib/resources.api'
import { getUserTimezone, toLocalDateStr } from '@/lib/timezone'

// Lazy load 手术日期选择器
const DatePickerComponent = lazy(() => import('@/components/ui/DatePicker').then(module => ({
  default: module.DatePickerComponent
})))

// 计划卡片组件 - 避免不必要的重新渲染
const TemplateCard = memo(function TemplateCard({
  template,
  onStartRehab,
  onStartFitness,
  isProcessing,
}: {
  template: TemplateListData
  onStartRehab: (t: TemplateListData) => void
  onStartFitness: (t: TemplateListData) => void
  isProcessing: boolean
}) {
  const { t, i18n } = useTranslation()
  const isRehab = template.rehabType === 'REHAB'

  return (
    <Card className="bg-white border-gray-200 card-hover">
      <CardHeader>
        <CardTitle className="text-lg">{getTemplateName(template, i18n.language)}</CardTitle>
        <CardDescription className="text-muted-foreground">
          {isRehab ? t('exercises.surgeryType') : t('myPlans.fitness')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {template.descriptionZh && (
          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
            {template.descriptionZh}
          </p>
        )}
        <div className="flex gap-2">
          <Link to={`/exercises/${template.id}`} className="flex-1">
            <Button variant="outline" size="sm" className="w-full">
              {t('exercises.viewDetails')}
            </Button>
          </Link>
          {isRehab ? (
            <Button
              size="sm"
              className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-md"
              onClick={() => onStartRehab(template)}
              disabled={isProcessing}
            >
              {isProcessing ? t('exercises.processing') : t('exercises.startTraining')}
            </Button>
          ) : (
            <Button
              size="sm"
              className="flex-1 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white shadow-md"
              onClick={() => onStartFitness(template)}
              disabled={isProcessing}
            >
              {isProcessing ? t('exercises.processing') : t('exercises.startTraining')}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
})

export default function ExercisesPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { showToast, ToastComponent } = useToast()

  // 筛选状态 - 选中的值（下拉框实时值）
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'REHAB' | 'FITNESS'>('all')
  // 已确认生效的筛选值（用于实际查询）
  const [confirmedFilter, setConfirmedFilter] = useState<'all' | 'REHAB' | 'FITNESS'>('all')

  // 使用统一 Hook 获取模板列表
  const { data: templates = [], isLoading } = useTemplates(confirmedFilter)

  const generateRehabPlan = useGenerateRehabPlan()
  const createFitnessPlan = useCreateFitnessPlan()

  // 手术日期模态框状态
  const [showSurgeryModal, setShowSurgeryModal] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)
  const [surgeryDate, setSurgeryDate] = useState('')
  const [rehabSide, setRehabSide] = useState<'left' | 'right'>('left')

  // 健身计划开始日期模态框状态
  const [showStartDateModal, setShowStartDateModal] = useState(false)
  const [selectedFitnessTemplate, setSelectedFitnessTemplate] = useState<string | null>(null)
  const [startDate, setStartDate] = useState('')
  const [fitnessSide, setFitnessSide] = useState<'left' | 'right' | null>(null)

  // 开始康复计划 - 打开手术日期模态框
  const handleStartRehabPlan = useCallback((template: TemplateListData) => {
    setSelectedTemplate(template.id)
    setShowSurgeryModal(true)
  }, [])

  // 开始健身计划 - 打开开始日期模态框
  const handleStartFitnessPlan = useCallback((template: TemplateListData) => {
    setSelectedFitnessTemplate(template.id)
    setShowStartDateModal(true)
  }, [])

  // 确认开始日期，创建健身计划
  const handleConfirmStartDate = useCallback(async () => {
    if (!startDate) {
      showToast(t('exercises.startDateRequired'), 'error')
      return
    }

    // 验证日期不能在过去
    const today = toLocalDateStr(new Date())
    if (startDate < today) {
      showToast(t('exercises.startDatePast'), 'error')
      return
    }

    if (!selectedFitnessTemplate || createFitnessPlan.isPending) return

    try {
      await createFitnessPlan.mutateAsync({
        startDate,
        templateId: selectedFitnessTemplate,
        userTimezone: getUserTimezone(),
        side: fitnessSide || undefined,
      })

      const template = templates.find(tmp => tmp.id === selectedFitnessTemplate)
      const templateName = template ? getTemplateName(template, i18n.language) : 'Unknown'
      showToast(t('exercises.planAdded', { name: templateName }), 'success')
      setShowStartDateModal(false)
      setStartDate('')
      setSelectedFitnessTemplate(null)
      setFitnessSide(null)
      navigate('/my-plans')
    } catch (err: any) {
      const errorCode = err.error || err.errorCode
      if (errorCode === 'DUPLICATE_FITNESS_PLAN') {
        showToast(t('errors.fitnessPlanDuplicate'), 'error')
      } else {
        console.error('创建健身计划失败:', err)
        showToast(err.message || t('errors.generic'), 'error')
      }
    }
  }, [startDate, selectedFitnessTemplate, fitnessSide, createFitnessPlan.isPending, templates, i18n.language, t, showToast, navigate])

  // 确认手术日期，生成康复计划
  const handleConfirmSurgery = useCallback(async () => {
    if (!surgeryDate) {
      showToast(t('exercises.surgeryDateRequired'), 'error')
      return
    }

    // 验证日期不能超过今天
    const today = toLocalDateStr(new Date())
    if (surgeryDate > today) {
      showToast(t('exercises.surgeryDateFuture'), 'error')
      return
    }

    if (!selectedTemplate || generateRehabPlan.isPending) return

    try {
      await generateRehabPlan.mutateAsync({
        surgeryDate,
        templateId: selectedTemplate,
        userTimezone: getUserTimezone(),
        side: rehabSide,
      })

      const template = templates.find(tmp => tmp.id === selectedTemplate)
      const templateName = template ? getTemplateName(template, i18n.language) : 'Unknown'
      showToast(t('exercises.planAdded', { name: templateName }), 'success')
      setShowSurgeryModal(false)
      setSurgeryDate('')
      setSelectedTemplate(null)
      setRehabSide('left')
      navigate('/my-plans')
    } catch (err: any) {
      const errorCode = err.error || err.errorCode
      if (errorCode === 'DUPLICATE_REHAB_PLAN') {
        showToast(t('errors.rehabPlanDuplicate'), 'error')
      } else if (errorCode === 'SURGERY_DATE_TOO_EARLY') {
        const details = err.details || {}
        showToast(t('errors.surgeryDateTooEarly', {
          weeks: details.maxEndWeek,
          date: details.maxStartDate
        }), 'error')
      } else {
        console.error('创建康复计划失败:', err)
        showToast(err.message || t('errors.generic'), 'error')
      }
    }
  }, [surgeryDate, selectedTemplate, rehabSide, generateRehabPlan.isPending, templates, i18n.language, t, showToast, navigate])

  // 处理筛选确认
  const handleFilterConfirm = useCallback(() => {
    setConfirmedFilter(selectedFilter)
  }, [selectedFilter])

  // Header 组件 - 避免重复
  const PageHeader = memo(() => (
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
  ))

  if (isLoading) {
    return (
      <div className="min-h-screen gradient-bg">
        <PageHeader />
        <main className="container mx-auto px-4 py-8">
          <PlanListSkeleton count={6} />
        </main>
      </div>
    )
  }

  const isProcessing = generateRehabPlan.isPending || createFitnessPlan.isPending

  return (
    <div className="min-h-screen gradient-bg">
      <PageHeader />

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* 筛选器 - 带确认按钮 */}
        <div className="mb-8">
          <div className="flex items-center gap-4">
            <label className="text-sm font-bold text-foreground">
              {t('exercises.filterLabel')}
            </label>
            <Select value={selectedFilter} onValueChange={(v) => setSelectedFilter(v as 'all' | 'REHAB' | 'FITNESS')}>
              <SelectTrigger className="w-[180px] bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm">
                <SelectValue placeholder={t('exercises.allTypes')} />
              </SelectTrigger>
              <SelectContent className="bg-white">
                <SelectItem value="all">{t('exercises.allTypes')}</SelectItem>
                <SelectItem value="REHAB">{t('checkins.statsPage.rehabPlans')}</SelectItem>
                <SelectItem value="FITNESS">{t('checkins.statsPage.fitnessPlans')}</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleFilterConfirm} variant="default">
              {t('exercises.confirmFilter')}
            </Button>
          </div>
        </div>

        {/* 模板列表 */}
        {templates.length === 0 ? (
          <Card className="bg-white border-gray-200">
            <CardContent className="py-12 text-center text-muted-foreground">
              {t('exercises.noPlans')}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {templates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                onStartRehab={handleStartRehabPlan}
                onStartFitness={handleStartFitnessPlan}
                isProcessing={isProcessing}
              />
            ))}
          </div>
        )}
      </main>

      {/* 手术日期输入模态框 - 康复计划 */}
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
                placeholder={i18n.language === 'zh' ? '选择恢复起始日' : 'Select recovery start date'}
                className="mb-4"
              />
            </Suspense>

            {/* 训练侧选择 - 康复计划 */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-primary">
                {i18n.language === 'zh' ? '训练侧' : 'Training Side'}
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setRehabSide('left')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                    rehabSide === 'left'
                      ? 'bg-blue-500 text-white border-blue-500 shadow'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {i18n.language === 'zh' ? '左侧' : 'Left'}
                </button>
                <button
                  onClick={() => setRehabSide('right')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                    rehabSide === 'right'
                      ? 'bg-blue-500 text-white border-blue-500 shadow'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {i18n.language === 'zh' ? '右侧' : 'Right'}
                </button>
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowSurgeryModal(false)
                  setSurgeryDate('')
                  setSelectedTemplate(null)
                  setRehabSide('left')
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

      {/* 开始日期输入模态框 - 健身计划 */}
      {showStartDateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 fade-in">
          <div className="bg-white dark:bg-[#1E1E1E] rounded-2xl max-w-md w-full p-6 shadow-2xl scale-in">
            <h3 className="text-lg font-medium mb-4 text-primary">{t('exercises.startDate')}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {t('exercises.startDateDescription')}
            </p>
            <Suspense fallback={<div className="h-32 flex items-center justify-center">{t('common.loading')}...</div>}>
              <DatePickerComponent
                value={startDate}
                onChange={setStartDate}
                minDate={new Date()}
                language={i18n.language === 'zh' ? 'zh' : 'en'}
                placeholder={i18n.language === 'zh' ? '选择开始日期' : 'Select start date'}
                className="mb-4"
              />
            </Suspense>

            {/* 训练侧选择 - 健身计划（可选，含"不指定"） */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2 text-primary">
                {i18n.language === 'zh' ? '训练侧（可选）' : 'Training Side (Optional)'}
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setFitnessSide(null)}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                    fitnessSide === null
                      ? 'bg-gray-500 text-white border-gray-500 shadow'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {i18n.language === 'zh' ? '不指定' : 'Not Specified'}
                </button>
                <button
                  onClick={() => setFitnessSide('left')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                    fitnessSide === 'left'
                      ? 'bg-blue-500 text-white border-blue-500 shadow'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {i18n.language === 'zh' ? '左侧' : 'Left'}
                </button>
                <button
                  onClick={() => setFitnessSide('right')}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors border ${
                    fitnessSide === 'right'
                      ? 'bg-blue-500 text-white border-blue-500 shadow'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  {i18n.language === 'zh' ? '右侧' : 'Right'}
                </button>
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowStartDateModal(false)
                  setStartDate('')
                  setSelectedFitnessTemplate(null)
                  setFitnessSide(null)
                }}
                disabled={createFitnessPlan.isPending}
              >
                {t('common.cancel')}
              </Button>
              <Button
                className="bg-gradient-to-r from-purple-500 to-indigo-500 text-white"
                onClick={handleConfirmStartDate}
                disabled={createFitnessPlan.isPending}
              >
                {createFitnessPlan.isPending ? t('exercises.processing') : t('common.confirm')}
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
