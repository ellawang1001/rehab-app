import { LoadError } from '@/components/LoadError'
import { toLocalDateStr, parseLocalDate } from '@/lib/timezone'
import { contentFallback } from '@/lib/localization'
import { displayError } from '@/lib/errors'
import React, { useState, useMemo, useEffect, lazy, Suspense } from 'react'
import { Logo } from '@/components/ui/Logo'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent } from '@/components/ui/Card'
import PageHeader from '@/components/PageHeader'
import { Button } from '@/components/ui/Button'
import BodyPartIcon from '@/components/BodyPartIcon'
import { getBodyPart } from '@/lib/body-parts'
import { DetailPageSkeleton } from '@/components/skeletons'
import { ConfirmModal } from '@/components/ConfirmModal'
import { getExerciseName, getSetsReps } from '@/lib/localization'
import { usePlanDetail, usePlanCheckins, useUpdatePlanStatus, useCreateCheckin } from '@/hooks/usePlanDetail'
import { useTodayTraining, useCreateTodayCheckin } from '@/hooks/useTodayTraining'
import { useToast } from '@/components/ui/Toast'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'

// Lazy load 大型子组件
const PoseMonitorModal = lazy(() => import('./plan-detail/components/PoseMonitorModal'))
const MediaPreviewModal = lazy(() => import('./plan-detail/components/MediaPreviewModal'))
const ExerciseGuideModal = lazy(() => import('./plan-detail/components/ExerciseGuideModal'))
const TodayPlanViewLite = lazy(() => import('./plan-detail/components/TodayPlanViewLite').then(module => ({ default: module.TodayPlanViewLite })))
const AllTrainingView = lazy(() => import('./plan-detail/components/AllTrainingView'))

import { API_BASE_URL } from '@/lib/api-config'
import { stopGlobalStream } from '@/lib/camera-manager'

/**
 * 训练日数据结构
 */
interface TrainingDay {
  week: number
  day: number
  date: string
  exercises: PlanExercise[]
  sessionNumber: number
  checkinStatus?: 'COMPLETED' | 'MISSED' | 'PENDING'
}

/**
 * 媒体预览数据结构
 */
interface MediaPreview {
  type: 'video' | 'image'
  url: string
  exerciseName: string
}

/**
 * 判断日期是过去、今天还是未来
 */
function getDayStatus(dateStr: string): 'past' | 'today' | 'future' {
  const today = toLocalDateStr(new Date())
  if (dateStr < today) return 'past'
  if (dateStr === today) return 'today'
  return 'future'
}

/**
 * 找到最近一次的训练日
 * 优先级：1. 今天 2. 未来最近的训练日
 * 返回包含最近训练日的周次和天
 */
function findNearestTrainingDay(exercisesByWeek: Record<string, Record<string, any[]>>): { week: number; day: string } | null {
  const today = toLocalDateStr(new Date())
  const futureDates: { date: string; week: number; day: string }[] = []

  // 遍历所有训练日
  for (const weekKey in exercisesByWeek) {
    const weekNum = parseInt(weekKey.replace('week', ''))
    const weekData = exercisesByWeek[weekKey]
    for (const dayKey in weekData) {
      const exercises = weekData[dayKey]
      if (exercises && exercises.length > 0) {
        const date = exercises[0].date
        if (!date) continue

        if (date === today) {
          return { week: weekNum, day: dayKey } // 当天有训练，直接返回
        } else if (date > today) {
          futureDates.push({ date, week: weekNum, day: dayKey })
        }
        // 过去的训练日不收集
      }
    }
  }

  // 返回未来最近的训练日
  if (futureDates.length > 0) {
    futureDates.sort((a, b) => a.date.localeCompare(b.date))
    return { week: futureDates[0].week, day: futureDates[0].day }
  }

  // 没有今天或未来的训练日，返回 null（不展开任何一天）
  return null
}

/**
 * 获取中文星期几
 */
