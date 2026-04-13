import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/Button'
import { API_BASE_URL } from '@/lib/api-config'
import { getAiCoachConfig, type AiCoachConfigResponse } from '@/lib/ai-coach.api'
import {
  calculateAngle,
  calculateScore,
  speak,
  drawSkeleton,
  drawAngleHighlight,
  MEDIAPIPE_LANDMARKS,
} from '@/lib/ai-coach.utils'

interface PoseMonitorModalProps {
  exerciseName: string
  videoUrl?: string | null
  mediaUrl?: string | null
  aiCoachConfigId?: string | null
  weekNumber?: number
  userPlanId?: string
  onClose: () => void
  t: (key: string) => string
  i18n: { language: string }
}

export const PoseMonitorModal = React.memo(({
  exerciseName,
  videoUrl,
  mediaUrl,
  aiCoachConfigId,
  weekNumber,
  userPlanId,
  onClose,
  t,
  i18n,
}: PoseMonitorModalProps) => {
  const [error, setError] = useState<string | null>(null)
  const [permissionRequested, setPermissionRequested] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animFrameRef = useRef<number | undefined>(undefined)

  // AI 模式状态
  const isAiMode = !!aiCoachConfigId
  const [aiConfig, setAiConfig] = useState<AiCoachConfigResponse | null>(null)
  const [currentAngle, setCurrentAngle] = useState(0)
  const [currentScore, setCurrentScore] = useState(100)
  const [totalReps, setTotalReps] = useState(0)
  const [totalSets, setTotalSets] = useState(0)
  const [maxRom, setMaxRom] = useState(0)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [elapsed, setElapsed] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [saved, setSaved] = useState(false)
  const startTimeRef = useRef<Date | null>(null)
  const timerRef = useRef<number | undefined>(undefined)
  const repStateRef = useRef<{ phase: string }>({ phase: 'idle' })
  const lastVoiceTimeRef = useRef(0)
  const voiceCorrectionsRef = useRef(0)
  const configRef = useRef<AiCoachConfigResponse | null>(null)
  const poseRef = useRef<any>(null)
  const runningRef = useRef(false)
  const streamRef = useRef<MediaStream | null>(null)
  const cameraStreamRef = useRef<MediaStream | null>(null)
  const isZh = i18n.language === 'zh'

  const getCameraErrorMessage = useCallback((err: any): string => {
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
  }, [t])

  // 加载 AI 配置
  useEffect(() => {
    if (!isAiMode) return
    getAiCoachConfig({ configId: aiCoachConfigId!, weekNumber: weekNumber || 1 })
      .then((data: any) => {
        setAiConfig(data.config)
        configRef.current = data.config
      })
      .catch(() => {})
  }, [aiCoachConfigId, weekNumber, isAiMode])

  // 启动摄像头并绑定到 video 元素
  useEffect(() => {
    let cancelled = false

    if (!isAiMode) {
      const permissionStatus = localStorage.getItem('cameraPermission')
      if (permissionStatus !== 'granted') {
        setPermissionRequested(true)
      }
    }

    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      .then((mediaStream) => {
        if (cancelled) {
          mediaStream.getTracks().forEach(t => t.stop())
          return
        }
        streamRef.current = mediaStream
        cameraStreamRef.current = mediaStream
        localStorage.setItem('cameraPermission', 'granted')
        setPermissionRequested(false)

        // 立即绑定到 video 元素
        const video = videoRef.current
        if (video) {
          video.srcObject = mediaStream
          video.onloadedmetadata = async () => {
            await video.play()
            setCameraReady(true)
          }
        }
      })
      .catch((err) => {
        console.error('摄像头启动失败:', err)
        if (!isAiMode) {
          setError(getCameraErrorMessage(err))
          setPermissionRequested(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  // AI 模式：MediaPipe 推理（cameraReady 后启动）
  useEffect(() => {
    if (!isAiMode || !aiConfig || !cameraReady) return

    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    runningRef.current = true

    const initPose = async () => {
      if (!poseRef.current) {
        const PoseModule = await import('@mediapipe/pose')
        poseRef.current = new PoseModule.Pose({
          locateFile: (file: string) => `/mediapipe/pose/${file}`,
        })

        // onResults 必须在 initialize 之前注册
        poseRef.current.onResults((results: any) => {
          if (!runningRef.current) return
          const ctx = canvas.getContext('2d')
          if (!ctx) return

          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.save()
          ctx.translate(canvas.width, 0)
          ctx.scale(-1, 1)
          if (video.videoWidth) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
          }
          ctx.restore()

          const cfg = configRef.current
          if (!cfg || !results.poseLandmarks || cfg.angleConfig?.length === 0) return

          const landmarks = results.poseLandmarks
          drawSkeleton(ctx, landmarks, canvas.width, canvas.height, i18n.language === 'zh')

          const angleDef = cfg.angleConfig[0]
          const lmA = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[0]]]
          const lmB = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[1]]]
          const lmC = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[2]]]

          if (lmA && lmB && lmC) {
            const minVis = Math.min(lmA.visibility ?? 0, lmB.visibility ?? 0, lmC.visibility ?? 0)
            if (minVis >= 0.5) {
              drawAngleHighlight(ctx, lmA, lmB, lmC, canvas.width, canvas.height)
            }

            const angle = Math.round(calculateAngle({ x: lmA.x, y: lmA.y }, { x: lmB.x, y: lmB.y }, { x: lmC.x, y: lmC.y }))
            setCurrentAngle(angle)
            setMaxRom((prev) => (angle > prev ? angle : prev))

            if (cfg.standardAngle?.[0]) {
              const std = cfg.standardAngle[0]
              const sc = calculateScore(angle, std.targetAngle, std.tolerance)
              setCurrentScore(sc)

              // 语音反馈
              const now = Date.now()
              if (voiceEnabled && now - lastVoiceTimeRef.current > 3000) {
                if (sc < 50) {
                  speak(i18n.language === 'zh' ? `角度太低，目标 ${std.targetAngle}°，现在 ${angle}°，请再抬高一点` : `Angle too low, target ${std.targetAngle}°, now ${angle}°`, i18n.language)
                  voiceCorrectionsRef.current += 1
                } else if (sc >= 50 && sc < 90) {
                  speak(i18n.language === 'zh' ? `不错，角度 ${angle}°，继续加油` : `Good, angle ${angle}°, keep going`, i18n.language)
                } else if (sc >= 90) {
                  speak(i18n.language === 'zh' ? `很好，达到目标角度 ${std.targetAngle}°！` : `Great, reached target ${std.targetAngle}°!`, i18n.language)
                }
                lastVoiceTimeRef.current = now
              }

              // 计数（3状态机：idle/up/down，防误触）
              if (cfg.repDetectionConfig) {
                const rep = cfg.repDetectionConfig
                const prev = repStateRef.current
                if (angle >= rep.thresholdMax && prev.phase === 'down') {
                  setTotalReps((r) => r + 1)
                  // 每10次为一组
                  setTotalReps((r) => {
                    if (r % 10 === 0 && r > 0) {
                      setTotalSets((s) => s + 1)
                      if (voiceEnabled) {
                        speak(i18n.language === 'zh' ? `第 ${Math.ceil(r / 10)} 组完成，已做 ${r} 次` : `Set ${Math.ceil(r / 10)} complete, ${r} reps done`, i18n.language)
                      }
                    }
                    return r
                  })
                  repStateRef.current = { phase: 'idle' }
                } else if (angle <= rep.thresholdMin) {
                  repStateRef.current = { phase: 'down' }
                } else if (angle >= rep.thresholdMax * 0.8) {
                  repStateRef.current = { phase: 'up' }
                }
              }
            }
          }
        })

        // 初始化图（必须在 onResults 之后）
        await poseRef.current.initialize()
        poseRef.current.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        })
      }

      // 启动计时器
      if (!startTimeRef.current) {
        startTimeRef.current = new Date()
      }
      if (!timerRef.current) {
        timerRef.current = window.setInterval(() => {
          if (startTimeRef.current) {
            setElapsed(Math.floor((Date.now() - startTimeRef.current.getTime()) / 1000))
          }
        }, 1000)
      }

      // 持续推理循环
      const loop = async () => {
        if (!runningRef.current || !poseRef.current) return
        try {
          await poseRef.current.send({ image: video })
        } catch { /* ignore */ }
        animFrameRef.current = requestAnimationFrame(loop)
      }
      loop()
    }

    initPose()

    return () => {
      runningRef.current = false
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = undefined
      }
    }
  }, [isAiMode, aiConfig, cameraReady, voiceEnabled, i18n.language])

  // 清理（组件卸载时执行）
  useEffect(() => {
    return () => {
      runningRef.current = false
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = undefined
      }
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
      if (poseRef.current) {
        poseRef.current.close?.()
        poseRef.current = null
      }
    }
  }, [])

  // AI 模式：保存会话
  const handleSaveSession = useCallback(async () => {
    if (!aiConfig || !startTimeRef.current) {
      console.warn('[Save] Missing data:', { hasAiConfig: !!aiConfig, hasStartTime: !!startTimeRef.current })
      return
    }
    try {
      const payload = {
        configId: aiCoachConfigId,
        userPlanId,
        startTime: startTimeRef.current.toISOString(),
        endTime: new Date().toISOString(),
        durationSeconds: elapsed,
        totalReps,
        totalSets: totalSets > 0 ? totalSets : Math.max(1, Math.ceil(totalReps / 10)),
        avgScore: currentScore > 0 ? currentScore : null,
        maxRomAngle: maxRom > 0 ? maxRom : null,
        targetRomAngle: aiConfig.standardAngle?.[0]?.targetAngle || null,
        romAchievement: maxRom > 0 && aiConfig.standardAngle?.[0]?.targetAngle
          ? maxRom / aiConfig.standardAngle[0].targetAngle
          : null,
        voiceCorrectionCount: voiceCorrectionsRef.current,
        voiceEnabled,
        compensationEvents: 0,
      }
      console.log('[Save] Payload:', payload)
      const resp = await fetch(`${API_BASE_URL}/api/ai-coach/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(payload),
      })
      console.log('[Save] Response status:', resp.status)
      setSaved(true)
      // 保存成功后关闭
      setTimeout(() => {
        onClose()
      }, 800)
    } catch (e) {
      console.error('[Save] Error:', e)
    }
  }, [aiConfig, aiCoachConfigId, userPlanId, elapsed, totalReps, currentScore, maxRom, voiceEnabled])

  // AI 模式：结束训练，弹出结果
  const handleEndSession = useCallback(() => {
    runningRef.current = false
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = undefined
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = undefined
    }
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
    if (poseRef.current) {
      poseRef.current.close?.()
      poseRef.current = null
    }
    setShowResult(true)
  }, [])

  const handleRetry = useCallback(() => {
    setError(null)
    navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } })
      .then((mediaStream) => {
        streamRef.current = mediaStream
        cameraStreamRef.current = mediaStream
        localStorage.setItem('cameraPermission', 'granted')
        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream
          videoRef.current.onloadedmetadata = async () => {
            await videoRef.current?.play()
            setCameraReady(true)
          }
        }
      })
      .catch((err) => {
        const errorMessage = getCameraErrorMessage(err)
        setError(errorMessage)
      })
  }, [getCameraErrorMessage])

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
          {permissionRequested && !isAiMode && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <h4 className="font-medium text-blue-900 mb-2">{t('planDetail.cameraPermissionTitle')}</h4>
              <p className="text-sm text-blue-800 mb-2">{t('planDetail.cameraPermissionNotice')}</p>
              <p className="text-xs text-blue-600">{t('planDetail.cameraPermissionTip')}</p>
            </div>
          )}

          {error && !isAiMode && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-800 text-sm">
              <p className="font-medium mb-1">{error}</p>
              <div className="flex gap-2 mt-2">
                <button onClick={handleRetry} className="px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600">
                  {t('planDetail.tryAgain')}
                </button>
                <button onClick={onClose} className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-xs hover:bg-gray-400">
                  {t('planDetail.cancel')}
                </button>
              </div>
            </div>
          )}

          {(!error || isAiMode) && (
            <>
              {/* AI 模式：实时数据面板 + 摄像头 + Canvas */}
              {isAiMode && aiConfig && (
                <div className="mb-4">
                  <div className="grid grid-cols-5 gap-2 text-center text-sm mb-3">
                    <div className="bg-blue-50 rounded-lg p-2">
                      <div className="text-xs text-blue-600">{t('planDetail.resultDuration')}</div>
                      <div className="font-semibold">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</div>
                    </div>
                    <div className="bg-green-50 rounded-lg p-2">
                      <div className="text-xs text-green-600">{t('planDetail.resultReps')}</div>
                      <div className="font-semibold">{totalReps}</div>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-2">
                      <div className="text-xs text-purple-600">{t('planDetail.resultScore')}</div>
                      <div className="font-semibold">{currentScore}</div>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-2">
                      <div className="text-xs text-orange-600">{t('planDetail.resultAngle')}</div>
                      <div className="font-semibold">{currentAngle}°</div>
                    </div>
                    <div className="bg-amber-50 rounded-lg p-2">
                      <div className="text-xs text-amber-600">{t('planDetail.resultMaxRom')}</div>
                      <div className="font-semibold">{maxRom > 0 ? `${maxRom}°` : '--'}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* 摄像头画面（不分栏） */}
              <div className="mb-4">
                <p className="text-sm font-medium mb-2 text-center">{t('planDetail.yourMovement')}</p>
                <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden relative">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                  {isAiMode && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />}
                </div>
                <p className="text-xs text-gray-500 mt-2 text-center">
                  {isAiMode
                    ? (isZh ? '📷 AI 姿态检测运行中' : '📷 AI pose detection active')
                    : (isZh ? '📹 摄像头已启动' : '📹 Camera started')}
                </p>
              </div>

              {/* AI 模式：语音开关和结束按钮 */}
              {isAiMode && aiConfig && (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{isZh ? '语音指导' : 'Voice Guidance'}</span>
                    <button
                      onClick={() => setVoiceEnabled((v) => !v)}
                      className={`w-12 h-6 rounded-full transition-colors ${voiceEnabled ? 'bg-green-500' : 'bg-gray-300'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${voiceEnabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
                    </button>
                  </div>
                  <button
                    onClick={handleEndSession}
                    className="px-4 py-2 bg-gray-600 text-white rounded-md text-sm hover:bg-gray-700"
                  >
                    {isZh ? '结束训练' : 'End Training'}
                  </button>
                </div>
              )}

              {!isAiMode && (
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
                  <p className="text-sm text-blue-800">
                    💡 <strong>{t('planDetail.tips')}</strong>：{t('planDetail.cameraTip')}
                  </p>
                  <p className="text-xs text-blue-600 mt-2">
                    {t('planDetail.poseAnalysisTip')}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {!isAiMode && (
          <div className="p-4 border-t flex justify-end">
            <Button onClick={onClose} variant="outline">{t('planDetail.closeMonitor')}</Button>
          </div>
        )}
      </div>

      {/* 训练结果弹窗 */}
      {showResult && isAiMode && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-4 border-b">
              <h3 className="text-lg font-medium">{t('planDetail.trainingResult')}</h3>
            </div>
            <div className="p-4">
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-blue-50 rounded-lg p-3 text-center">
                  <div className="text-xs text-blue-600">{t('planDetail.resultDuration')}</div>
                  <div className="font-semibold text-lg">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</div>
                </div>
                <div className="bg-green-50 rounded-lg p-3 text-center">
                  <div className="text-xs text-green-600">{t('planDetail.resultReps')}</div>
                  <div className="font-semibold text-lg">{totalReps}</div>
                </div>
                <div className="bg-purple-50 rounded-lg p-3 text-center">
                  <div className="text-xs text-purple-600">{t('planDetail.resultScore')}</div>
                  <div className="font-semibold text-lg">{currentScore}</div>
                </div>
                <div className="bg-amber-50 rounded-lg p-3 text-center">
                  <div className="text-xs text-amber-600">{t('planDetail.resultMaxRom')}</div>
                  <div className="font-semibold text-lg">{maxRom > 0 ? `${maxRom}°` : '--'}</div>
                </div>
                <div className="bg-pink-50 rounded-lg p-3 text-center">
                  <div className="text-xs text-pink-600">{isZh ? '组数' : 'Sets'}</div>
                  <div className="font-semibold text-lg">{totalSets > 0 ? totalSets : Math.max(1, Math.ceil(totalReps / 10))}</div>
                </div>
              </div>
              {saved && (
                <div className="text-sm text-green-600 text-center mb-2">
                  {isZh ? `✅ ${t('planDetail.resultSaved')}` : `✅ ${t('planDetail.resultSaved')}`}
                </div>
              )}
              {aiConfig?.standardAngle?.[0] && (
                <div className="text-sm text-gray-600 text-center">
                  {t('planDetail.resultTarget')}: {aiConfig.standardAngle[0].targetAngle}° ± {aiConfig.standardAngle[0].tolerance}°
                </div>
              )}
            </div>
            <div className="p-4 border-t flex gap-3 justify-end">
              <button
                onClick={() => onClose()}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md text-sm hover:bg-gray-300"
              >
                {t('planDetail.resultClose')}
              </button>
              <button
                onClick={async () => {
                  await handleSaveSession()
                }}
                className="px-4 py-2 bg-green-500 text-white rounded-md text-sm hover:bg-green-600"
              >
                {t('planDetail.save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
})

PoseMonitorModal.displayName = 'PoseMonitorModal'

export default PoseMonitorModal
