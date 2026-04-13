import React, { useState, useCallback, useRef, useEffect, memo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getAiCoachExercises, getAiCoachConfig, saveAiCoachSession } from '@/lib/ai-coach.api'
import type { AiCoachExerciseInfo, AiCoachConfigResponse } from '@/lib/ai-coach.api'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { calculateAngle, calculateScore, speak, drawSkeleton, drawAngleHighlight, MEDIAPIPE_LANDMARKS } from '@/lib/ai-coach.utils'

// ==================== 工具函数 ====================
// 已移至 @/lib/ai-coach.utils.ts 共享

// ==================== 子组件 ====================

/** 动作选择器 - 卡片式 */
interface ExerciseSelectorProps {
  exercises: Record<string, AiCoachExerciseInfo[]>
  selectedConfigId: string | null
  weekNumber: number
  voiceEnabled: boolean
  onConfigSelect: (configId: string) => void
  onWeekChange: (w: number) => void
  onVoiceToggle: () => void
  onStart: () => void
}

const ExerciseSelector: React.FC<ExerciseSelectorProps> = ({
  exercises, selectedConfigId, weekNumber, voiceEnabled,
  onConfigSelect, onWeekChange, onVoiceToggle, onStart,
}) => {
  const { t, i18n } = useTranslation()
  const bodyPartLabels: Record<string, string> = {
    SHOULDER: i18n.language === 'zh' ? '肩关节' : 'Shoulder',
    KNEE: i18n.language === 'zh' ? '膝关节' : 'Knee',
    HIP: i18n.language === 'zh' ? '髋关节' : 'Hip',
    ANKLE: i18n.language === 'zh' ? '踝关节' : 'Ankle',
  }
  const availableParts = Object.keys(exercises).filter((k) => exercises[k].length > 0)
  const [selectedPart, setSelectedPart] = useState(availableParts.includes('KNEE') ? 'KNEE' : availableParts[0] || '')

  const handlePartChange = (part: string) => {
    setSelectedPart(part)
    if (exercises[part]?.[0]) {
      onConfigSelect(exercises[part][0].id)
    }
  }

  const filteredExercises = exercises[selectedPart] || []

  return (
    <Card className="bg-white border-gray-200">
      <CardHeader>
        <CardTitle>{i18n.language === 'zh' ? '选择训练动作' : 'Select Exercise'}</CardTitle>
        <CardDescription>
          {i18n.language === 'zh' ? '选择身体部位和具体动作，设置康复周数后开始训练' : 'Choose body part, exercise, and week number to start'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* 身体部位 */}
        <div>
          <label className="block text-sm font-medium mb-2">
            {i18n.language === 'zh' ? '身体部位' : 'Body Part'}
          </label>
          <div className="flex flex-wrap gap-2">
            {availableParts.map((part) => (
              <button
                key={part}
                onClick={() => handlePartChange(part)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  selectedPart === part
                    ? 'bg-amber-500 text-white shadow'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {bodyPartLabels[part] || part}
              </button>
            ))}
          </div>
        </div>

        {/* 动作列表 */}
        <div>
          <label className="block text-sm font-medium mb-2">
            {i18n.language === 'zh' ? '选择动作' : 'Choose Exercise'}
          </label>
          <div className="space-y-1.5 max-h-56 overflow-y-auto">
            {filteredExercises.map((ex) => (
              <button
                key={ex.id}
                onClick={() => onConfigSelect(ex.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                  selectedConfigId === ex.id
                    ? 'bg-amber-100 border-2 border-amber-400 text-amber-900 font-medium'
                    : 'bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-800'
                }`}
              >
                {i18n.language === 'zh' ? ex.exerciseNameZh : ex.exerciseNameEn}
              </button>
            ))}
          </div>
        </div>

        {/* 周数 + 语音 */}
        <div className="flex items-center gap-6">
          <div>
            <label className="block text-sm font-medium mb-1">
              {i18n.language === 'zh' ? '康复周数' : 'Week'}
            </label>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onWeekChange(Math.max(1, weekNumber - 1))}
                className="w-7 h-7 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm"
              >−</button>
              <span className="w-10 text-center font-semibold">{weekNumber}</span>
              <button
                onClick={() => onWeekChange(Math.min(24, weekNumber + 1))}
                className="w-7 h-7 rounded-full bg-gray-200 hover:bg-gray-300 flex items-center justify-center text-sm"
              >+</button>
            </div>
          </div>
          <div className="flex items-center justify-between flex-1">
            <span className="text-sm font-medium">
              {i18n.language === 'zh' ? '语音指导' : 'Voice'}
            </span>
            <button
              onClick={onVoiceToggle}
              className={`w-12 h-6 rounded-full transition-colors ${
                voiceEnabled ? 'bg-green-500' : 'bg-gray-300'
              }`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                voiceEnabled ? 'translate-x-6' : 'translate-x-0.5'
              }`} />
            </button>
          </div>
        </div>

        <Button
          onClick={onStart}
          disabled={!selectedConfigId}
          className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 disabled:opacity-50 shadow-md"
        >
          {i18n.language === 'zh' ? '开始训练' : 'Start Training'}
        </Button>
      </CardContent>
    </Card>
  )
}

/** 角度测量示意图 */
function AngleGuideDiagram({
  landmarks,
  bodyPart,
}: {
  landmarks: string[]
  bodyPart: string
}) {
  const isZh = typeof window !== 'undefined'

  // MediaPipe landmark positions for drawing a reference skeleton
  const landmarkNames: Record<string, number> = {
    nose: 0, leftShoulder: 11, rightShoulder: 12,
    leftElbow: 13, rightElbow: 14, leftWrist: 15, rightWrist: 16,
    leftHip: 23, rightHip: 24, leftKnee: 25, rightKnee: 26,
    leftAnkle: 27, rightAnkle: 28,
  }

  // Simplified reference positions (x, y in 0-1 range) for a standing person facing camera
  // These are approximate normalized coordinates from MediaPipe
  const refPositions: Record<number, { x: number; y: number }> = {
    0: { x: 0.5, y: 0.08 },    // nose
    11: { x: 0.38, y: 0.18 },  // leftShoulder
    12: { x: 0.62, y: 0.18 },  // rightShoulder
    13: { x: 0.32, y: 0.34 },  // leftElbow
    14: { x: 0.68, y: 0.34 },  // rightElbow
    15: { x: 0.28, y: 0.46 },  // leftWrist
    16: { x: 0.72, y: 0.46 },  // rightWrist
    23: { x: 0.40, y: 0.55 },  // leftHip
    24: { x: 0.60, y: 0.55 },  // rightHip
    25: { x: 0.38, y: 0.72 },  // leftKnee
    26: { x: 0.62, y: 0.72 },  // rightKnee
    27: { x: 0.36, y: 0.92 },  // leftAnkle
    28: { x: 0.64, y: 0.92 },  // rightAnkle
  }

  const isKnee = bodyPart === 'KNEE'

  return (
    <div className="rounded-xl bg-blue-50 border border-blue-200 p-4">
      <div className="text-xs text-blue-600 mb-2 font-medium">
        {isZh ? '角度测量示意图 — 摄像头需要对准这些关节点' : 'Angle Guide — Camera must capture these joints'}
      </div>
      <svg viewBox="0 0 200 280" className="w-40 h-56 mx-auto">
        {/* 背景 */}
        <rect width="200" height="280" fill="white" rx="8" />

        {/* 简化的人体骨架 */}
        {/* 头部 */}
        <circle cx="100" cy="25" r="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.5" />
        <text x="100" y="28" textAnchor="middle" fontSize="8" fill="#64748b">
          {isZh ? '头' : 'Head'}
        </text>

        {/* 躯干 */}
        <line x1="100" y1="37" x2="100" y2="140" stroke="#94a3b8" strokeWidth="2" />

        {/* 左臂 */}
        <line x1="76" y1="48" x2="64" y2="82" stroke="#94a3b8" strokeWidth="2" />
        <line x1="64" y1="82" x2="56" y2="108" stroke="#94a3b8" strokeWidth="2" />

        {/* 右臂 */}
        <line x1="124" y1="48" x2="136" y2="82" stroke="#94a3b8" strokeWidth="2" />
        <line x1="136" y1="82" x2="144" y2="108" stroke="#94a3b8" strokeWidth="2" />

        {/* 左腿 */}
        <line x1="80" y1="140" x2="76" y2="190" stroke="#94a3b8" strokeWidth="2" />
        <line x1="76" y1="190" x2="72" y2="240" stroke="#94a3b8" strokeWidth="2" />

        {/* 右腿 */}
        <line x1="120" y1="140" x2="124" y2="190" stroke="#94a3b8" strokeWidth="2" />
        <line x1="124" y1="190" x2="128" y2="240" stroke="#94a3b8" strokeWidth="2" />

        {/* 关节点 */}
        {Object.entries(refPositions).map(([id, pos]) => {
          const x = pos.x * 200
          const y = pos.y * 280
          const isMeasured = landmarks.some((lm) => landmarkNames[lm] === Number(id))
          return (
            <g key={id}>
              <circle
                cx={x}
                cy={y}
                r={isMeasured ? 6 : 3}
                fill={isMeasured ? '#f59e0b' : '#cbd5e1'}
                stroke={isMeasured ? '#d97706' : '#94a3b8'}
                strokeWidth={isMeasured ? 2 : 1}
                opacity={isMeasured ? 1 : 0.5}
              />
              {isMeasured && (
                <text x={x} y={y + 14} textAnchor="middle" fontSize="7" fill="#92400e" fontWeight="bold">
                  {landmarks.find((lm) => landmarkNames[lm] === Number(id))}
                </text>
              )}
            </g>
          )
        })}

        {/* 角度弧线 */}
        {(() => {
          const lmIndices = landmarks.map((lm) => landmarkNames[lm]).filter(Boolean)
          if (lmIndices.length === 3) {
            const aPos = refPositions[lmIndices[0]]!
            const bPos = refPositions[lmIndices[1]]! // vertex
            const cPos = refPositions[lmIndices[2]]!

            const ax = aPos.x * 200
            const ay = aPos.y * 280
            const bx = bPos.x * 200
            const by = bPos.y * 280
            const cx = cPos.x * 200
            const cy = cPos.y * 280

            // Draw angle arc
            const radius = 20
            const startAngle = Math.atan2(ay - by, ax - bx)
            const endAngle = Math.atan2(cy - by, cx - bx)

            return (
              <>
                <path
                  d={`M ${bx} ${by} L ${ax} ${ay}`}
                  stroke="#ef4444"
                  strokeWidth="2"
                  strokeDasharray="4,3"
                />
                <path
                  d={`M ${bx} ${by} L ${cx} ${cy}`}
                  stroke="#ef4444"
                  strokeWidth="2"
                  strokeDasharray="4,3"
                />
                <path
                  d={`M ${bx + radius * Math.cos(startAngle)} ${by + radius * Math.sin(startAngle)} A ${radius} ${radius} 0 0 1 ${bx + radius * Math.cos(endAngle)} ${by + radius * Math.sin(endAngle)}`}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="2.5"
                />
                {/* 顶点标记 */}
                <circle cx={bx} cy={by} r="8" fill="#fbbf24" stroke="#f59e0b" strokeWidth="2" />
                <text x={bx} y={by + 3} textAnchor="middle" fontSize="7" fill="#78350f" fontWeight="bold">
                  {isZh ? '角' : '∠'}
                </text>
              </>
            )
          }
          return null
        })()}
      </svg>
      <div className="text-xs text-blue-700 mt-2 text-center">
        {isZh
          ? `测量 ${landmarks.join(' → ')} 的夹角`
          : `Measuring angle: ${landmarks.join(' → ')}`}
      </div>
    </div>
  )
}

/** 训练预览/确认弹窗 */
interface TrainingPreviewProps {
  config: AiCoachConfigResponse
  weekNumber: number
  voiceEnabled: boolean
  onVoiceToggle: () => void
  onConfirm: () => void
  onCancel: () => void
}

const TrainingPreview: React.FC<TrainingPreviewProps> = ({
  config, weekNumber, voiceEnabled, onVoiceToggle, onConfirm, onCancel,
}) => {
  const { i18n } = useTranslation()
  const isZh = i18n.language === 'zh'

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-5 border-b">
          <h2 className="text-xl font-semibold">{isZh ? '训练预览' : 'Training Preview'}</h2>
        </div>

        <div className="p-5 space-y-4">
          {/* 动作名称 */}
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
            <div className="text-xs text-amber-600 mb-1">{isZh ? '训练动作' : 'Exercise'}</div>
            <div className="text-lg font-bold text-amber-900">
              {isZh ? config.exerciseNameZh : config.exerciseNameEn}
            </div>
            <div className="text-xs text-amber-700 mt-1">
              {isZh ? '身体部位' : 'Body Part'}: {config.bodyPart}
              {weekNumber ? ` · ${isZh ? '第' : 'Week'} ${weekNumber} ${isZh ? '周' : ''}` : ''}
            </div>
          </div>

          {/* 目标角度 */}
          {config.standardAngle && config.standardAngle.length > 0 && (
            <div>
              <div className="text-sm font-medium mb-2">{isZh ? '目标角度' : 'Target Angle'}</div>
              {config.standardAngle.map((std: any, i: number) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100">
                  <span className="text-sm text-gray-700">
                    {isZh ? '关节角度' : 'Joint Angle'}
                  </span>
                  <span className="font-semibold">
                    {std.targetAngle}° ±{std.tolerance}°
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* 角度测量示意图 */}
          {config.angleConfig?.length > 0 && (
            <AngleGuideDiagram
              landmarks={config.angleConfig[0].landmarks}
              bodyPart={config.bodyPart}
            />
          )}

          {/* 摄像头位置提示 */}
          <div className="rounded-lg bg-gray-50 border border-gray-200 p-3">
            <div className="text-sm font-medium mb-1">
              {isZh ? '📷 摄像头位置' : '📷 Camera Position'}
            </div>
            <div className="text-xs text-gray-600 space-y-1">
              {config.bodyPart === 'KNEE' ? (
                <>
                  <div>• {isZh ? '摄像头需要对准下半身，确保髋、膝、踝三个关节点都在画面中' : 'Camera must capture lower body — hip, knee, and ankle landmarks all visible'}</div>
                  <div>• {isZh ? '建议距离 1-2 米，全身或半身侧面入镜' : 'Stand 1-2 meters away, side view preferred'}</div>
                  <div>• {isZh ? '训练时保持站立或坐姿，身体不要晃动' : 'Stand or sit still during training, avoid body swaying'}</div>
                </>
              ) : (
                <>
                  <div>• {isZh ? '摄像头需要对准上半身，确保髋、肩、肘三个关节点都在画面中' : 'Camera must capture upper body — hip, shoulder, and elbow landmarks all visible'}</div>
                  <div>• {isZh ? '建议距离 1-2 米，正对或侧对摄像头' : 'Stand 1-2 meters away, facing or side-on to camera'}</div>
                  <div>• {isZh ? '训练时身体保持直立，不要过度移动' : 'Keep body upright during training, avoid excessive movement'}</div>
                </>
              )}
            </div>
          </div>

          {/* 节奏要求 */}
          {config.tempoConfig && (
            <div>
              <div className="text-sm font-medium mb-2">{isZh ? '训练节奏' : 'Tempo'}</div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {config.tempoConfig.phaseUp && (
                  <div className="bg-blue-50 rounded-lg p-2">
                    <div className="text-xs text-blue-600">{isZh ? '上抬' : 'Up'}</div>
                    <div className="font-bold text-blue-900">{config.tempoConfig.phaseUp}s</div>
                  </div>
                )}
                {config.tempoConfig.phaseHold && (
                  <div className="bg-green-50 rounded-lg p-2">
                    <div className="text-xs text-green-600">{isZh ? '保持' : 'Hold'}</div>
                    <div className="font-bold text-green-900">{config.tempoConfig.phaseHold}s</div>
                  </div>
                )}
                {config.tempoConfig.phaseDown && (
                  <div className="bg-orange-50 rounded-lg p-2">
                    <div className="text-xs text-orange-600">{isZh ? '下放' : 'Down'}</div>
                    <div className="font-bold text-orange-900">{config.tempoConfig.phaseDown}s</div>
                  </div>
                )}
              </div>
              {config.tempoConfig.noteZh && (
                <div className="text-xs text-gray-500 mt-2">
                  💡 {isZh ? config.tempoConfig.noteZh : config.tempoConfig.noteEn}
                </div>
              )}
            </div>
          )}

          {/* 代偿检测 */}
          {config.compensationConfig?.length > 0 && (
            <div>
              <div className="text-sm font-medium mb-2">{isZh ? '代偿检测' : 'Compensation Detection'}</div>
              {config.compensationConfig.map((c: any, i: number) => (
                <div key={i} className="text-xs text-gray-600 py-1">
                  ⚠️ {isZh ? c.tipZh : c.tipEn}
                </div>
              ))}
            </div>
          )}

          {/* 语音开关 */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{isZh ? '语音指导' : 'Voice Guidance'}</span>
            <button
              onClick={onVoiceToggle}
              className={`w-12 h-6 rounded-full transition-colors ${
                voiceEnabled ? 'bg-green-500' : 'bg-gray-300'
              }`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                voiceEnabled ? 'translate-x-6' : 'translate-x-0.5'
              }`} />
            </button>
          </div>
        </div>

        <div className="p-5 border-t flex gap-3">
          <Button onClick={onCancel} variant="outline" className="flex-1">
            {isZh ? '返回' : 'Back'}
          </Button>
          <Button onClick={onConfirm} className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white">
            {isZh ? '确认开始' : 'Start'}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** 训练结果页 */
interface SessionResultProps {
  duration: number
  reps: number
  sets: number
  avgScore: number | null
  maxRom: number | null
  targetRom: number | null
  voiceCorrections: number
  compensations: number
  onSave: () => void
  onBack: () => void
}

const SessionResult: React.FC<SessionResultProps> = ({
  duration, reps, sets, avgScore, maxRom, targetRom,
  voiceCorrections, compensations, onSave, onBack,
}) => {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language === 'zh'
  const minutes = Math.floor(duration / 60)
  const seconds = duration % 60

  const stats = [
    { label: isZh ? '训练时长' : 'Duration', value: isZh ? `${minutes}分${seconds}秒` : `${minutes}m ${seconds}s` },
    { label: isZh ? '完成次数' : 'Reps', value: isZh ? `${reps} 次 / ${sets} 组` : `${reps} reps / ${sets} sets` },
    { label: isZh ? '平均评分' : 'Avg Score', value: avgScore != null ? `${avgScore}/100` : '--' },
    { label: isZh ? '最大 ROM' : 'Max ROM', value: maxRom != null ? `${maxRom}°` : '--' },
    { label: isZh ? '目标 ROM' : 'Target ROM', value: targetRom != null ? `${targetRom}°` : '--' },
    { label: isZh ? '语音纠正' : 'Voice Corrections', value: isZh ? `${voiceCorrections} 次` : `${voiceCorrections}` },
    { label: isZh ? '代偿检测' : 'Compensations', value: isZh ? `${compensations} 次` : `${compensations}` },
  ]

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <Card className="max-w-md w-full max-h-[85vh] overflow-y-auto bg-white border-gray-200">
        <CardHeader>
          <CardTitle>
            {isZh ? '训练完成' : 'Session Complete'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {stats.map((s) => (
            <div key={s.label} className="flex justify-between items-center py-2 border-b border-gray-100">
              <span className="text-sm text-muted-foreground">{s.label}</span>
              <span className="font-semibold">{s.value}</span>
            </div>
          ))}
          <div className="flex gap-3 pt-3">
            <Button onClick={onBack} variant="outline" className="flex-1">
              {i18n.language === 'zh' ? '返回' : 'Back'}
            </Button>
            <Button onClick={onSave} className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white">
              {i18n.language === 'zh' ? '保存记录' : 'Save'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/** Header 组件 */
const Header = memo(() => {
  const { t } = useTranslation()
  return (
    <header className="glass border-b sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" className="text-green-500 opacity-30" />
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" className="text-blue-500" />
            </svg>
            <div>
              <h1 className="text-2xl font-bold text-primary">{t('app.name')}</h1>
              <p className="text-sm text-muted-foreground">AI {t('nav.aiCoach', 'Coach')}</p>
            </div>
          </div>
          <nav className="flex items-center gap-4">
            <Link to="/dashboard">
              <Button variant="outline">{t('common.backToHome', '返回首页')}</Button>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  )
})

export default function AICoachPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const isZh = i18n.language === 'zh'

  // 状态
  const [exercises, setExercises] = useState<Record<string, AiCoachExerciseInfo[]>>({})
  const [selectedConfigId, setSelectedConfigId] = useState<string | null>(null)
  const [weekNumber, setWeekNumber] = useState(1)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [config, setConfig] = useState<AiCoachConfigResponse | null>(null)

  // 训练状态
  const [showPreview, setShowPreview] = useState(false)
  const [isTraining, setIsTraining] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const isTrainingRef = useRef(false)
  const isPausedRef = useRef(false)
  const [startTime, setStartTime] = useState<Date | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [currentAngle, setCurrentAngle] = useState(0)
  const [currentScore, setCurrentScore] = useState(100)
  const [totalReps, setTotalReps] = useState(0)
  const [totalSets, setTotalSets] = useState(0)
  const [maxRom, setMaxRom] = useState(0)
  const [voiceCorrections, setVoiceCorrections] = useState(0)
  const [compensations, setCompensations] = useState(0)
  const [lastVoicePrompt, setLastVoicePrompt] = useState('')
  const configRef = useRef<AiCoachConfigResponse | null>(null)

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const poseRef = useRef<any>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animFrameRef = useRef<number | undefined>(undefined)
  const timerRef = useRef<number | undefined>(undefined)
  const repStateRef = useRef<{ phase: string }>({ phase: 'idle' })
  const lastVoiceTimeRef = useRef(0)
  const cameraStreamRef = useRef<MediaStream | null>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [videoMounted, setVideoMounted] = useState(false)
  const graphReadyRef = useRef(false) // tracks whether MediaPipe graph is loaded

  // 加载动作列表
  useEffect(() => {
    getAiCoachExercises().then((data) => setExercises(data.exercises)).catch(console.error)
  }, [])

  // 绑定摄像头流到视频元素（当视频元素挂载且流可用时）
  useEffect(() => {
    if (!isTraining || !videoMounted) return
    const video = videoRef.current
    const stream = cameraStreamRef.current
    if (!video || !stream) {
      // console.log('[CameraBind] waiting:', { video: !!video, stream: !!stream })
      return
    }

    // console.log('[CameraBind] Binding stream to video')
    video.srcObject = stream
    video.onloadedmetadata = async () => {
      await video.play()
      // console.log('[CameraBind] Video playing, readyState:', video.readyState)
      setCameraReady(true)
    }
    video.onerror = (e) => {
      console.error('[CameraBind] Video error:', e)
    }
  }, [isTraining, videoMounted])

  // 同步 config ref
  useEffect(() => {
    configRef.current = config
  }, [config])

  // 选择动作后加载配置
  const handleConfigSelect = useCallback(async (configId: string) => {
    setSelectedConfigId(configId)
    try {
      const { config: c } = await getAiCoachConfig({ configId, weekNumber })
      setConfig(c)
    } catch (e) {
      console.error('Failed to load config:', e)
    }
  }, [weekNumber])

  // 开始训练 → 先显示预览
  const handleStart = useCallback(async () => {
    if (!selectedConfigId) return

    // 加载最新配置
    try {
      const { config: c } = await getAiCoachConfig({ configId: selectedConfigId, weekNumber })
      // console.log('[Config Loaded] Exercise:', c.exerciseNameZh, '| BodyPart:', c.bodyPart)
      // console.log('[Config Loaded] angleConfig:', c.angleConfig)
      // console.log('[Config Loaded] standardAngle:', c.standardAngle)
      setConfig(c)
      setShowPreview(true)
    } catch (e) {
      console.error('Failed to load config:', e)
    }
  }, [selectedConfigId, weekNumber])

  // 确认开始 → 启动摄像头（只获取流，设置 srcObject 交给 useEffect）
  const handleConfirmStart = useCallback(async () => {
    setShowPreview(false)

    const currentConfig = configRef.current
    if (!currentConfig) {
      console.error('Config not loaded')
      return
    }

    // console.log('Starting camera...')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      })
      // console.log('Camera stream obtained:', stream)
      streamRef.current = stream
      cameraStreamRef.current = stream
    } catch (err) {
      console.error('Camera start failed:', err)
      alert(i18n.language === 'zh' ? '摄像头启动失败' : 'Camera failed to start')
      return
    }

    setIsTraining(true)
    isTrainingRef.current = true
    setIsPaused(false)
    isPausedRef.current = false
    setStartTime(new Date())
    setElapsed(0)
    setTotalReps(0)
    setTotalSets(0)
    setMaxRom(0)
    setVoiceCorrections(0)
    setCompensations(0)
    setCameraReady(false)
    setVideoMounted(false)
    repStateRef.current = { phase: 'idle' }

    // 计时器
    timerRef.current = window.setInterval(() => {
      setStartTime((prev) => {
        if (prev) {
          setElapsed(Math.floor((Date.now() - prev.getTime()) / 1000))
        }
        return prev
      })
    }, 1000)
  }, [i18n.language])

  // 暂停/继续
  const handlePause = useCallback(() => {
    setIsPaused((p) => {
      isPausedRef.current = !p
      return !p
    })
  }, [])

  // 结束训练
  const handleEnd = useCallback(() => {
    setIsTraining(false)
    isTrainingRef.current = false
    setIsPaused(false)
    isPausedRef.current = false
    if (timerRef.current) clearInterval(timerRef.current)
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
    }
  }, [])

  // 保存记录
  const handleSave = useCallback(async () => {
    // console.log('[handleSave] selectedConfigId:', selectedConfigId, 'startTime:', startTime, 'elapsed:', elapsed)
    if (!selectedConfigId || !startTime) {
      console.error('[handleSave] 缺少必要参数', { selectedConfigId, startTime })
      alert('保存失败：缺少必要参数')
      return
    }
    const endTime = new Date()
    try {
      const payload = {
        configId: selectedConfigId,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        durationSeconds: elapsed,
        totalReps,
        totalSets: Math.max(1, totalSets),
        avgScore: currentScore > 0 ? currentScore : null,
        maxRomAngle: maxRom > 0 ? maxRom : null,
        targetRomAngle: config?.standardAngle?.[0]?.targetAngle || null,
        romAchievement: maxRom > 0 && config?.standardAngle?.[0]?.targetAngle
          ? maxRom / config.standardAngle[0].targetAngle
          : null,
        voiceCorrectionCount: voiceCorrections,
        voiceEnabled,
        compensationEvents: compensations,
      }
      // console.log('[handleSave] payload:', payload)
      const result = await saveAiCoachSession(payload)
      // console.log('[handleSave] saved:', result)
      alert(i18n.language === 'zh' ? '训练记录已保存！' : 'Session saved!')
    } catch (e) {
      console.error('[handleSave] Failed to save session:', e)
      alert(i18n.language === 'zh' ? `保存失败：${e instanceof Error ? e.message : '未知错误'}` : `Save failed: ${e instanceof Error ? e.message : 'Unknown error'}`)
    }
    navigate('/dashboard')
  }, [selectedConfigId, startTime, elapsed, totalReps, totalSets, currentScore, maxRom, config, voiceCorrections, voiceEnabled, compensations, navigate, i18n.language])

  // 清理
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop())
      if (poseRef.current) {
        try { poseRef.current.close?.() } catch { /* ignore */ }
        poseRef.current = null
      }
    }
  }, [])

  // MediaPipe 推理循环
  useEffect(() => {
    // console.log('[TrainingEffect] isTraining:', isTraining, 'cameraReady:', cameraReady, 'config:', !!config, 'video:', !!videoRef.current)
    if (!isTraining || !cameraReady) {
      // console.log('[TrainingEffect] Skipping - missing requirements')
      return
    }

    const runDetection = async () => {
      // console.log('[runDetection] Starting...')
      if (!videoRef.current || !canvasRef.current || !config) {
        // console.log('[runDetection] Missing:', { video: !!videoRef.current, canvas: !!canvasRef.current, config: !!config })
        return
      }

      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      canvas.width = video.videoWidth || 640
      canvas.height = video.videoHeight || 480

      // 捕获当前 config、ctx 和语言状态
      const currentConfig = config
      const currentCtx = ctx!
      const currentIsZh = isZh

      // 创建全新的 Pose 实例（每次训练都新建）
      // console.log('[runDetection] Loading MediaPipe Pose module...')
      const PoseModule = await import('@mediapipe/pose')
      const pose = new PoseModule.Pose({
        locateFile: (file: string) => `/mediapipe/pose/${file}`,
      })

      // onResults 必须在 initialize 之前注册
      pose.onResults(() => {
        // console.log('[runDetection] WASM graph loaded!')
      })

      await pose.initialize()

      pose.setOptions({
        modelComplexity: 1,
        smoothLandmarks: true,
        enableSegmentation: false,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      })

      // 发送一帧触发 onResults 回调
      const dummyCanvas = document.createElement('canvas')
      dummyCanvas.width = 640
      dummyCanvas.height = 480
      const dummyCtx = dummyCanvas.getContext('2d')!
      dummyCtx.fillStyle = '#000'
      dummyCtx.fillRect(0, 0, 640, 480)
      await pose.send({ image: dummyCanvas })

      graphReadyRef.current = true
      poseRef.current = pose
      // console.log('[runDetection] Pose ready, registering callback')

      // onResults 回调（函数表达式，必须在注册前定义）
      const onResults = async (results: any) => {
        currentCtx.clearRect(0, 0, canvas.width, canvas.height)

        // 绘制标准视频画面作为背景
        currentCtx.save()
        currentCtx.translate(canvas.width, 0)
        currentCtx.scale(-1, 1) // 镜像
        currentCtx.drawImage(video, 0, 0, canvas.width, canvas.height)
        currentCtx.restore()

        if (results.poseLandmarks) {
          const landmarks = results.poseLandmarks
          drawSkeleton(currentCtx, landmarks, canvas.width, canvas.height, currentIsZh)

          // 计算角度
          if (currentConfig.angleConfig?.length > 0) {
            const angleDef = currentConfig.angleConfig[0]
            const lmA = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[0]]]
            const lmB = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[1]]]
            const lmC = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[2]]]

            if (lmA && lmB && lmC) {
              // 检查关键点可见度
              const visA = lmA.visibility ?? 0
              const visB = lmB.visibility ?? 0
              const visC = lmC.visibility ?? 0
              const minVis = Math.min(visA, visB, visC)

              // 首次检测时打印调试信息（只打印一次）— DEBUG: 已关闭
              // if (lastVoiceTimeRef.current === 0) {
              //   console.log('[Landmark Debug] angleConfig:', angleDef)
              //   console.log('[Landmark Debug] landmarks:', {
              //     A: angleDef.landmarks[0], visA,
              //     B: angleDef.landmarks[1], visB,
              //     C: angleDef.landmarks[2], visC,
              //   })
              //   console.log(`[Landmark Debug] minVisibility: ${minVis}, threshold: 0.5`)
              // }

              const isBodyVisible = minVis >= 0.5

              if (isBodyVisible) {
                // 高亮显示角度测量的三个关键点
                drawAngleHighlight(currentCtx, lmA, lmB, lmC, canvas.width, canvas.height)
              }

              const angle = calculateAngle(
                { x: lmA.x, y: lmA.y },
                { x: lmB.x, y: lmB.y },
                { x: lmC.x, y: lmC.y }
              )
              const rounded = Math.round(angle)
              setCurrentAngle(rounded)

              // 更新最大 ROM
              if (rounded > maxRom) setMaxRom(rounded)

              // 评分和语音（只在关键点可见且有标准数据时）
              if (isBodyVisible && currentConfig.standardAngle?.[0]) {
                const std = currentConfig.standardAngle[0]
                const sc = calculateScore(rounded, std.targetAngle, std.tolerance)
                setCurrentScore(sc)

                // 首次评分时打印完整信息（只打印一次）— DEBUG: 已关闭
                // if (voiceEnabled && lastVoiceTimeRef.current === 0) {
                //   console.log(`[Score Init] angle=${rounded}°, target=${std.targetAngle}°, tol=${std.tolerance}°, score=${sc}`)
                //   console.log(`[Score Init] angleConfig=`, currentConfig.angleConfig)
                // }

                // 语音反馈（每 3 秒最多一次）
                const now = Date.now()
                if (voiceEnabled && now - lastVoiceTimeRef.current > 3000) {
                  // console.log(`[Voice] angle=${rounded}°, target=${std.targetAngle}°, tol=${std.tolerance}°, score=${sc}`)
                  if (sc < 50) {
                    const msg = i18n.language === 'zh'
                      ? `角度太低，目标 ${std.targetAngle}°，现在 ${rounded}°，请再抬高一点`
                      : `Angle too low, target ${std.targetAngle}°, now ${rounded}°, lift more`
                    speak(msg, i18n.language)
                    setLastVoicePrompt(msg)
                    setVoiceCorrections((c) => c + 1)
                    lastVoiceTimeRef.current = now
                  } else if (sc >= 50 && sc < 90) {
                    const msg = i18n.language === 'zh'
                      ? `不错，角度 ${rounded}°，继续加油`
                      : `Good, angle ${rounded}°, keep going`
                    speak(msg, i18n.language)
                    setLastVoicePrompt(msg)
                    lastVoiceTimeRef.current = now
                  } else if (sc >= 90) {
                    const msg = i18n.language === 'zh'
                      ? `很好，达到了目标角度 ${std.targetAngle}°！`
                      : `Great, reached target ${std.targetAngle}°!`
                    speak(msg, i18n.language)
                    setLastVoicePrompt(msg)
                    lastVoiceTimeRef.current = now
                  }
                }
              } else {
                // 没有标准角度数据或关键点不可见时
                // DEBUG: 已关闭
                // console.log(`[No standard/hidden] angle=${rounded}°, visible=${isBodyVisible}, standardAngle=`, currentConfig.standardAngle)
              }

              // 计数检测
              if (currentConfig.repDetectionConfig) {
                const rep = currentConfig.repDetectionConfig
                const prev = repStateRef.current
                if (rounded >= rep.thresholdMax && prev.phase === 'down') {
                  setTotalReps((r) => {
                    const newReps = r + 1
                    if (newReps % 10 === 0) {
                      setTotalSets((s) => s + 1)
                      if (voiceEnabled) {
                        const msg = i18n.language === 'zh'
                          ? `完成一组！已做 ${newReps} 次`
                          : `Set complete! ${newReps} reps done`
                        speak(msg, i18n.language)
                        setLastVoicePrompt(msg)
                      }
                    }
                    return newReps
                  })
                  repStateRef.current = { phase: 'idle' }
                } else if (rounded <= rep.thresholdMin) {
                  repStateRef.current = { phase: 'down' }
                } else if (rounded >= rep.thresholdMax * 0.8) {
                  repStateRef.current = { phase: 'up' }
                }
              }

              // 在画面上显示角度
              currentCtx.save()
              if (!isBodyVisible) {
                currentCtx.fillStyle = 'rgba(255, 0, 0, 0.7)'
              } else {
                currentCtx.fillStyle = 'rgba(0,0,0,0.6)'
              }
              currentCtx.fillRect(10, 10, 320, 70)
              currentCtx.fillStyle = '#fff'
              currentCtx.font = 'bold 18px sans-serif'
              currentCtx.fillText(`${i18n.language === 'zh' ? '角度' : 'Angle'}: ${rounded}°`, 20, 35)
              if (!isBodyVisible) {
                currentCtx.font = 'bold 14px sans-serif'
                currentCtx.fillStyle = '#fca5a5'
                currentCtx.fillText(
                  i18n.language === 'zh'
                    ? '⚠️ 关键点不可见，请调整摄像头'
                    : '⚠️ Landmarks not visible, adjust camera',
                  20, 55
                )
              } else if (currentConfig.standardAngle?.[0]) {
                const std = currentConfig.standardAngle[0]
                currentCtx.font = '14px sans-serif'
                currentCtx.fillStyle = '#86efac'
                currentCtx.fillText(
                  `${i18n.language === 'zh' ? '目标' : 'Target'}: ${std.targetAngle}° ±${std.tolerance}°`,
                  20, 55
                )
              }
              currentCtx.restore()
            }
          }
        }
      }

      // 注册 onResults 回调（直接在这个新实例上）
      pose.onResults(onResults)

      // 持续推理循环
      let active = true
      async function detectLoop() {
        if (!active || !isTrainingRef.current || isPausedRef.current || !videoRef.current) return
        try {
          await pose.send({ image: videoRef.current })
        } catch (e) {
          // console.warn('[detectLoop] send error:', (e as Error).message)
        }
        if (active) {
          animFrameRef.current = requestAnimationFrame(detectLoop)
        }
      }

      // console.log('[runDetection] Starting detectLoop')
      detectLoop()
    }

    // 等待视频就绪
    const videoReady = videoRef.current?.readyState ?? 0
    // console.log('[TrainingEffect] Video readyState:', videoReady, '(need >= 2)')
    if (videoRef.current && videoRef.current.readyState >= 2) {
      // console.log('[TrainingEffect] Video ready, running detection immediately')
      runDetection()
    } else {
      const onCanPlay = () => {
        // console.log('[TrainingEffect] Video canplay event fired, running detection')
        runDetection()
      }
      videoRef.current?.addEventListener('canplay', onCanPlay, { once: true })
    }

    // 清理：停止动画帧和关闭 Pose
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = undefined
      }
      // 关闭当前 Pose（如果有）
      if (poseRef.current) {
        try {
          poseRef.current.close?.()
          // console.log('[Cleanup] Pose closed')
        } catch { /* ignore */ }
        poseRef.current = null
      }
      graphReadyRef.current = false
    }
  }, [isTraining, config, voiceEnabled, i18n.language, cameraReady])

  // 训练结束后显示结果（必须在 !isTraining 之前检查）
  if (!isTraining && startTime) {
    return (
      <div className="min-h-screen gradient-bg">
        <header className="glass border-b sticky top-0 z-50">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <h1 className="text-lg font-semibold">{t('nav.aiCoach')}</h1>
          </div>
        </header>

        <main className="container mx-auto px-4 pt-8 pb-8 flex justify-center">
          <SessionResult
            duration={elapsed}
            reps={totalReps}
            sets={Math.max(1, totalSets)}
            avgScore={currentScore > 0 ? currentScore : null}
            maxRom={maxRom > 0 ? maxRom : null}
            targetRom={config?.standardAngle?.[0]?.targetAngle || null}
            voiceCorrections={voiceCorrections}
            compensations={compensations}
            onSave={handleSave}
            onBack={() => {
              setStartTime(null)
            }}
          />
        </main>
      </div>
    )
  }

  // 未训练时主页
  if (!isTraining) {
    return (
      <div className="min-h-screen gradient-bg">
        <Header />

        <main className="container mx-auto px-4 pt-8 pb-8">
          {/* 动作选择器卡片 */}
          <div className="mb-8">
            <ExerciseSelector
              exercises={exercises}
              selectedConfigId={selectedConfigId}
              weekNumber={weekNumber}
              voiceEnabled={voiceEnabled}
              onConfigSelect={handleConfigSelect}
              onWeekChange={setWeekNumber}
              onVoiceToggle={() => setVoiceEnabled((v) => !v)}
              onStart={handleStart}
            />
          </div>
        </main>

        {/* 训练预览弹窗 */}
        {showPreview && config && (
          <TrainingPreview
            config={config}
            weekNumber={weekNumber}
            voiceEnabled={voiceEnabled}
            onVoiceToggle={() => setVoiceEnabled((v) => !v)}
            onConfirm={handleConfirmStart}
            onCancel={() => setShowPreview(false)}
          />
        )}
      </div>
    )
  }

  // 训练中 UI
  return (
    <div className="min-h-screen bg-black">
      {/* 顶部栏 */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-black/80 backdrop-blur px-4 py-2 flex items-center justify-between">
        <button onClick={handleEnd} className="text-white text-sm flex items-center gap-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          {i18n.language === 'zh' ? '结束' : 'End'}
        </button>
        <span className="text-white font-medium text-sm">
          {config ? (i18n.language === 'zh' ? config.exerciseNameZh : config.exerciseNameEn) : ''}
        </span>
        <button onClick={handlePause} className="text-white text-sm">
          {isPaused
            ? (i18n.language === 'zh' ? '继续' : 'Resume')
            : (i18n.language === 'zh' ? '暂停' : 'Pause')}
        </button>
      </div>

      {/* 视频 + Canvas */}
      <div className="relative w-full h-screen">
        <video
          ref={(el) => {
            ;(videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = el
            if (el && !videoMounted) {
              // console.log('[VideoMount] Video element mounted')
              setVideoMounted(true)
            }
          }}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          style={{ transform: 'scaleX(-1)' }}
        />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

        {/* 实时数据面板 */}
        {!isPaused && (
          <div className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur px-4 py-3">
            <div className="grid grid-cols-4 gap-2 text-center text-white">
              <div>
                <div className="text-xs opacity-70">{i18n.language === 'zh' ? '角度' : 'Angle'}</div>
                <div className="text-xl font-bold">{currentAngle}°</div>
              </div>
              <div>
                <div className="text-xs opacity-70">{i18n.language === 'zh' ? '评分' : 'Score'}</div>
                <div className="text-xl font-bold" style={{ color: currentScore >= 80 ? '#4ade80' : currentScore >= 50 ? '#fbbf24' : '#f87171' }}>
                  {currentScore}
                </div>
              </div>
              <div>
                <div className="text-xs opacity-70">{i18n.language === 'zh' ? '次数' : 'Reps'}</div>
                <div className="text-xl font-bold">{totalReps}</div>
              </div>
              <div>
                <div className="text-xs opacity-70">{i18n.language === 'zh' ? '时间' : 'Time'}</div>
                <div className="text-xl font-bold">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</div>
              </div>
            </div>
            {lastVoicePrompt && (
              <div className="mt-2 text-center text-sm text-amber-300">
                🔊 {lastVoicePrompt}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
