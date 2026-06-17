import React, { useState, useEffect, useMemo } from 'react'
import { Button } from '@/components/ui/Button'
import { getAiCoachConfig, type AiCoachConfigResponse } from '@/lib/ai-coach.api'
import { API_BASE_URL } from '@/lib/api-config'
import LottieBox from '@/components/LottieBox'
import { mediaSrc } from '@/lib/user-exercises.api'

interface ExerciseGuideModalProps {
  guideExercise: {
    exerciseName: string
    reps: string
    description: string
    lottieUrl?: string | null
    videoUrl?: string | null
    mediaUrl?: string | null
    aiCoachConfigId?: string | null
  }
  weekNumber?: number
  onClose: () => void
  t: (key: string) => string
  i18n: { language: string }
}

export const ExerciseGuideModal = React.memo(({
  guideExercise,
  weekNumber,
  onClose,
  t,
  i18n,
}: ExerciseGuideModalProps) => {
  const [aiConfig, setAiConfig] = useState<AiCoachConfigResponse | null>(null)
  const [loadingAi, setLoadingAi] = useState(false)

  const isZh = i18n.language === 'zh'

  // 懒加载 AI 配置
  useEffect(() => {
    if (!guideExercise.aiCoachConfigId) return
    let cancelled = false
    setLoadingAi(true)
    getAiCoachConfig({ configId: guideExercise.aiCoachConfigId!, weekNumber: weekNumber || 1 })
      .then((data: any) => {
        if (!cancelled) setAiConfig(data.config)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingAi(false)
      })
    return () => { cancelled = true }
  }, [guideExercise.aiCoachConfigId, weekNumber])

  const angleConfig = useMemo(() => aiConfig?.angleConfig?.[0], [aiConfig])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header - 动作名称 + 实时监测按钮 */}
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-medium">{guideExercise.exerciseName}</h3>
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

          {/* 媒体展示：优先 lottie 动画，其次视频，最后 gif 兜底 */}
          {(guideExercise.lottieUrl || guideExercise.videoUrl || guideExercise.mediaUrl) && (
            <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
              {guideExercise.lottieUrl ? (
                <LottieBox src={mediaSrc(guideExercise.lottieUrl)} autoplay loop className="h-full w-full" />
              ) : guideExercise.videoUrl ? (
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
                {isZh ? '动作说明：' : 'Instructions:'}
              </p>
              <p className="text-gray-700 whitespace-pre-line">{guideExercise.description}</p>
            </div>
          )}

          {/* AI 训练标准（仅当有 AI 配置时显示） */}
          {guideExercise.aiCoachConfigId && (
            <div className="border-t pt-4">
              <h4 className="text-sm font-semibold mb-3">
                {isZh ? 'AI 训练标准' : 'AI Training Standard'}
                {weekNumber ? <span className="ml-2 text-xs font-normal text-gray-500">{isZh ? `第${weekNumber}周` : `Week ${weekNumber}`}</span> : null}
              </h4>
              {loadingAi && <p className="text-sm text-gray-400 text-center py-4">{isZh ? '加载中...' : 'Loading...'}</p>}
              {aiConfig && (
                <div className="space-y-3">
                  {/* 目标角度 */}
                  {aiConfig.standardAngle && aiConfig.standardAngle.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">{isZh ? '目标角度' : 'Target Angle'}</div>
                      {aiConfig.standardAngle.map((std: any, i: number) => (
                        <div key={i} className="flex items-center justify-between py-1.5 border-b border-gray-100">
                          <span className="text-sm text-gray-700">{isZh ? '关节角度' : 'Joint Angle'}</span>
                          <span className="font-semibold text-amber-700">{std.targetAngle}° ±{std.tolerance}°</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 角度示意图 */}
                  {angleConfig && (
                    <AngleGuideDiagram landmarks={angleConfig.landmarks} bodyPart={aiConfig.bodyPart} />
                  )}

                  {/* 训练节奏 */}
                  {aiConfig.tempoConfig && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-2">{isZh ? '训练节奏' : 'Tempo'}</div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        {aiConfig.tempoConfig.phaseUp && (
                          <div className="bg-blue-50 rounded-lg p-2">
                            <div className="text-xs text-blue-600">{isZh ? '上抬' : 'Up'}</div>
                            <div className="font-bold text-blue-900">{aiConfig.tempoConfig.phaseUp}s</div>
                          </div>
                        )}
                        {aiConfig.tempoConfig.phaseHold && (
                          <div className="bg-green-50 rounded-lg p-2">
                            <div className="text-xs text-green-600">{isZh ? '保持' : 'Hold'}</div>
                            <div className="font-bold text-green-900">{aiConfig.tempoConfig.phaseHold}s</div>
                          </div>
                        )}
                        {aiConfig.tempoConfig.phaseDown && (
                          <div className="bg-orange-50 rounded-lg p-2">
                            <div className="text-xs text-orange-600">{isZh ? '下放' : 'Down'}</div>
                            <div className="font-bold text-orange-900">{aiConfig.tempoConfig.phaseDown}s</div>
                          </div>
                        )}
                      </div>
                      {aiConfig.tempoConfig.noteZh && (
                        <div className="text-xs text-gray-500 mt-1">💡 {isZh ? aiConfig.tempoConfig.noteZh : aiConfig.tempoConfig.noteEn}</div>
                      )}
                    </div>
                  )}

                  {/* 代偿检测 */}
                  {aiConfig.compensationConfig && aiConfig.compensationConfig.length > 0 && (
                    <div>
                      <div className="text-xs font-medium text-gray-500 mb-1">{isZh ? '代偿检测' : 'Compensation Detection'}</div>
                      {aiConfig.compensationConfig.map((c: any, i: number) => (
                        <div key={i} className="text-xs text-gray-600 py-0.5">
                          ⚠️ {isZh ? c.tipZh : c.tipEn}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
})

/** SVG 骨骼关节示意图（从 AICoachPage 提取） */
function AngleGuideDiagram({ landmarks, bodyPart }: { landmarks: string[]; bodyPart: string }) {
  const isZh = typeof window !== 'undefined' ? (document.documentElement.lang === 'zh') : true

  const jointNames: Record<string, string> = {
    nose: isZh ? '鼻子' : 'Nose',
    leftShoulder: isZh ? '左肩' : 'L Shoulder',
    rightShoulder: isZh ? '右肩' : 'R Shoulder',
    leftElbow: isZh ? '左肘' : 'L Elbow',
    rightElbow: isZh ? '右肘' : 'R Elbow',
    leftWrist: isZh ? '左腕' : 'L Wrist',
    rightWrist: isZh ? '右腕' : 'R Wrist',
    leftHip: isZh ? '左髋' : 'L Hip',
    rightHip: isZh ? '右髋' : 'R Hip',
    leftKnee: isZh ? '左膝' : 'L Knee',
    rightKnee: isZh ? '右膝' : 'R Knee',
    leftAnkle: isZh ? '左踝' : 'L Ankle',
    rightAnkle: isZh ? '右踝' : 'R Ankle',
  }

  const bodyPartLabel = bodyPart === 'SHOULDER'
    ? (isZh ? '肩关节' : 'Shoulder')
    : bodyPart === 'KNEE'
      ? (isZh ? '膝关节' : 'Knee')
      : bodyPart

  return (
    <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
      <div className="text-xs font-medium text-gray-500 mb-2">
        {isZh ? '角度测量示意' : 'Angle Measurement'} — {bodyPartLabel}
      </div>
      <svg viewBox="0 0 200 280" className="w-full max-w-[200px] mx-auto">
        <circle cx="100" cy="35" r="18" fill="none" stroke="#94a3b8" strokeWidth="2" />
        <line x1="100" y1="53" x2="100" y2="150" stroke="#94a3b8" strokeWidth="2" />
        <line x1="100" y1="150" x2="60" y2="240" stroke="#94a3b8" strokeWidth="2" />
        <line x1="100" y1="150" x2="140" y2="240" stroke="#94a3b8" strokeWidth="2" />
        <line x1="100" y1="70" x2="30" y2="110" stroke="#94a3b8" strokeWidth="2" />
        <line x1="100" y1="70" x2="170" y2="110" stroke="#94a3b8" strokeWidth="2" />
        <line x1="30" y1="110" x2="20" y2="160" stroke="#94a3b8" strokeWidth="2" />
        <line x1="170" y1="110" x2="180" y2="160" stroke="#94a3b8" strokeWidth="2" />
        {landmarks.map((pt: string, i: number) => {
          const positions: Record<string, [number, number]> = {
            nose: [100, 35],
            leftShoulder: [30, 70],
            rightShoulder: [170, 70],
            leftElbow: [20, 110],
            rightElbow: [180, 110],
            leftWrist: [10, 160],
            rightWrist: [190, 160],
            leftHip: [70, 150],
            rightHip: [130, 150],
            leftKnee: [50, 240],
            rightKnee: [150, 240],
            leftAnkle: [40, 275],
            rightAnkle: [160, 275],
          }
          const pos = positions[pt]
          if (!pos) return null
          return (
            <g key={i}>
              <circle cx={pos[0]} cy={pos[1]} r="6" fill="#f59e0b" stroke="#d97706" strokeWidth="1.5" />
              <text x={pos[0]} y={pos[1] - 10} textAnchor="middle" fontSize="8" fill="#92400e">
                {jointNames[pt] || pt}
              </text>
            </g>
          )
        })}
        {landmarks.length >= 3 && (() => {
          const positions: Record<string, [number, number]> = {
            nose: [100, 35],
            leftShoulder: [30, 70],
            rightShoulder: [170, 70],
            leftElbow: [20, 110],
            rightElbow: [180, 110],
            leftWrist: [10, 160],
            rightWrist: [190, 160],
            leftHip: [70, 150],
            rightHip: [130, 150],
            leftKnee: [50, 240],
            rightKnee: [150, 240],
            leftAnkle: [40, 275],
            rightAnkle: [160, 275],
          }
          const p1 = positions[landmarks[0]]
          const p2 = positions[landmarks[1]]
          const p3 = positions[landmarks[2]]
          if (!p1 || !p2 || !p3) return null
          return (
            <g>
              <line x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke="#ef4444" strokeWidth="2" strokeDasharray="4,3" />
              <line x1={p2[0]} y1={p2[1]} x2={p3[0]} y2={p3[1]} stroke="#ef4444" strokeWidth="2" strokeDasharray="4,3" />
              <path d={`M ${p2[0] - 15} ${p2[1] - 10} Q ${p2[0]} ${p2[1] - 25} ${p2[0] + 15} ${p2[1] - 10}`} fill="none" stroke="#ef4444" strokeWidth="1.5" />
            </g>
          )
        })()}
      </svg>
    </div>
  )
}

ExerciseGuideModal.displayName = 'ExerciseGuideModal'

export default ExerciseGuideModal