function getChineseWeekday(dateStr: string, language: string): string {
  const date = parseLocalDate(dateStr)
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const weekdaysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

  if (language === 'zh') {
    return weekdays[date.getDay()]
  }
  return weekdaysEn[date.getDay()]
}

/**
 * 格式化日期显示
 */
function formatDate(dateStr: string, language: string): string {
  const date = parseLocalDate(dateStr)
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekday = getChineseWeekday(dateStr, language)

  if (language === 'zh') {
    return `${day} ${month}月 ${year}年 ${weekday}`
  }
  return `${weekday}, ${month}/${day}/${year}`
}

/**
 * 构建训练日列表（扁平化 exercisesByWeek）
 */
function buildTrainingDaysList(exercisesByWeek: Record<string, Record<string, any[]>>): TrainingDay[] {
  const result: TrainingDay[] = []

  for (const weekKey in exercisesByWeek) {
    const weekNum = parseInt(weekKey.replace('week', ''))
    const weekData = exercisesByWeek[weekKey]

    for (const dayKey in weekData) {
      const exercises = weekData[dayKey]
      if (exercises && exercises.length > 0 && exercises[0].date) {
        const date = exercises[0].date
        const dayIndex = parseInt(dayKey.split('day')[1])

        result.push({
          week: weekNum,
          day: dayIndex,
          date,
          exercises,
          sessionNumber: result.length + 1,
        })
      }
    }
  }

  return result
}

/**
 * 获取动作描述（根据语言偏好）
 */
function getExerciseDescription(exercise: PlanExercise['exercise'], language: string): string {
  if (language === 'zh') {
    return exercise.descriptionZh || ''
  }
  return contentFallback((exercise as any).descriptionEn, exercise.descriptionZh, 'English instructions are unavailable. Please do not start this exercise.')
}

/**
 * 获取打卡状态文本
 */
function getCheckinStatusText(status: string | undefined, t: (key: string) => string): string {
  if (status === 'COMPLETED') {
    return t('planDetail.checkedIn')
  }
  return t('planDetail.notCheckedIn')
}

// 训练日数据结构
interface TrainingDay {
  week: number
  day: number
  date: string
  exercises: PlanExercise[]
  sessionNumber: number
  checkinStatus?: 'COMPLETED' | 'MISSED' | 'PENDING'
}

// 媒体预览数据结构
interface MediaPreview {
  type: 'video' | 'image'
  url: string
  exerciseName: string
}

interface PlanExercise {
  id: string
  exerciseId: string
  customNameZh: string | null
  reps: string | null
  frequency: string | null
  notes: string | null
  sortOrder: number
  isActive: boolean
  startWeek: number
  endWeek: number
  weeklyFrequency: number | null
  scheduledDays: number[] | null
  scheduledDate?: string
  exercise: {
    id: string
    nameZh: string
    nameEn: string
    type: 'REHAB' | 'FITNESS'
    category: string
    descriptionZh: string
    videoUrl: string | null
    mediaUrl: string | null
  }
}

interface RehabPlanType {
  id: string
  userId: string
  surgeryId: string | null
  templateId: string
  status: 'ACTIVE' | 'COMPLETED'
  isCustomized: boolean
  startDate: string
  currentWeek: number
  totalWeeks: number
  expectedEndDate: string
  completedAt: string | null
  createdAt: string
  updatedAt: string
  template: {
    id: string
    nameZh: string
    nameEn: string
    surgeryType?: string
    descriptionZh: string | null
    totalWeeks: number
    isActive: boolean
    createdAt: string
    updatedAt: string
    createdBy: string | null
  }
  surgery?: {
    id: string
    surgeryType: string
    surgeryDate: string
  }
  planExercises?: PlanExercise[]
  exercisesByWeek?: Record<string, Record<string, PlanExercise[]>>
}

