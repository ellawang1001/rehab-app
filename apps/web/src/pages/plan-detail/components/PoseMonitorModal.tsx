import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/Button'
import { saveAiCoachSession } from '@/lib/ai-coach.api'
import { displayError } from '@/lib/errors'
import { getAiCoachConfig, type AiCoachConfigResponse } from '@/lib/ai-coach.api'
import { getCameraStream, stopGlobalStream } from '@/lib/camera-manager'
import {
  calculateAngle,
  calculateScore,
  speak,
  drawSkeleton,
  drawAngleHighlight,
  MEDIAPIPE_LANDMARKS,
} from '@/lib/ai-coach.utils'
import { loadMediaPipePose } from '@/lib/mediapipe-loader'

interface PoseMonitorModalProps {
  exerciseName: string
  videoUrl?: string | null
  mediaUrl?: string | null
  aiCoachConfigId?: string | null
  weekNumber?: number
  userPlanId?: string
  selectedSide?: 'left' | 'right'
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
  selectedSide = 'left',
  onClose,
  t,
  i18n,
}: PoseMonitorModalProps) => {
  const [error, setError] = useState<string | null>(null)
  const [startupAttempt, setStartupAttempt] = useState(0)
  const [permissionRequested, setPermissionRequested] = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animFrameRef = useRef<number | undefined>(undefined)

  // AI 模式状态
  const isAiMode = !!aiCoachConfigId
  const [aiConfig, setAiConfig] = useState<AiCoachConfigResponse | null>(null)
  const [currentAngle, setCurrentAngle] = useState(0)
  const [currentScore, setCurrentScore] = useState(0)
  const [avgScore, setAvgScore] = useState<number | null>(null)
  const [totalReps, setTotalReps] = useState(0)
  const [totalSets, setTotalSets] = useState(0)
  const [maxRom, setMaxRom] = useState(0)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [elapsed, setElapsed] = useState(0)
  const [showResult, setShowResult] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const savingRef = useRef(false)
  const mountedRef = useRef(true)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout>>()
  const [isPaused, setIsPaused] = useState(false)
  const [lastVoicePrompt, setLastVoicePrompt] = useState('')
  const startTimeRef = useRef<Date | null>(null)
  const timerRef = useRef<number | undefined>(undefined)
  const repStateRef = useRef<{ phase: string }>({ phase: 'idle' })
  const lastVoiceTimeRef = useRef(0)
  const voiceCorrectionsRef = useRef(0)
  const isPausedRef = useRef(false)
  // 新 Rep 评分 refs
  const isRepActiveRef = useRef(false)
  const currentHoldRef = useRef(0)              // 当前连续保持在目标区的时间
  const maxHoldRef = useRef(0)                  // 当前 rep 最长连续保持时间
  const repScoresRef = useRef<number[]>([])
  const repLastTimestampRef = useRef(0)
  const repStartTimeRef = useRef(0)
  const angleBufferRef = useRef<number[]>([])   // 5 帧角度滑动窗口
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
    let cancelled = false
    setAiConfig(null)
    getAiCoachConfig({ configId: aiCoachConfigId!, weekNumber: weekNumber || 1 })
      .then((data: any) => {
        if (cancelled) return
        if (!data.config) throw new Error('Missing AI configuration')
        setAiConfig(data.config)
        configRef.current = data.config
      })
      .catch(() => {
        if (!cancelled) setError(isZh ? '加载 AI 配置失败，请重试。' : 'Unable to load AI configuration. Please try again.')
      })
    return () => { cancelled = true }
  }, [aiCoachConfigId, weekNumber, isAiMode, startupAttempt])

  // 启动摄像头并绑定到 video 元素（复用全局流）
  useEffect(() => {
    let cancelled = false

    if (!isAiMode) {
      const permissionStatus = localStorage.getItem('cameraPermission')
      if (permissionStatus !== 'granted') {
        setPermissionRequested(true)
      }
    }

    getCameraStream()
      .then((mediaStream) => {
        if (cancelled) return
        streamRef.current = mediaStream
        cameraStreamRef.current = mediaStream
        localStorage.setItem('cameraPermission', 'granted')
        setPermissionRequested(false)

        // 立即绑定到 video 元素
        const video = videoRef.current
        if (video) {
          video.srcObject = mediaStream
          video.onloadedmetadata = async () => {
            try {
              await video.play()
              if (!cancelled) setCameraReady(true)
            } catch (err) {
              if (!cancelled) setError(getCameraErrorMessage(err))
            }
          }
        }
      })
      .catch((err) => {
        console.error('摄像头启动失败:', err)
        if (!cancelled) {
          setError(getCameraErrorMessage(err))
          setPermissionRequested(false)
        }
      })

    return () => {
      cancelled = true
      stopGlobalStream()
    }
  }, [startupAttempt])

  // Canvas 尺寸同步
  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !isAiMode) return

    const resize = () => {
      canvas.width = video.videoWidth || 640
      canvas.height = video.videoHeight || 480
    }
    video.addEventListener('loadedmetadata', resize)
    video.addEventListener('resize', resize)
    resize()

    return () => {
      video.removeEventListener('loadedmetadata', resize)
      video.removeEventListener('resize', resize)
    }
  }, [isAiMode])

  // AI 模式：MediaPipe 推理（cameraReady 后启动）
  useEffect(() => {
    if (!isAiMode || !aiConfig || !cameraReady || error || showResult) return

    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    runningRef.current = true
    let cancelled = false
    let ownedPose: any = null

    const initPose = async () => {
      if (!poseRef.current) {
        const PoseCtor = await loadMediaPipePose()
        if (cancelled) return
        const pose = new PoseCtor({
          locateFile: (file: string) => `/mediapipe/pose/${file}`,
        })

        ownedPose = pose
        // onResults 必须在 initialize 之前注册
        pose.onResults((results: any) => {
          if (cancelled || !runningRef.current || isPausedRef.current) return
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

          // 按选择的侧别过滤 angleConfig
          const angleDef = cfg.angleConfig.find((ac: any) => ac.side === selectedSide) || cfg.angleConfig[0]
          const lmA = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[0]]]
          const lmB = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[1]]]
          const lmC = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[2]]]

          if (lmA && lmB && lmC) {
            const minVis = Math.min(lmA.visibility ?? 0, lmB.visibility ?? 0, lmC.visibility ?? 0)
            const isBodyVisible = minVis >= 0.5

            // 【可见性修复】只有在身体可见时才计算角度、更新 ROM 和计数
            let effectiveAngle = 0
            if (isBodyVisible) {
              drawAngleHighlight(ctx, lmA, lmB, lmC, canvas.width, canvas.height)

              const rawAngle = Math.round(calculateAngle({ x: lmA.x, y: lmA.y }, { x: lmB.x, y: lmB.y }, { x: lmC.x, y: lmC.y }))

              // 20 帧滑动平均：push 新角度，保留最近 20 帧
              const buf = angleBufferRef.current
              buf.push(rawAngle)
              if (buf.length > 20) buf.shift()
              const angle = buf.length >= 2
                ? Math.round(buf.reduce((a, b) => a + b, 0) / buf.length)
                : rawAngle

              // decreasing 模式：翻转角度，统一按 increasing 处理
              const repDir = cfg.repDetectionConfig?.repDirection || 'increasing'
              effectiveAngle = repDir === 'decreasing' ? 180 - angle : angle

              setCurrentAngle(effectiveAngle)
              setMaxRom((prev) => (effectiveAngle > prev ? effectiveAngle : prev))

              // ===== 新 Rep 评分逻辑 =====
              if (cfg.standardAngle?.[0]) {
                const std = cfg.standardAngle[0]
                const targetAngle = std.targetAngle
                const tolerance = std.tolerance
                const phaseHold = cfg.tempoConfig?.phaseHold || 0

                const inTargetZone = effectiveAngle >= targetAngle && effectiveAngle <= targetAngle + tolerance
                const repEndThreshold = targetAngle - tolerance

                const now = Date.now()
                const dt = repLastTimestampRef.current
                  ? (now - repLastTimestampRef.current) / 1000
                  : 0
                repLastTimestampRef.current = now

                // Rep 开始：角度进入目标区
                if (!isRepActiveRef.current && inTargetZone) {
                  isRepActiveRef.current = true
                  currentHoldRef.current = 0
                  maxHoldRef.current = 0
                  repStartTimeRef.current = now
                }

                // Rep 进行中
                if (isRepActiveRef.current) {
                  if (inTargetZone) {
                    // 在目标区内：累加连续保持时间
                    currentHoldRef.current += dt > 0 ? dt : 0
                  } else {
                    // 掉出目标区：更新 maxHold，重置当前连续计时
                    if (currentHoldRef.current > maxHoldRef.current) {
                      maxHoldRef.current = currentHoldRef.current
                    }
                    currentHoldRef.current = 0
                  }

                  // Rep 结束：角度越过结束阈值
                  if (isRepActiveRef.current && effectiveAngle <= repEndThreshold) {
                    isRepActiveRef.current = false
                    const totalTime = (now - repStartTimeRef.current) / 1000
                    const finalHold = Math.max(maxHoldRef.current, currentHoldRef.current)
                    const efficiencyRatio = Math.min(finalHold / Math.max(totalTime, 0.01), 1)
                    const score = phaseHold > 0
                      ? Math.round(100 * Math.min(finalHold / phaseHold, 1) * Math.sqrt(efficiencyRatio))
                      : Math.round(100 * Math.sqrt(efficiencyRatio))
                    repScoresRef.current.push(score)
                    setCurrentScore(score)

                    const total = repScoresRef.current.length
                    const avg = Math.round(repScoresRef.current.reduce((a, b) => a + b, 0) / total)
                    setAvgScore(avg)

                    // 语音报分
                    if (voiceEnabled && now - lastVoiceTimeRef.current > 2000) {
                      const msg = i18n.language === 'zh' ? `${score}分，下一个` : `${score} points, next`
                      speak(msg, i18n.language)
                      setLastVoicePrompt(msg)
                      lastVoiceTimeRef.current = now
                    }

                    setTotalReps(total)
                    if (total > 0 && total % 10 === 0) {
                      setTotalSets((s) => s + 1)
                      if (voiceEnabled) {
                        const setMsg = i18n.language === 'zh' ? `第 ${total / 10} 组完成！` : `Set ${total / 10} complete!`
                        speak(setMsg, i18n.language)
                        setLastVoicePrompt(setMsg)
                      }
                    }
                  }
                }

                // 实时分数（rep 进行中用 calculateScore）
                const sc = calculateScore(effectiveAngle, targetAngle, tolerance)
                if (isRepActiveRef.current) {
                  setCurrentScore(sc)
                }
              }
            }

            // Canvas 浮层：5 行信息（与 AICoachPage 一致）
            if (cfg.standardAngle?.[0]) {
              const std = cfg.standardAngle[0]
              const targetAngle = std.targetAngle
              const phaseHoldCfg = cfg.tempoConfig?.phaseHold || 0
              const rounded = currentAngle
              const currentHold = currentHoldRef.current.toFixed(1)
              const maxHold = maxHoldRef.current.toFixed(1)
              const reps = repScoresRef.current.length
              const lastScore = repScoresRef.current.length > 0 ? repScoresRef.current[repScoresRef.current.length - 1] : 0
              const displayScore = isRepActiveRef.current ? 0 : lastScore
              const scoreColor = displayScore >= 80 ? '#4ade80' : displayScore >= 50 ? '#fbbf24' : '#f87171'

              const landmarkLabelsZh: Record<string, string> = {
                nose: '鼻', leftShoulder: '左肩', rightShoulder: '右肩',
                leftElbow: '左肘', rightElbow: '右肘', leftWrist: '左腕', rightWrist: '右腕',
                leftHip: '左髋', rightHip: '右髋', leftKnee: '左膝', rightKnee: '右膝',
                leftAnkle: '左踝', rightAnkle: '右踝', leftFootIndex: '左脚', rightFootIndex: '右脚',
                leftHeel: '左脚跟', rightHeel: '右脚跟',
              }
              const landmarkLabelsEn: Record<string, string> = {
                nose: 'Nose', leftShoulder: 'L.Shldr', rightShoulder: 'R.Shldr',
                leftElbow: 'L.Elbow', rightElbow: 'R.Elbow', leftWrist: 'L.Wrist', rightWrist: 'R.Wrist',
                leftHip: 'L.Hip', rightHip: 'R.Hip', leftKnee: 'L.Knee', rightKnee: 'R.Knee',
                leftAnkle: 'L.Ankle', rightAnkle: 'R.Ankle', leftFootIndex: 'L.Foot', rightFootIndex: 'R.Foot',
                leftHeel: 'L.Heel', rightHeel: 'R.Heel',
              }
              const currentIsZh = i18n.language === 'zh'
              const pointLabels = (angleDef?.landmarks || []).map((lm: string) =>
                currentIsZh ? (landmarkLabelsZh[lm] || lm) : (landmarkLabelsEn[lm] || lm)
              )
              const pointsStr = pointLabels.join('→')

              const overlayHeight = isBodyVisible ? 130 : 148

              ctx.save()
              ctx.fillStyle = 'rgba(0,0,0,0.65)'
              ctx.fillRect(10, 10, 360, overlayHeight)
              ctx.font = 'bold 14px sans-serif'

              // 第 1 行：监测点
              ctx.fillStyle = '#93c5fd'
              ctx.fillText(pointsStr, 20, 30)

              // 第 2 行：目标角度 + 保持
              ctx.fillText(`${currentIsZh ? '目标' : 'Target'}: ${targetAngle}°  |  ${currentIsZh ? '保持' : 'Hold'}: ${phaseHoldCfg}s`, 20, 50)

              // 第 3 行：实时角度 + 当前
              ctx.fillStyle = '#fff'
              ctx.font = 'bold 18px sans-serif'
              ctx.fillText(`${currentIsZh ? '角度' : 'Angle'}: ${effectiveAngle}°  |  ${currentIsZh ? '当前' : 'Now'}: ${currentHold}s`, 20, 74)

              // 第 4 行：Rep + 最长
              ctx.font = '14px sans-serif'
              ctx.fillStyle = '#86efac'
              ctx.fillText(`Rep: ${reps}  |  ${currentIsZh ? '最长' : 'Best'}: ${maxHold}s`, 20, 96)

              // 第 5 行：Score
              ctx.fillStyle = scoreColor
              ctx.fillText(`Score: ${displayScore}`, 20, 116)

              if (!isBodyVisible) {
                ctx.fillStyle = '#fca5a5'
                ctx.font = 'bold 12px sans-serif'
                ctx.fillText(
                  currentIsZh ? '⚠️ 关键点不可见，请调整摄像头' : '⚠️ Landmarks not visible',
                  20, 130
                )
              }
              ctx.restore()
            }
          }
        })

        // 初始化图（必须在 onResults 之后）
        await pose.initialize()
        if (cancelled) { pose.close?.(); return }
        poseRef.current = pose
        pose.setOptions({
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
        lastVoiceTimeRef.current = 0
      }
      if (!timerRef.current) {
        timerRef.current = window.setInterval(() => {
          if (runningRef.current && !isPausedRef.current) {
            setElapsed(value => value + 1)
          }
        }, 1000)
      }

      // 持续推理循环
      const loop = async () => {
        if (cancelled || !runningRef.current || !poseRef.current) return
        if (isPausedRef.current) {
          animFrameRef.current = requestAnimationFrame(loop)
          return
        }
        try {
          await poseRef.current.send({ image: video })
        } catch { /* ignore */ }
        if (!cancelled && runningRef.current) animFrameRef.current = requestAnimationFrame(loop)
      }
      loop()
    }

    void initPose().catch(() => {
      if (ownedPose) { try { ownedPose.close?.() } catch {} }
      if (poseRef.current === ownedPose) poseRef.current = null
      if (!cancelled) setError(isZh ? 'AI \u542f\u52a8\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5\u3002' : 'Unable to start AI detection. Please try again.')
    })

    return () => {
      cancelled = true
      runningRef.current = false
      if (ownedPose && poseRef.current === ownedPose) {
        try { ownedPose.close?.() } catch {}
        poseRef.current = null
      }
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = undefined
      }
    }
  }, [isAiMode, aiConfig, cameraReady, voiceEnabled, i18n.language, selectedSide, error, showResult])

  // 清理（组件卸载时执行）
  // 注意：不停止流，由父组件页面卸载时统一关闭（camera-manager 的全局流保持活跃，避免重复弹窗）
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
      runningRef.current = false
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = undefined
      }
      if (poseRef.current) {
        poseRef.current.close?.()
        poseRef.current = null
      }
      isRepActiveRef.current = false
      currentHoldRef.current = 0
      maxHoldRef.current = 0
      repScoresRef.current = []
      repLastTimestampRef.current = 0
      repStartTimeRef.current = 0
      lastVoiceTimeRef.current = 0
      angleBufferRef.current = []
    }
  }, [])

  // AI 模式：保存会话
  const handleSaveSession = useCallback(async () => {
    if (savingRef.current || saved) return
    if (!aiConfig || !aiCoachConfigId || !startTimeRef.current) {
      setSaveError(i18n.language === 'zh' ? '保存失败：缺少必要参数' : 'Save failed: missing required parameters')
      console.warn('[Save] Missing data:', { hasAiConfig: !!aiConfig, hasStartTime: !!startTimeRef.current })
      return
    }
    savingRef.current = true
    setSaving(true)
    setSaveError(null)
    try {
      const payload = {
        configId: aiCoachConfigId,
        userPlanId,
        weekNumber: weekNumber || 1,
        startTime: startTimeRef.current.toISOString(),
        endTime: new Date().toISOString(),
        durationSeconds: elapsed,
        totalReps,
        totalSets: totalReps > 0 ? Math.max(1, totalSets) : 0,
        avgScore: avgScore != null ? avgScore : (repScoresRef.current.length > 0 ? Math.round(repScoresRef.current.reduce((a, b) => a + b, 0) / repScoresRef.current.length) : null),
        maxRomAngle: maxRom > 0 ? maxRom : null,
        targetRomAngle: aiConfig.standardAngle?.[0]?.targetAngle || null,
        romAchievement: maxRom > 0 && aiConfig.standardAngle?.[0]?.targetAngle
          ? maxRom / aiConfig.standardAngle[0].targetAngle
          : null,
        voiceCorrectionCount: voiceCorrectionsRef.current,
        voiceEnabled,
        compensationEvents: 0,
      }
      await saveAiCoachSession(payload)
      if (!mountedRef.current) return
      setSaved(true)
      // 保存成功后关闭（保存前 handleEndSession 已经停了流）
      closeTimerRef.current = setTimeout(() => {
        if (mountedRef.current) onClose()
      }, 800)
    } catch (e) {
      if (!mountedRef.current) return
      console.error('[Save] Error:', e)
      setSaveError(displayError(e instanceof Error ? e.message : 'Unable to save session. Please try again.'))
    } finally {
      savingRef.current = false
      if (mountedRef.current) setSaving(false)
    }
  }, [aiConfig, aiCoachConfigId, userPlanId, elapsed, totalReps, totalSets, avgScore, maxRom, voiceEnabled, saved, onClose, i18n.language, weekNumber])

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
    stopGlobalStream()
    if (poseRef.current) {
      poseRef.current.close?.()
      poseRef.current = null
    }
    setShowResult(true)
  }, [])

  const handleRetry = useCallback(() => {
    setError(null)
    setCameraReady(false)
    setStartupAttempt(attempt => attempt + 1)
  }, [])

  const handleClose = () => {
    stopGlobalStream()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {!showResult && (
        <button onClick={handleClose} className="absolute right-4 top-4 z-50 rounded-md bg-black/70 px-4 py-2 text-white">
          {isZh ? '关闭' : 'Close'}
        </button>
      )}
      {error && !showResult && (
        <div role="alert" className="absolute left-4 right-4 top-20 z-50 rounded-xl bg-white p-4 text-gray-900">
          <p>{error}</p>
          <Button onClick={handleRetry} className="mt-3">{isZh ? '重试' : 'Retry'}</Button>
        </div>
      )}
      {/* 视频 + Canvas */}
      <div className="relative w-full h-[100dvh]">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />
        {isAiMode && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />}

        {/* 非 AI 模式：底部关闭按钮 */}
        {!isAiMode && (
          <div className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur px-4 py-3 flex justify-center">
            <button
              onClick={onClose}
              className="px-8 py-2 bg-white/20 text-white rounded-md text-sm hover:bg-white/30 transition-colors"
            >
              {t('planDetail.closeMonitor')}
            </button>
          </div>
        )}

        {/* 底部控制面板 */}
        {isAiMode && aiConfig && (
          <div className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-3 gap-2 text-center text-white">
              <div>
                <div className="text-xs opacity-70">{isZh ? '时间' : 'Time'}</div>
                <div className="text-xl font-bold">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</div>
              </div>
              <div>
                <div className="text-xs opacity-70">{isZh ? '次数' : 'Reps'}</div>
                <div className="text-xl font-bold">{totalReps}</div>
              </div>
              <div>
                <div className="text-xs opacity-70">{isZh ? '平均得分' : 'Avg Score'}</div>
                <div className="text-xl font-bold" style={{ color: (avgScore ?? currentScore) >= 80 ? '#4ade80' : (avgScore ?? currentScore) >= 50 ? '#fbbf24' : '#f87171' }}>
                  {avgScore != null ? avgScore : '--'}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/10">
              <button
                onClick={handleEndSession}
                className="flex items-center gap-1.5 text-white text-sm hover:text-red-400 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                {isZh ? '结束' : 'End'}
              </button>
              <button
                onClick={() => {
                  isRepActiveRef.current = false
                  currentHoldRef.current = 0
                  maxHoldRef.current = 0
                  repLastTimestampRef.current = 0
                  repStartTimeRef.current = 0
                  setIsPaused((p) => {
                    isPausedRef.current = !p
                    return !p
                  })
                }}
                className="text-white text-sm hover:text-blue-400 transition-colors"
              >
                {isPaused
                  ? (isZh ? '▶ 继续' : '▶ Resume')
                  : (isZh ? '⏸ 暂停' : '⏸ Pause')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 训练结果弹窗 */}
      {showResult && isAiMode && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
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
                  <div className="font-semibold text-lg">{avgScore ?? currentScore}</div>
                </div>
                <div className="bg-amber-50 rounded-lg p-3 text-center">
                  <div className="text-xs text-amber-600">{t('planDetail.resultMaxRom')}</div>
                  <div className="font-semibold text-lg">{maxRom > 0 ? `${maxRom}°` : '--'}</div>
                </div>
                <div className="bg-pink-50 rounded-lg p-3 text-center">
                  <div className="text-xs text-pink-600">{isZh ? '组数' : 'Sets'}</div>
                  <div className="font-semibold text-lg">{totalReps > 0 ? Math.max(1, totalSets) : 0}</div>
                </div>
              </div>
              {saveError && <p role="alert" className="text-sm text-red-600 text-center mb-2">{saveError}</p>}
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
                disabled={saving}
                onClick={() => onClose()}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md text-sm hover:bg-gray-300"
              >
                {t('planDetail.resultClose')}
              </button>
              <button
                disabled={saving || saved}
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
