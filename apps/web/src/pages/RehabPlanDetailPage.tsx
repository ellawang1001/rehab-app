import { contentFallback, normalizeEnglishDosing } from '@/lib/localization'
import { displayError } from '@/lib/errors'
import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { DetailPageSkeleton } from '@/components/skeletons'
import { getExerciseName } from '@/lib/localization'
import { useRehabPlanDetail, useRehabPlanCheckins, useCreateRehabCheckin, useUpdateRehabPlanStatus, type CheckinFormData } from '@/hooks/useRehabPlanDetail'
import { useToast } from '@/components/ui/Toast'
import { getCameraStream, stopGlobalStream } from '@/lib/camera-manager'

import { API_BASE_URL } from '@/lib/api-config'
import LottieBox from '@/components/LottieBox'
import { mediaSrc } from '@/lib/user-exercises.api'

/**
 * 根据日期字符串获取星期几
 */
function getWeekDay(dateStr: string, lang: string): string {
  const date = new Date(dateStr)
  const weekdaysZH = ['日', '一', '二', '三', '四', '五', '六']
  const weekdaysEN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return lang === 'zh' ? `周${weekdaysZH[date.getDay()]}` : weekdaysEN[date.getDay()]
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

// 实时监测模态框组件
interface PoseMonitorModalProps {
  exerciseName: string
  lottieUrl?: string | null
  videoUrl?: string | null
  mediaUrl?: string | null
  onClose: () => void
  t: (key: string) => string
}

function PoseMonitorModal({ exerciseName, lottieUrl, videoUrl, mediaUrl, onClose, t }: PoseMonitorModalProps) {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const videoRef = React.useRef<HTMLVideoElement>(null)

  useEffect(() => {
    // 启动摄像头（复用全局流）
    getCameraStream()
      .then((mediaStream) => {
        setStream(mediaStream)
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream
        }
      })
      .catch((err) => {
        console.error('摄像头启动失败:', err)
        setError(t('planDetail.loadFailed'))
      })

    return () => {
      // 不停止流，由页面卸载时统一关闭
    }
  }, [])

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
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
              {error}
            </div>
          )}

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
                {lottieUrl ? (
                  <LottieBox src={mediaSrc(lottieUrl)} autoplay loop className="w-full h-full" />
                ) : videoUrl ? (
                  <video
                    src={videoUrl.startsWith('/') ? `${API_BASE_URL}${videoUrl}` : videoUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : mediaUrl ? (
                  <img
                    src={mediaUrl.startsWith('/') ? `${API_BASE_URL}${mediaUrl}` : mediaUrl}
                    alt={exerciseName}
                    className="w-full h-full object-cover"
                  />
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
              💡 <strong>{t('planDetail.tips')}：</strong>{t('planDetail.cameraTip')}
            </p>
            <p className="text-xs text-blue-600 mt-2">
              {t('planDetail.poseAnalysisTip')}
            </p>
          </div>
        </div>

        <div className="p-4 border-t flex justify-end">
          <Button onClick={onClose} variant="outline">{t('planDetail.closeMonitor')}</Button>
        </div>
      </div>
    </div>
  )
}

export default function RehabPlanDetailPage() {
  const { t, i18n } = useTranslation()
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { showToast, ToastComponent } = useToast()

  // React Query hooks
  const { data: plan, isLoading } = useRehabPlanDetail(id || null)
  const { data: checkinStatus = {} } = useRehabPlanCheckins(id || null)
  const createCheckinMutation = useCreateRehabCheckin()
  const updatePlanStatusMutation = useUpdateRehabPlanStatus()

  // UI state
  const [selectedWeek, setSelectedWeek] = useState<number>(1)
  const [expandedDay, setExpandedDay] = useState<string | null>(null)
  const [monitoringExercise, setMonitoringExercise] = useState<{
    exerciseName: string
    lottieUrl?: string | null
    videoUrl?: string | null
    mediaUrl?: string | null
  } | null>(null)

  // 设置当前日期的训练日为展开状态
  React.useEffect(() => {
    if (plan) {
      setSelectedWeek(plan.currentWeek)
      const today = new Date()
      const startDate = new Date(plan.startDate)
      const diffDays = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
      const currentDayInPlan = diffDays % 7
      if (diffDays >= 0) {
        setExpandedDay(`day${currentDayInPlan}`)
      }
    }
  }, [plan])

  // 页面卸载时清理摄像头流
  useEffect(() => {
    return () => {
      stopGlobalStream()
    }
  }, [])

  const handleCheckin = async (scheduledDate: string) => {
    if (!plan) return

    const existingStatus = checkinStatus[scheduledDate]

    if (existingStatus === 'COMPLETED') {
      showToast(t('planDetail.alreadyCheckedIn'), 'info')
      return
    }

    try {
      const data: CheckinFormData = {
        planId: plan.id,
        planType: 'REHAB',
        scheduledDate,
        status: 'COMPLETED',
        rating: 5,
      }

      await createCheckinMutation.mutateAsync(data)
      showToast(t('planDetail.checkinSuccess'), 'success')
    } catch (err) {
      showToast(err instanceof Error ? displayError(err.message) : t('planDetail.checkinFailed'), 'error')
    }
  }

  const handleComplete = async () => {
    if (!plan) return
    try {
      await updatePlanStatusMutation.mutateAsync({ id: plan.id, data: { status: 'COMPLETED' } })
      showToast(t('planDetail.planCompleted'), 'success')
      navigate('/my-plans')
    } catch (err) {
      showToast(err instanceof Error ? displayError(err.message) : t('planDetail.operationFailed'), 'error')
    }
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      ACTIVE: t('common.active'),
      COMPLETED: t('common.completed'),
    }
    return labels[status] || status
  }

  // 获取指定周的每天训练内容
  const getExercisesForWeek = (week: number) => {
    if (!plan?.exercisesByWeek) return {}
    return plan.exercisesByWeek[`week${week}`] || {}
  }

  // 计算需要显示的周数范围
  const getWeeksRange = () => {
    if (!plan) return []
    const weeks = []
    for (let i = 1; i <= plan.totalWeeks; i++) {
      weeks.push(i)
    }
    return weeks
  }

  if (isLoading) {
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

  if (!plan) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{t('planDetail.loadFailed')}</CardTitle>
            <CardDescription>{t('planDetail.rehabPlanNotExist')}</CardDescription>
          </CardHeader>
          <CardContent>
            <button
              onClick={() => navigate('/my-plans')}
              className="text-blue-600 hover:underline"
            >
              {t('planDetail.backToRehabPlans')}
            </button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const weekExercises = getExercisesForWeek(selectedWeek)
  const weeksRange = getWeeksRange()

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto max-w-4xl px-4">
        {/* 返回按钮 */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/my-plans')}
            className="text-blue-600 hover:underline"
          >
            ← {t('planDetail.backToPlans')}
          </button>
        </div>

        {/* 计划概览 */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl">{getExerciseName(plan.template, i18n.language)}</CardTitle>
                <CardDescription className="mt-1">
                  {t('planDetail.rehabPlan')}
                </CardDescription>
              </div>
              <span
                className={`inline-block px-3 py-1 rounded-full text-sm ${
                  plan.status === 'ACTIVE'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-blue-100 text-blue-800'
                }`}
              >
                {getStatusLabel(plan.status)}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-500">{t('planDetail.startDate')}</p>
                <p className="font-medium">{new Date(plan.startDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t('planDetail.expectedEnd')}</p>
                <p className="font-medium">{new Date(plan.expectedEndDate).toLocaleDateString(i18n.language === 'zh' ? 'zh-CN' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t('planDetail.currentWeek')}</p>
                <p className="font-medium">
                  {t('planDetail.week')} {plan.currentWeek}/{plan.totalWeeks}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t('planDetail.totalWeeks')}</p>
                <p className="font-medium">{plan.totalWeeks} {t('planDetail.weeks')}</p>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex gap-2 mt-6 pt-6 border-t">
              {plan.status === 'ACTIVE' ? (
                <Button onClick={handleComplete} variant="default">
                  {t('planDetail.completePlan')}
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>

        {/* 周选择器 */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{t('planDetail.selectWeek')}</CardTitle>
            <CardDescription>{t('planDetail.week')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {weeksRange.map((week) => (
                <button
                  key={week}
                  onClick={() => setSelectedWeek(week)}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    selectedWeek === week
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {t('myPlans.week')} {week} {t('planDetail.week')}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 训练内容 - 按天展示 */}
        <Card>
          <CardHeader>
            <CardTitle>{t('planDetail.weekContent', { week: selectedWeek })}</CardTitle>
            <CardDescription>
              {i18n.language === 'zh'
                ? plan.template.descriptionZh
                : contentFallback(plan.template.descriptionEn, plan.template.descriptionZh, 'English plan description is unavailable.') || t('exercises.title')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {Object.keys(weekExercises).length > 0 ? (
              <div className="space-y-4">
                {Object.entries(weekExercises)
                  .sort(([a], [b]) => parseInt(a.split('day')[1]) - parseInt(b.split('day')[1]))
                  .map(([dayKey, exercises]) => {
                    const weekDay = getWeekDay(new Date().toISOString(), i18n.language)
                    const isExpanded = expandedDay === dayKey

                    return (
                      <div
                        key={dayKey}
                        className="p-4 bg-gray-50 rounded-lg border"
                      >
                        {/* 头部 - 可点击 */}
                        <div
                          className="flex items-center gap-2 mb-2 cursor-pointer select-none"
                          onClick={() => setExpandedDay(isExpanded ? null : dayKey)}
                        >
                          <span className="inline-flex items-center justify-center w-8 h-8 bg-primary text-primary-foreground rounded-full font-medium text-sm">
                            {parseInt(dayKey.split('day')[1]) + 1}
                          </span>
                          <h4 className="font-medium text-lg">
                            {i18n.language === 'zh' ? weekDay : weekDay}
                          </h4>
                          <span className="text-sm text-gray-500">
                            ({exercises.length} {t('planDetail.exercises')})
                          </span>
                          {/* 打卡状态/按钮 */}
                          <div className="ml-auto flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            {(() => {
                              const today = new Date().toISOString().split('T')[0]
                              const dayStatus = getDayStatus(today)
                              const hasCheckin = checkinStatus[today] === 'COMPLETED'

                              // 过去的日期：显示打卡状态
                              if (dayStatus === 'past') {
                                return hasCheckin ? (
                                  <span className="text-green-500">
                                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                  </span>
                                ) : (
                                  <span className="text-red-500">
                                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                    </svg>
                                  </span>
                                )
                              }

                              // 今天的日期：有计划的显示打卡按钮
                              if (dayStatus === 'today') {
                                if (hasCheckin) {
                                  return (
                                    <span className="text-green-500">
                                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                      </svg>
                                    </span>
                                  )
                                }
                                return (
                                  <button
                                    onClick={() => handleCheckin(today)}
                                    disabled={createCheckinMutation.isPending}
                                    className="px-3 py-1 bg-blue-500 text-white rounded-md text-sm hover:bg-blue-600 disabled:bg-gray-400"
                                  >
                                    {createCheckinMutation.isPending ? t('common.loading') : t('planDetail.checkIn')}
                                  </button>
                                )
                              }

                              // 未来的日期：不显示任何内容
                              return null
                            })()}
                          </div>
                          <span className="text-gray-400">
                            {isExpanded ? (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                              </svg>
                            ) : (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            )}
                          </span>
                        </div>

                        {/* 训练内容 - 展开时显示 */}
                        {isExpanded && (
                          <div className="space-y-4">
                            {exercises.map((exercise, index) => {
                              const isToday = getDayStatus(new Date().toISOString()) === 'today'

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
                                  {i18n.language === 'zh' && exercise.exercise.nameEn && (
                                    <p className="text-sm text-gray-500">{exercise.exercise.nameEn}</p>
                                  )}
                                  {i18n.language !== 'zh' && exercise.exercise.nameZh && (
                                    <p className="text-sm text-gray-500">{exercise.exercise.nameZh}</p>
                                  )}
                                  {isToday && (
                                    <button
                                      onClick={() => setMonitoringExercise({
                                        exerciseName: exercise.exercise.nameZh,
                                        lottieUrl: exercise.exercise.lottieUrl,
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
                                  )}
                                </div>

                                {/* 动作描述 */}
                                {exercise.exercise.descriptionZh && (
                                  <p className="text-gray-700 mb-3 text-sm">
                                    {exercise.exercise.descriptionZh}
                                  </p>
                                )}

                                {/* 训练参数 */}
                                <div className="flex flex-wrap gap-3">
                                  {exercise.frequency && (
                                    <span className="inline-flex items-center px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs">
                                      📋 {exercise.frequency}
                                    </span>
                                  )}
                                  {exercise.reps && (
                                    <span className="inline-flex items-center px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs">
                                      💪 {i18n.language === 'zh' ? exercise.reps : normalizeEnglishDosing(exercise.reps)} {t('planDetail.reps')}
                                    </span>
                                  )}
                                  {exercise.startWeek && exercise.endWeek && (
                                    <span className="inline-flex items-center px-2.5 py-1 bg-purple-50 text-purple-700 rounded-full text-xs">
                                      📅 {t('planDetail.week')} {exercise.startWeek}-{exercise.endWeek}
                                    </span>
                                  )}
                                </div>

                                {/* 媒体资源 */}
                                {(exercise.exercise.lottieUrl || exercise.exercise.mediaUrl || exercise.exercise.videoUrl) && (
                                  <div className="border-t pt-3 mt-3">
                                    <div className="flex flex-wrap gap-4">
                                      {(exercise.exercise.lottieUrl || exercise.exercise.mediaUrl) && (
                                        <div>
                                          <p className="text-xs text-gray-500 mb-2">{t('planDetail.exerciseDemo')}</p>
                                          {exercise.exercise.lottieUrl ? (
                                            <LottieBox src={mediaSrc(exercise.exercise.lottieUrl)} autoplay loop className="w-32 h-32 rounded-lg border bg-gray-50" />
                                          ) : (
                                            <img
                                              src={exercise.exercise.mediaUrl!.startsWith('/') ? `${API_BASE_URL}${exercise.exercise.mediaUrl!}` : exercise.exercise.mediaUrl!}
                                              alt={exercise.exercise.nameZh}
                                              className="w-32 h-32 object-cover rounded-lg border"
                                              onError={(e) => {
                                                const target = e.target as HTMLImageElement
                                                target.style.display = 'none'
                                              }}
                                            />
                                          )}
                                        </div>
                                      )}
                                      {exercise.exercise.videoUrl && (
                                        <div>
                                          <p className="text-xs text-gray-500 mb-2">{t('planDetail.tutorialVideo')}</p>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                              const videoUrl = exercise.exercise.videoUrl!.startsWith('/') ? `${API_BASE_URL}${exercise.exercise.videoUrl!}` : exercise.exercise.videoUrl!
                                              window.open(videoUrl, '_blank', 'noopener,noreferrer')
                                            }}
                                            className="h-32 w-32 flex-col gap-2"
                                          >
                                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span className="text-xs">{t('planDetail.clickToWatch')}</span>
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )})}
                          </div>
                        )}
                      </div>
                    )
                  })}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">
                {t('planDetail.noExercises', { week: selectedWeek })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 实时监测模态框 */}
        {monitoringExercise && (
          <PoseMonitorModal
            exerciseName={monitoringExercise.exerciseName}
            lottieUrl={monitoringExercise.lottieUrl}
            videoUrl={monitoringExercise.videoUrl}
            mediaUrl={monitoringExercise.mediaUrl}
            onClose={() => setMonitoringExercise(null)}
            t={t}
          />
        )}

        {/* Toast 通知 */}
        {ToastComponent}
      </div>
    </div>
  )
}