interface FitnessPlanType {
  id: string
  userId: string
  templateId: string
  status: 'ACTIVE' | 'COMPLETED'
  isCustomized: boolean
  startDate: string
  currentWeek: number
  totalWeeks: number
  expectedEndDate: string
  completedAt: string | null
  createdAt: string
  updatedAt: string
  template: {
    id: string
    nameZh: string
    nameEn: string
    rehabType: 'REHAB' | 'FITNESS'
    descriptionZh: string | null
    descriptionEn: string | null
    totalWeeks: number
    isActive: boolean
    createdAt: string
    updatedAt: string
    createdBy: string | null
  }
  planExercises?: PlanExercise[]
  exercisesByWeek?: Record<string, Record<string, PlanExercise[]>>
}

export default function PlanDetailPage() {
  const { t, i18n } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { showToast, ToastComponent } = useToast()

  // 读取来源 Tab 参数
  const fromTab = (searchParams.get('tab') as 'rehab' | 'fitness') || 'rehab'

  // 页面卸载时清理摄像头流（Modal 关闭不停止，留到页面跳转时统一清理）
  useEffect(() => {
    return () => {
      stopGlobalStream()
    }
  }, [])

  // UI state
  const [viewMode, setViewMode] = useState<'today' | 'all'>('today')

  // React Query hooks - Today 视图（轻量级）
  const { data: todayData, isLoading: isTodayLoading, error: todayError, refetch: refetchToday } = useTodayTraining(id ?? null)

  // AllTraining 视图（完整数据，只在切换时加载）
  const { data: fullPlanData, isLoading: isFullLoading, error: fullError, refetch: refetchFull } = usePlanDetail(
    viewMode === 'all' && id ? id : null
  )

  // 打卡状态 - Today 视图只查今天，AllTraining 查全部
  const todayDate = todayData?.date
  const { data: checkinStatus = {}, error: checkinsError, refetch: refetchCheckins } = usePlanCheckins(
    viewMode === 'all' && id ? id : (todayDate && id ? id : null)
  )

  const updatePlanStatusMutation = useUpdatePlanStatus()
  const createCheckinMutation = useCreateCheckin()

  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0)
  const [monitoringExercise, setMonitoringExercise] = useState<{
    exerciseName: string
    videoUrl?: string | null
    mediaUrl?: string | null
    aiCoachConfigId?: string | null
  } | null>(null)
  const [previewMedia, setPreviewMedia] = useState<MediaPreview | null>(null)
  const [guideExercise, setGuideExercise] = useState<{
    exerciseName: string
    reps: string
    description: string
    videoUrl?: string | null
    mediaUrl?: string | null
    aiCoachConfigId?: string | null
  } | null>(null)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null)

  // 从 hook 获取计划数据
  const plan = viewMode === 'today'
    ? todayData ? {
        id: id!,
        planType: todayData.planType,
        status: todayData.status,
        // 康复计划使用 surgeryDate，健身计划使用 startDate，与列表页一致
        startDate: todayData.planType === 'REHAB' ? (todayData.surgeryDate || todayData.startDate) : todayData.startDate,
        expectedEndDate: todayData.expectedEndDate,
        template: todayData.template,
      } : null
    : fullPlanData?.plan
  const planType = plan?.planType

  // 合并 loading 状态
  const isLoading = viewMode === 'today' ? isTodayLoading : isFullLoading

  // 为 AllTraining 视图构建训练日列表
  const trainingDays = useMemo(() => {
    if (viewMode !== 'all' || !fullPlanData?.plan?.exercisesByWeek) return []
    return buildTrainingDaysList(fullPlanData.plan.exercisesByWeek)
  }, [viewMode, fullPlanData?.plan?.exercisesByWeek])

  // 当训练日列表加载完成时，找到今天的训练日（仅用于 AllTraining 视图）
  React.useEffect(() => {
    if (trainingDays.length === 0) return
    const today = toLocalDateStr(new Date())
    const todayIndex = trainingDays.findIndex(d => d.date === today)
    if (todayIndex >= 0) {
      setSelectedDayIndex(todayIndex)
    } else if (trainingDays.length > 0) {
      const futureIndex = trainingDays.findIndex(d => d.date > today)
      setSelectedDayIndex(futureIndex >= 0 ? futureIndex : 0)
    }
  }, [trainingDays])

  const handleComplete = async () => {
    if (!id) return
    setConfirmAction(() => executeComplete)
    setShowConfirmModal(true)
  }

  const executeComplete = async () => {
    if (!id) return
    try {
      await updatePlanStatusMutation.mutateAsync({ id, data: { status: 'COMPLETED' } })
      showToast(t('planDetail.planCompleted'), 'success')
      navigate(`/my-plans?tab=${fromTab}`)
    } catch (err) {
      showToast(err instanceof Error ? displayError(err.message) : t('common.operationFailed'), 'error')
    }
  }

  const handleCheckinForDay = async (exerciseDate: string) => {
    if (!id || !planType) return

    if (checkinStatus[exerciseDate] === 'COMPLETED') {
      showToast(t('planDetail.alreadyCheckedIn'), 'info')
      return
    }

    try {
      await createCheckinMutation.mutateAsync({
        planId: id,
        planType,
        scheduledDate: exerciseDate,
        status: 'COMPLETED',
        rating: 5,
      })
      showToast(t('planDetail.checkinSuccess'), 'success')
    } catch (err) {
      showToast(err instanceof Error ? displayError(err.message) : t('planDetail.checkinFailed'), 'error')
    }
  }

  if (isLoading) {
    return (
      <div className="px-4 pt-6">
        <DetailPageSkeleton />
      </div>
    )
  }

  if (checkinsError) return <LoadError onRetry={refetchCheckins} />
  if (viewMode === 'today' ? todayError : fullError) return <LoadError onRetry={viewMode === 'today' ? refetchToday : refetchFull} />

  if (!plan) {
    return (
      <div className="px-4 pt-10 text-center fade-in">
        <p className="mb-3 text-sm text-gray-400">{t('planDetail.planNotExist')}</p>
        <button onClick={() => navigate('/my-plans')} className="text-sm font-semibold text-blue-600">
          {t('myPlans.viewActivePlans')}
        </button>
      </div>
    )
  }

  const isZh = i18n.language.startsWith('zh')
  return (
    <div className="px-4 pb-6 fade-in">
      <PageHeader
        back
        backTo="/my-plans"
        title={getExerciseName(plan.template, i18n.language)}
        subtitle={isZh ? plan.template.nameEn : undefined}
      />

      {/* Hero */}
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#F4F2ED] text-gray-400">
          <BodyPartIcon part={(plan.template as any).bodyPart} className="h-full w-full object-contain p-1.5" />
        </div>
        <div className="min-w-0 flex-1">
          {plan.status === 'COMPLETED' && (
            <span className="mb-1 inline-block rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-700">
              {t('common.completed')}
            </span>
          )}
          <p className="text-xs text-gray-500">
            {t('myPlans.expectedEnd')}: {parseLocalDate(plan.expectedEndDate.split('T')[0]).toLocaleDateString(isZh ? 'zh-CN' : 'en-US')}
          </p>
        </div>
        {plan.status === 'ACTIVE' && (
          <button onClick={handleComplete} className="shrink-0 text-xs font-medium text-red-500 active:scale-95">
            {isZh ? '提前结束' : 'End early'}
          </button>
        )}
      </div>

      {/* 视图切换 */}
      <div className="mb-4 mt-5 flex gap-2">
        <button
          onClick={() => setViewMode('today')}
          className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${viewMode === 'today' ? 'bg-[#34322E] text-white' : 'bg-gray-100 text-gray-600'}`}
        >
          {t('planDetail.todayPlan')}
        </button>
        <button
          onClick={() => setViewMode('all')}
          className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${viewMode === 'all' ? 'bg-[#34322E] text-white' : 'bg-gray-100 text-gray-600'}`}
        >
          {t('planDetail.allTraining')}
        </button>
      </div>

        {/* 当天计划视图 */}
        {viewMode === 'today' && plan.status !== 'COMPLETED' && todayData && (
          <Suspense fallback={<div className="py-8 text-center text-gray-500">{t('common.loading')}</div>}>
            <TodayPlanViewLite
              todayData={todayData}
              checkinStatus={checkinStatus}
              checkingIn={createCheckinMutation.isPending}
              onCheckin={() => handleCheckinForDay(todayData.date)}
              onMonitor={setMonitoringExercise}
              onPreviewMedia={setPreviewMedia}
              setGuideExercise={setGuideExercise}
              t={t}
              i18n={i18n}
            />
          </Suspense>
        )}

        {/* 计划已完成提示 */}
        {viewMode === 'today' && plan.status === 'COMPLETED' && (
          <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
            <CardContent className="py-12 text-center">
              <div className="text-4xl mb-4">🎉</div>
              <p className="text-lg font-medium text-gray-900 mb-2">{t('planDetail.planCompleted')}</p>
              <p className="text-gray-500 text-sm">{t('planDetail.backToPlans')}</p>
            </CardContent>
          </Card>
        )}

        {/* 全部训练视图 */}
        {viewMode === 'all' && trainingDays.length > 0 && (
          <AllTrainingView
            plan={plan}
            trainingDays={trainingDays}
            selectedDayIndex={selectedDayIndex}
            onSelectDay={setSelectedDayIndex}
            checkinStatus={checkinStatus}
            onPreviewMedia={setPreviewMedia}
            setGuideExercise={setGuideExercise}
            t={t}
            i18n={i18n}
          />
        )}

        {viewMode === 'all' && trainingDays.length === 0 && (
          <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
            <CardContent className="py-8">
              <p className="text-gray-500 text-center">{t('planDetail.noTrainingToday')}</p>
            </CardContent>
          </Card>
        )}

      {/* 实时监测模态框 */}
      {monitoringExercise && (
        <Suspense fallback={<div className="fixed inset-0 bg-black z-50 flex items-center justify-center"><span className="text-white text-xl">{t('common.loading')}</span></div>}>
          <PoseMonitorModal
            exerciseName={monitoringExercise.exerciseName}
            videoUrl={monitoringExercise.videoUrl}
            mediaUrl={monitoringExercise.mediaUrl}
            aiCoachConfigId={monitoringExercise.aiCoachConfigId}
            weekNumber={todayData?.week}
            userPlanId={id}
            selectedSide={(todayData?.side as 'left' | 'right' | null) ?? undefined}
            onClose={() => setMonitoringExercise(null)}
            t={t}
            i18n={i18n}
          />
        </Suspense>
      )}

      {/* 媒体预览模态框 */}
      {previewMedia && (
        <MediaPreviewModal
          previewMedia={previewMedia}
          onClose={() => setPreviewMedia(null)}
          t={t}
        />
      )}

      {/* 动作指导模态框 */}
      {guideExercise && (
        <ExerciseGuideModal
          guideExercise={guideExercise}
          weekNumber={todayData?.week}
          onClose={() => setGuideExercise(null)}
          t={t}
          i18n={i18n}
        />
      )}

      {/* 确认对话框 */}
      <ConfirmModal
        isOpen={showConfirmModal}
        title={t('planDetail.confirmComplete')}
        confirmText={t('common.confirm')}
        cancelText={t('common.cancel')}
        onConfirm={() => {
          setShowConfirmModal(false)
          confirmAction?.()
        }}
        onCancel={() => {
          setShowConfirmModal(false)
          setConfirmAction(null)
        }}
      />

      {/* Toast 通知 */}
      {ToastComponent}
    </div>
  )
}

// Lazy load 组件在使用时需要被 Suspense 包裹
