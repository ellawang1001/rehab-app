import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { getUserRehabPlan, updateRehabPlanStatus } from '@/lib/rehab-plans.api'
import { getUserFitnessPlan, updateFitnessPlanStatus } from '@/lib/fitness-plans.api'
import { getPlanCheckins, createCheckin } from '@/lib/checkins.api'
import { DetailPageSkeleton } from '@/components/skeletons'
import { ConfirmModal } from '@/components/ConfirmModal'
import { getExerciseName, getSetsReps } from '@/lib/localization'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select'

const API_BASE_URL = import.meta.env.DEV ? '' : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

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
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const checkDate = new Date(dateStr)
  checkDate.setHours(0, 0, 0, 0)

  const diffDays = Math.floor((checkDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return 'past'
  if (diffDays === 0) return 'today'
  return 'future'
}

/**
 * 找到最近一次的训练日
 * 优先级：1. 今天 2. 未来最近的训练日
 * 返回包含最近训练日的周次和天
 */
function findNearestTrainingDay(exercisesByWeek: Record<string, Record<string, any[]>>): { week: number; day: string } | null {
  const today = new Date().toISOString().split('T')[0]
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
  const date = new Date(dateStr)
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
  const date = new Date(dateStr)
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
function buildTrainingDaysList(exercisesByWeek: Record<string, Record<string, any[]>>, checkinStatus: Record<string, string>): TrainingDay[] {
  const result: TrainingDay[] = []

  for (const weekKey in exercisesByWeek) {
    const weekNum = parseInt(weekKey.replace('week', ''))
    const weekData = exercisesByWeek[weekKey]

    for (const dayKey in weekData) {
      const exercises = weekData[dayKey]
      if (exercises && exercises.length > 0 && exercises[0].date) {
        const date = exercises[0].date
        const dayIndex = parseInt(dayKey.split('day')[1])
        const checkin = checkinStatus[date]

        result.push({
          week: weekNum,
          day: dayIndex,
          date,
          exercises: exercises.map(ex => ({ ...ex })),
          sessionNumber: result.length + 1,
          checkinStatus: checkin === 'COMPLETED' ? 'COMPLETED' : 'MISSED',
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
  return (exercise as any).descriptionEn || exercise.descriptionZh || ''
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

// 实时监测模态框组件
interface PoseMonitorModalProps {
  exerciseName: string
  videoUrl?: string | null
  mediaUrl?: string | null
  onClose: () => void
  t: (key: string) => string
  i18n: { language: string }
}

function PoseMonitorModal({ exerciseName, videoUrl, mediaUrl, onClose, t, i18n }: PoseMonitorModalProps) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [permissionRequested, setPermissionRequested] = useState(false)
  const videoRef = React.useRef<HTMLVideoElement>(null)

  const getCameraErrorMessage = (err: any): string => {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return t('planDetail.cameraDenied')
    }
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      return t('planDetail.cameraNotFound')
    }
    if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
      return t('planDetail.cameraInUse')
    }
    return t('planDetail.cameraError')
  }

  useEffect(() => {
    // 检查是否已经请求过权限
    const permissionStatus = localStorage.getItem('cameraPermission')

    if (permissionStatus !== 'granted') {
      setPermissionRequested(true)
    }

    // 启动摄像头
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      .then((mediaStream) => {
        setStream(mediaStream)
        localStorage.setItem('cameraPermission', 'granted')
        setPermissionRequested(false)
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream
        }
      })
      .catch((err) => {
        console.error('摄像头启动失败:', err)
        const errorMessage = getCameraErrorMessage(err)
        setError(errorMessage)
        setPermissionRequested(false)
      })

    return () => {
      // 清理摄像头
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  const handleRetry = () => {
    setError(null)
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      .then((mediaStream) => {
        setStream(mediaStream)
        localStorage.setItem('cameraPermission', 'granted')
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream
        }
      })
      .catch((err) => {
        const errorMessage = getCameraErrorMessage(err)
        setError(errorMessage)
      })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-medium">{t('planDetail.realtimeMonitor')} - {exerciseName}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4">
          {permissionRequested && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <h4 className="font-medium text-blue-900 mb-2">{t('planDetail.cameraPermissionTitle')}</h4>
              <p className="text-sm text-blue-800 mb-2">{t('planDetail.cameraPermissionNotice')}</p>
              <p className="text-xs text-blue-600">{t('planDetail.cameraPermissionTip')}</p>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
              <p className="font-medium mb-1">{error}</p>
              <div className="flex gap-2 mt-2">
                <button
                  onClick={handleRetry}
                  className="px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600"
                >
                  {t('planDetail.tryAgain')}
                </button>
                <button
                  onClick={onClose}
                  className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-xs hover:bg-gray-400"
                >
                  {t('planDetail.cancel')}
                </button>
              </div>
            </div>
          )}

          {!error && !permissionRequested && (
            <>
              <div className="grid md:grid-cols-2 gap-4">
                {/* 用户摄像头画面 */}
                <div>
                  <p className="text-sm font-medium mb-2 text-center">{t('planDetail.yourMovement')}</p>
                  <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    📹 {t('planDetail.cameraStarted')}
                  </p>
                </div>

                {/* 标准动作演示 */}
                <div>
                  <p className="text-sm font-medium mb-2 text-center">{t('planDetail.standardMovement')}</p>
                  <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
                    {videoUrl ? (
                      <video
                        src={videoUrl}
                        controls
                        className="w-full h-full object-contain"
                      />
                    ) : mediaUrl ? (
                      <img src={mediaUrl} alt={exerciseName} className="w-full h-full object-contain" />
                    ) : (
                      <p className="text-gray-400 text-sm">{t('planDetail.noDemo')}</p>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    {t('planDetail.compareStandard')}
                  </p>
                </div>
              </div>

              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
                <p className="text-sm text-blue-800">
                  💡 <strong>{t('planDetail.tips')}</strong>：{t('planDetail.cameraTip')}
                </p>
                <p className="text-xs text-blue-600 mt-2">
                  {t('planDetail.poseAnalysisTip')}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="p-4 border-t flex justify-end">
          <Button onClick={onClose} variant="outline">{t('planDetail.closeMonitor')}</Button>
        </div>
      </div>
    </div>
  )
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

  const [rehabPlan, setRehabPlan] = useState<RehabPlanType | null>(null)
  const [fitnessPlan, setFitnessPlan] = useState<FitnessPlanType | null>(null)
  const [planType, setPlanType] = useState<'REHAB' | 'FITNESS' | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [checkinStatus, setCheckinStatus] = useState<Record<string, string>>({}) // date -> status
  const [checkingIn, setCheckingIn] = useState(false)
  const [monitoringExercise, setMonitoringExercise] = useState<{
    exerciseName: string
    videoUrl?: string | null
    mediaUrl?: string | null
  } | null>(null)

  // 新增状态管理
  const [viewMode, setViewMode] = useState<'today' | 'all'>('today')
  const [trainingDays, setTrainingDays] = useState<TrainingDay[]>([])
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0)
  const [previewMedia, setPreviewMedia] = useState<MediaPreview | null>(null)
  const [guideExercise, setGuideExercise] = useState<{
    exerciseName: string
    reps: string
    description: string
    videoUrl?: string | null
    mediaUrl?: string | null
  } | null>(null)

  // 确认对话框状态
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null)

  const loadPlan = async () => {
    if (!id) return
    setLoading(true)
    setError(null)

    // 先尝试加载康复计划
    try {
      const rehabRes = await getUserRehabPlan(id)
      setRehabPlan(rehabRes.plan)
      setPlanType('REHAB')

      // 加载打卡状态
      await loadCheckinStatus()
      setLoading(false)
      return
    } catch (rehabErr) {
      // 康复计划加载失败，继续尝试锻炼计划
      console.log('康复计划加载失败，尝试锻炼计划:', rehabErr)
    }

    // 尝试加载锻炼计划
    try {
      const fitnessRes = await getUserFitnessPlan(id)
      setFitnessPlan(fitnessRes.plan)
      setPlanType('FITNESS')

      // 加载打卡状态
      await loadCheckinStatus()
    } catch (fitnessErr) {
      console.error('锻炼计划也加载失败:', fitnessErr)
      setError('计划不存在或无法访问')
    }

    setLoading(false)
  }

  const loadCheckinStatus = async () => {
    if (!id) return
    try {
      const res = await getPlanCheckins(id)
      setCheckinStatus(res.checkins)
    } catch (err) {
      console.error('加载打卡状态失败:', err)
    }
  }

  useEffect(() => {
    loadPlan()
  }, [id])

  // 当计划加载完成时，构建训练日列表
  useEffect(() => {
    if (planType === 'REHAB' && rehabPlan?.exercisesByWeek) {
      const days = buildTrainingDaysList(rehabPlan.exercisesByWeek, checkinStatus)
      setTrainingDays(days)
      // 找到今天的训练日并设置为默认选中
      const today = new Date().toISOString().split('T')[0]
      const todayIndex = days.findIndex(d => d.date === today)
      if (todayIndex >= 0) {
        setSelectedDayIndex(todayIndex)
      } else if (days.length > 0) {
        // 如果没有今天的训练，选中第一个未来训练日
        const futureIndex = days.findIndex(d => d.date > today)
        setSelectedDayIndex(futureIndex >= 0 ? futureIndex : 0)
      }
    } else if (planType === 'FITNESS' && fitnessPlan?.exercisesByWeek) {
      const days = buildTrainingDaysList(fitnessPlan.exercisesByWeek, checkinStatus)
      setTrainingDays(days)
      const today = new Date().toISOString().split('T')[0]
      const todayIndex = days.findIndex(d => d.date === today)
      if (todayIndex >= 0) {
        setSelectedDayIndex(todayIndex)
      } else if (days.length > 0) {
        const futureIndex = days.findIndex(d => d.date > today)
        setSelectedDayIndex(futureIndex >= 0 ? futureIndex : 0)
      }
    }
  }, [planType, rehabPlan, fitnessPlan, checkinStatus])

  useEffect(() => {
    if (planType && id) {
      loadCheckinStatus()
    }
  }, [planType, id])

  const handleComplete = async () => {
    if (!id || !planType) return
    // 显示自定义确认对话框
    setConfirmAction(() => executeComplete)
    setShowConfirmModal(true)
  }

  const executeComplete = async () => {
    if (!id || !planType) return
    try {
      if (planType === 'REHAB') {
        await updateRehabPlanStatus(id, { status: 'COMPLETED' })
      } else {
        await updateFitnessPlanStatus(id, { status: 'COMPLETED' })
      }
      alert(t('planDetail.planCompleted'))
      navigate('/my-plans')
    } catch (err) {
      alert(err instanceof Error ? err.message : t('common.operationFailed'))
    }
  }

  // 为当天创建打卡记录（按天打卡）
  const handleCheckinForDay = async (exerciseDate: string) => {
    if (!id || !planType) return

    // 检查当天是否已打卡
    if (checkinStatus[exerciseDate] === 'COMPLETED') {
      alert(t('planDetail.alreadyCheckedIn'))
      return
    }

    setCheckingIn(true)
    try {
      await createCheckin({
        planId: id,
        planType,
        scheduledDate: exerciseDate,
        status: 'COMPLETED',
        rating: 5,
      })

      setCheckinStatus(prev => ({
        ...prev,
        [exerciseDate]: 'COMPLETED',
      }))

      alert(t('planDetail.checkinSuccess'))
    } catch (err) {
      alert(err instanceof Error ? err.message : t('planDetail.checkinFailed'))
    } finally {
      setCheckingIn(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-4">
            <div className="h-8 w-32 bg-muted animate-pulse rounded-md" />
          </div>
        </header>
        <main className="container mx-auto px-4 py-6">
          <DetailPageSkeleton />
        </main>
      </div>
    )
  }

  if (error || (!rehabPlan && !fitnessPlan)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{t('common.error')}</CardTitle>
            <CardDescription>{error || t('common.error')}</CardDescription>
          </CardHeader>
          <CardContent>
            <button
              onClick={() => navigate('/my-plans')}
              className="text-blue-600 hover:underline"
            >
              {t('myPlans.viewActivePlans')}
            </button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const plan = planType === 'REHAB' ? rehabPlan! : fitnessPlan!

  return (
    <div className="min-h-screen gradient-bg py-8">
      <div className="container mx-auto max-w-4xl px-4">
        {/* 返回按钮 */}
        <div className="mb-6 fade-in">
          <button
            onClick={() => navigate('/my-plans')}
            className="text-blue-600 hover:underline inline-flex items-center gap-1"
          >
            ← {t('myPlans.title')}
          </button>
        </div>

        {/* 计划概览 */}
        <Card className="mb-6 bg-gradient-to-r from-blue-50 to-purple-50 border-0 text-gray-800 shadow-lg fade-in">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-gray-900">{getExerciseName(plan.template, i18n.language)}</CardTitle>
                <CardDescription className="text-gray-600">
                  {planType === 'REHAB' ? t('exercises.surgeryType') : t('myPlans.fitness')} · {t('myPlans.week')} {plan.currentWeek} {t('myPlans.of')} {t('planDetail.totalWeeks')} {plan.totalWeeks} {t('planDetail.weeks')}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                {plan.status === 'ACTIVE' && (
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-green-500 text-white">
                    {t('common.active')}
                  </span>
                )}
                {plan.status === 'COMPLETED' && (
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-blue-500 text-white">
                    {t('common.completed')}
                  </span>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">{t('planDetail.startDate')}</p>
                <p className="font-medium text-gray-800">{new Date(plan.startDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}</p>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{t('myPlans.expectedEnd')}</p>
                  <p className="font-medium text-gray-800">{new Date(plan.expectedEndDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US')}</p>
                </div>
                {plan.status === 'ACTIVE' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleComplete}
                    className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 font-medium"
                  >
                    {t('myPlans.endEarly')}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 视图切换按钮 */}
        <div className="mb-6 slide-up">
          <div className="flex gap-2">
            <Button
              onClick={() => setViewMode('today')}
              variant={viewMode === 'today' ? 'default' : 'outline'}
              className="flex-1"
            >
              {t('planDetail.todayPlan')}
            </Button>
            <Button
              onClick={() => setViewMode('all')}
              variant={viewMode === 'all' ? 'default' : 'outline'}
              className="flex-1"
            >
              {t('planDetail.allTraining')}
            </Button>
          </div>
        </div>

        {/* 当天计划视图 */}
        {viewMode === 'today' && plan.status !== 'COMPLETED' && (
          <TodayPlanView
            plan={plan}
            planType={planType}
            trainingDays={trainingDays}
            checkinStatus={checkinStatus}
            checkingIn={checkingIn}
            onCheckin={handleCheckinForDay}
            onMonitor={setMonitoringExercise}
            onPreviewMedia={setPreviewMedia}
            setGuideExercise={setGuideExercise}
            t={t}
            i18n={i18n}
          />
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
      </div>

      {/* 实时监测模态框 */}
      {monitoringExercise && (
        <PoseMonitorModal
          exerciseName={monitoringExercise.exerciseName}
          videoUrl={monitoringExercise.videoUrl}
          mediaUrl={monitoringExercise.mediaUrl}
          onClose={() => setMonitoringExercise(null)}
          t={t}
          i18n={i18n}
        />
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
          onClose={() => setGuideExercise(null)}
          onMonitor={() => {
            setMonitoringExercise({
              exerciseName: guideExercise.exerciseName,
              videoUrl: guideExercise.videoUrl,
              mediaUrl: guideExercise.mediaUrl,
            })
            setGuideExercise(null)
          }}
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
    </div>
  )
}

/**
 * 当天计划视图组件
 */
function TodayPlanView({
  plan,
  planType,
  trainingDays,
  checkinStatus,
  checkingIn,
  onCheckin,
  onMonitor,
  onPreviewMedia,
  setGuideExercise,
  t,
  i18n,
}: {
  plan: any
  planType: 'REHAB' | 'FITNESS' | null
  trainingDays: TrainingDay[]
  checkinStatus: Record<string, string>
  checkingIn: boolean
  onCheckin: (date: string) => void
  onMonitor: (exercise: { exerciseName: string; videoUrl?: string | null; mediaUrl?: string | null }) => void
  onPreviewMedia: (media: MediaPreview) => void
  setGuideExercise: (exercise: {
    exerciseName: string
    reps: string
    description: string
    videoUrl?: string | null
    mediaUrl?: string | null
  }) => void
  t: (key: string) => string
  i18n: { language: string }
}) {
  const today = new Date().toISOString().split('T')[0]
  const todayTraining = trainingDays.find(d => d.date === today)

  return (
    <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
      <CardHeader>
        <CardTitle className="text-primary">{t('planDetail.todayPlan')}</CardTitle>
        <CardDescription>
          {i18n.language === 'zh'
            ? plan.template.descriptionZh
            : (plan.template.descriptionEn || plan.template.descriptionZh) || t('exercises.title')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!todayTraining ? (
          <p className="text-gray-500 text-center py-8">{t('planDetail.noTrainingToday')}</p>
        ) : (
          <div className="space-y-4">
            {/* 日期标题行 + 打卡按钮 */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-900">
                  {formatDate(todayTraining.date, i18n.language)}
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  {todayTraining.exercises.length} {t('planDetail.exercises')}
                </p>
              </div>
              {/* 打卡状态/按钮 */}
              <div>
                {(() => {
                  const hasCheckinToday = checkinStatus[todayTraining.date] === 'COMPLETED'
                  if (hasCheckinToday) {
                    return (
                      <span className="text-green-500 text-sm flex items-center gap-1">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        {t('planDetail.checkedIn')}
                      </span>
                    )
                  }
                  return (
                    <button
                      onClick={() => onCheckin(todayTraining.date)}
                      disabled={checkingIn}
                      className="px-4 py-2 bg-blue-500 text-white rounded-md text-sm hover:bg-blue-600 disabled:bg-gray-400"
                    >
                      {checkingIn ? t('common.loading') : t('planDetail.checkIn')}
                    </button>
                  )
                })()}
              </div>
            </div>

            {todayTraining.exercises.map((exercise, index) => {

              return (
                <div
                  key={exercise.id}
                  className="p-4 bg-white rounded-lg border"
                >
                  {/* 动作标题 */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-medium text-sm">
                      {index + 1}
                    </div>
                    <h5 className="font-medium">{getExerciseName(exercise.exercise, i18n.language)}</h5>
                  </div>

                  {/* 训练参数 - 只显示次数 */}
                  <div className="flex flex-wrap gap-3 mb-3 ml-9">
                    {exercise.reps && (
                      <span className="inline-flex items-center px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs">
                        💪 {getSetsReps(exercise.reps, null, i18n.language)}
                      </span>
                    )}
                  </div>

                  {/* 动作指导按钮和监测按钮 */}
                  <div className="flex items-center gap-2 ml-9">
                    <button
                      onClick={() => setGuideExercise({
                        exerciseName: getExerciseName(exercise.exercise, i18n.language),
                        reps: getSetsReps(exercise.reps, null, i18n.language),
                        description: getExerciseDescription(exercise.exercise, i18n.language),
                        videoUrl: exercise.exercise.videoUrl,
                        mediaUrl: exercise.exercise.mediaUrl,
                      })}
                      className="ml-auto px-3 py-1 bg-green-500 text-white rounded-md text-xs hover:bg-green-600 flex items-center gap-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                      </svg>
                      {t('planDetail.exerciseGuide')}
                    </button>
                    <button
                      onClick={() => onMonitor({
                        exerciseName: getExerciseName(exercise.exercise, i18n.language),
                        videoUrl: exercise.exercise.videoUrl,
                        mediaUrl: exercise.exercise.mediaUrl,
                      })}
                      className="ml-auto px-3 py-1 bg-green-500 text-white rounded-md text-xs hover:bg-green-600 flex items-center gap-1"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      {t('planDetail.realtimeMonitor')}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/**
 * 全部训练视图组件
 */
function AllTrainingView({
  plan,
  trainingDays,
  selectedDayIndex,
  onSelectDay,
  checkinStatus,
  onPreviewMedia,
  t,
  i18n,
}: {
  plan: any
  trainingDays: TrainingDay[]
  selectedDayIndex: number
  onSelectDay: (index: number) => void
  checkinStatus: Record<string, string>
  onPreviewMedia: (media: MediaPreview) => void
  t: (key: string) => string
  i18n: { language: string }
}) {
  const selectedDay = trainingDays[selectedDayIndex]

  return (
    <Card className="mb-6 bg-white/80 backdrop-blur slide-up">
      <CardHeader>
        <CardTitle className="text-primary">{t('planDetail.allTraining')}</CardTitle>
      </CardHeader>
      <CardContent>
        {/* 训练日选择器 */}
        <div className="mb-4">
          <Select
            value={selectedDayIndex.toString()}
            onValueChange={(value) => onSelectDay(parseInt(value))}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder={t('planDetail.selectTrainingDay')} />
            </SelectTrigger>
            <SelectContent className="bg-white text-gray-900">
              {trainingDays.map((day, index) => {
                const dayStatus = getDayStatus(day.date)
                const isToday = dayStatus === 'today'
                const isPast = dayStatus === 'past'
                const hasCheckin = checkinStatus[day.date] === 'COMPLETED'

                return (
                  <SelectItem key={day.date} value={index.toString()}>
                    <div className="flex items-center gap-2">
                      <span className={isToday ? 'text-blue-600 font-medium' : isPast ? 'text-gray-400' : ''}>
                        {formatDate(day.date, i18n.language)}
                      </span>
                      {isToday && <span className="text-blue-600 text-xs">({t('planDetail.todayPlan').replace('📅 ', '')})</span>}
                      {hasCheckin && <span className="text-green-500">✓</span>}
                      {!hasCheckin && isPast && <span className="text-red-500">✕</span>}
                    </div>
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>

        {/* 选中的训练日内容 */}
        {selectedDay && (
          <div className="space-y-3">
            {selectedDay.exercises.map((exercise, index) => {
              return (
                <div
                  key={exercise.id}
                  className="p-4 bg-white rounded-lg border"
                >
                  {/* 动作名称 */}
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-medium text-sm">
                      {index + 1}
                    </div>
                    <h5 className="font-medium">{getExerciseName(exercise.exercise, i18n.language)}</h5>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/**
 * 媒体预览模态框
 */
function MediaPreviewModal({
  previewMedia,
  onClose,
  t,
}: {
  previewMedia: MediaPreview
  onClose: () => void
  t: (key: string) => string
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-medium">
            {previewMedia.type === 'video' ? t('planDetail.videoDemo') : t('planDetail.imageDemo')} - {previewMedia.exerciseName}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4">
          {previewMedia.type === 'video' ? (
            <video
              src={previewMedia.url}
              controls
              autoPlay
              className="w-full max-h-[70vh] object-contain bg-black rounded-lg"
            />
          ) : (
            <div className="flex items-center justify-center">
              <img
                src={previewMedia.url}
                alt={previewMedia.exerciseName}
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          )}
        </div>

        <div className="p-4 border-t flex justify-end">
          <Button onClick={onClose} variant="outline">{t('planDetail.closeMonitor')}</Button>
        </div>
      </div>
    </div>
  )
}

/**
 * 动作指导模态框组件
 */
function ExerciseGuideModal({
  guideExercise,
  onClose,
  onMonitor,
  t,
  i18n,
}: {
  guideExercise: {
    exerciseName: string
    reps: string
    description: string
    videoUrl?: string | null
    mediaUrl?: string | null
  }
  onClose: () => void
  onMonitor: () => void
  t: (key: string) => string
  i18n: { language: string }
}) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header - 动作名称 + 实时监测按钮 */}
        <div className="p-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-medium">{guideExercise.exerciseName}</h3>
            <button
              onClick={onMonitor}
              className="px-3 py-1 bg-green-500 text-white rounded-md text-xs hover:bg-green-600 flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              {t('planDetail.realtimeMonitor')}
            </button>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* 次数 */}
          <div className="flex flex-wrap gap-3">
            <span className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm">
              💪 {guideExercise.reps}
            </span>
          </div>

          {/* 媒体展示 */}
          {(guideExercise.videoUrl || guideExercise.mediaUrl) && (
            <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
              {guideExercise.videoUrl ? (
                <video
                  src={guideExercise.videoUrl.startsWith('/') ? `${API_BASE_URL}${guideExercise.videoUrl}` : guideExercise.videoUrl}
                  controls
                  className="w-full h-full object-contain"
                />
              ) : (
                <img
                  src={guideExercise.mediaUrl!.startsWith('/') ? `${API_BASE_URL}${guideExercise.mediaUrl!}` : guideExercise.mediaUrl!}
                  alt={guideExercise.exerciseName}
                  className="w-full h-full object-contain"
                />
              )}
            </div>
          )}

          {/* 动作描述 */}
          {guideExercise.description && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">
                {i18n.language === 'zh' ? '动作说明：' : 'Instructions:'}
              </p>
              <p className="text-gray-700 whitespace-pre-line">{guideExercise.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
