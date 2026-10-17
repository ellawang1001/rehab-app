import { displayError } from '@/lib/errors'
import React, { useState, useCallback, useRef, useEffect, memo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getAiCoachExercises, getAiCoachConfig, saveAiCoachSession } from '@/lib/ai-coach.api'
import type { AiCoachExerciseInfo, AiCoachConfigResponse } from '@/lib/ai-coach.api'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { calculateAngle, calculateScore, speak, drawSkeleton, drawAngleHighlight, MEDIAPIPE_LANDMARKS } from '@/lib/ai-coach.utils'
import { getCameraStream, stopGlobalStream } from '@/lib/camera-manager'
import { loadMediaPipePose } from '@/lib/mediapipe-loader'
import PageHeader from '@/components/PageHeader'
import { BODY_PARTS } from '@/lib/body-parts'

// 已实现姿态检测的部位白名单（其余部位配置可能存在于 DB 但检测逻辑未实现）
const AI_IMPLEMENTED_PARTS = new Set(['SHOULDER', 'KNEE'])

// 与「动作」页同序：按 BODY_PARTS 的解剖顺序（颈→肩→肘→腕→腰→膝→踝）
const AI_PART_ORDER = BODY_PARTS.map((b) => b.key.toUpperCase())
const aiPartRank = (bp: string) => {
  const i = AI_PART_ORDER.indexOf(bp.toUpperCase())
  return i === -1 ? 999 : i
}

// ==================== 工具函数 ====================

// ==================== 工具函数 ====================
// 已移至 @/lib/ai-coach.utils.ts 共享

// ==================== 子组件 ====================

/** 动作选择器 - 卡片式 */
interface ExerciseSelectorProps {
  exercises: Record<string, AiCoachExerciseInfo[]>
  selectedConfigId: string | null
  selectedSide: 'left' | 'right'
  weekNumber: number
  voiceEnabled: boolean
  onConfigSelect: (configId: string) => void
  onSideChange: (side: 'left' | 'right') => void
  onWeekChange: (w: number) => void
  onVoiceToggle: () => void
  onStart: () => void
}

const ExerciseSelector: React.FC<ExerciseSelectorProps> = ({
  exercises, selectedConfigId, selectedSide, weekNumber, voiceEnabled,
  onConfigSelect, onSideChange, onWeekChange, onVoiceToggle, onStart,
}) => {
  const { t, i18n } = useTranslation()
  const isZh = i18n.language.startsWith('zh')
  const bodyPartLabels: Record<string, string> = {
    SHOULDER: isZh ? '肩' : 'Shoulder',
    KNEE: isZh ? '膝' : 'Knee',
    HIP: isZh ? '髋' : 'Hip',
    ELBOW: isZh ? '肘' : 'Elbow',
    WRIST: isZh ? '腕' : 'Wrist',
    NECK: isZh ? '颈' : 'Neck',
    LUMBAR: isZh ? '腰' : 'Lumbar',
    ANKLE: isZh ? '踝' : 'Ankle',
  }
  const availableParts = Object.keys(exercises)
    .filter((k) => exercises[k].length > 0 && AI_IMPLEMENTED_PARTS.has(k))
    .sort((a, b) => aiPartRank(a) - aiPartRank(b))
  const [selectedPart, setSelectedPart] = useState(availableParts.includes('KNEE') ? 'KNEE' : availableParts[0] || '')

  // 动作异步加载完后，默认选中部位（否则列表为空）
  useEffect(() => {
    if ((!selectedPart || !availableParts.includes(selectedPart)) && availableParts.length) {
      setSelectedPart(availableParts.includes('KNEE') ? 'KNEE' : availableParts[0])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableParts.join(',')])

  const handlePartChange = (part: string) => {
    setSelectedPart(part)
    if (exercises[part]?.[0]) {
      onConfigSelect(exercises[part][0].id)
    }
  }

  const filteredExercises = exercises[selectedPart] || []

  return (
    <div className="space-y-5">
      {/* 身体部位 */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#34322E]">{isZh ? '身体部位' : 'Body Part'}</label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {availableParts.map((part) => (
            <button
              key={part}
              onClick={() => handlePartChange(part)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                selectedPart === part ? 'bg-[#34322E] text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {bodyPartLabels[part] || part}
            </button>
          ))}
        </div>
      </div>

      {/* 动作列表 */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#34322E]">{isZh ? '选择动作' : 'Choose Exercise'}</label>
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {filteredExercises.map((ex) => {
            const sel = selectedConfigId === ex.id
            return (
              <button
                key={ex.id}
                onClick={() => onConfigSelect(ex.id)}
                className={`flex w-full items-center justify-between rounded-2xl bg-white p-3.5 text-left shadow-soft transition-all ${sel ? 'ring-2 ring-blue-400' : ''}`}
              >
                <span className="text-[15px] font-medium text-[#34322E]">{isZh ? ex.exerciseNameZh : ex.exerciseNameEn}</span>
                <span className={`h-4 w-4 shrink-0 rounded-full border-2 ${sel ? 'border-blue-500 bg-blue-500' : 'border-gray-300'}`} />
              </button>
            )
          })}
        </div>
      </div>

      {/* 训练侧 */}
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#34322E]">{isZh ? '训练侧' : 'Training Side'}</label>
        <div className="flex gap-2">
          {(['left', 'right'] as const).map((s) => (
            <button
              key={s}
              onClick={() => onSideChange(s)}
              className={`flex-1 rounded-xl py-2.5 text-sm font-medium transition-colors ${
                selectedSide === s ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {s === 'left' ? (isZh ? '左侧' : 'Left') : isZh ? '右侧' : 'Right'}
            </button>
          ))}
        </div>
      </div>

      {/* 周数 + 语音 */}
      <div className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-soft">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-[#34322E]">{isZh ? '训练周数' : 'Week'}</span>
          <div className="flex items-center gap-2">
            <button onClick={() => onWeekChange(Math.max(1, weekNumber - 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-600">−</button>
            <span className="w-6 text-center font-semibold text-[#34322E]">{weekNumber}</span>
            <button onClick={() => onWeekChange(Math.min(24, weekNumber + 1))} className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-600">+</button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-[#34322E]">{isZh ? '语音' : 'Voice'}</span>
          <button onClick={onVoiceToggle} className={`h-6 w-11 rounded-full transition-colors ${voiceEnabled ? 'bg-emerald-500' : 'bg-gray-300'}`}>
            <div className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${voiceEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      </div>

      <button
        onClick={onStart}
        disabled={!selectedConfigId}
        className="w-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 py-3 text-sm font-semibold text-white shadow-md transition-opacity disabled:opacity-50"
      >
        {isZh ? '开始训练' : 'Start Training'}
      </button>
    </div>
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
  const { i18n } = useTranslation()
  const isZh = i18n.language === 'zh'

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
  selectedSide: 'left' | 'right'
  weekNumber: number
  voiceEnabled: boolean
  onVoiceToggle: () => void
  onConfirm: () => void
  onCancel: () => void
}

const TrainingPreview: React.FC<TrainingPreviewProps> = ({
  config, selectedSide, weekNumber, voiceEnabled, onVoiceToggle, onConfirm, onCancel,
}) => {
  const { i18n } = useTranslation()
  const isZh = i18n.language === 'zh'

  // Filter angleConfig by selected side
  const sideAngleConfig = config.angleConfig?.find((ac: any) => ac.side === selectedSide) || config.angleConfig?.[0]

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
          {sideAngleConfig && (
            <AngleGuideDiagram
              landmarks={sideAngleConfig.landmarks}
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

          {/* 计分规则 */}
          {config.standardAngle?.[0] && (() => {
            const target = config.standardAngle[0].targetAngle
            const tol = config.standardAngle[0].tolerance
            const holdRequired = config.tempoConfig?.phaseHold || 0
            return (
              <div className="rounded-lg bg-indigo-50 border border-indigo-200 p-3">
                <div className="text-sm font-medium mb-2">
                  {isZh ? '📊 评分规则' : '📊 Scoring Rules'}
                </div>
                <div className="text-xs text-gray-700 space-y-1.5">
                  <div>① {isZh ? `角度达到` : `Reach`} <b>{target}°</b> {isZh ? '→ rep 开始，计时' : '→ rep starts, timer starts'}</div>
                  <div>② {isZh ? `在目标区保持` : `Hold in target zone`} → {isZh ? '时间越长分越高' : 'longer = higher score'}{holdRequired > 0 && (isZh ? `（目标 ${holdRequired}s）` : ` (target ${holdRequired}s)`)}</div>
                  <div>③ {isZh ? `下降到` : `Drop below`} <b>{target - tol}°</b> {isZh ? '以下 → rep 结束，显示分数' : '→ rep ends, show score'}</div>
                  <div>④ {isZh ? `重新上升 → 自动开始下一个 rep` : `Rise again → next rep starts automatically`}</div>
                  <div className="pt-1 border-t border-indigo-100 mt-2">
                    <div className="text-gray-600">
                      {isZh ? `✅ 满分：达到角度 + 保持满额` : `✅ 100pts: reach target + hold full`}
                    </div>
                    <div className="text-gray-600">
                      {isZh ? `~75分：达到角度 + 保持一半` : `~75pts: reach target + hold half`}
                    </div>
                    <div className="text-gray-600">
                      {isZh ? `~50分：秒进秒出（到了就放下）` : `~50pts: touch & go`}
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}

          {/* 代偿检测（按侧别过滤） */}
          {config.compensationConfig?.length > 0 && (() => {
            const sideCompensations = config.compensationConfig.filter(
              (c: any) => !c.side || c.side === selectedSide
            )
            return sideCompensations.length > 0 ? (
              <div>
                <div className="text-sm font-medium mb-2">{isZh ? '代偿检测' : 'Compensation Detection'}</div>
                {sideCompensations.map((c: any, i: number) => (
                  <div key={i} className="text-xs text-gray-600 py-1">
                    ⚠️ {isZh ? c.tipZh : c.tipEn}
                  </div>
                ))}
              </div>
            ) : null
          })()}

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
  saving: boolean
  onSave: () => void
  onBack: () => void
}

const SessionResult: React.FC<SessionResultProps> = ({
  duration, reps, sets, avgScore, maxRom, targetRom,
  voiceCorrections, compensations, onSave, onBack, saving,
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
            <Button disabled={saving} onClick={onBack} variant="outline" className="flex-1">
              {i18n.language === 'zh' ? '返回' : 'Back'}
            </Button>
            <Button disabled={saving} onClick={onSave} className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white">
              {i18n.language === 'zh' ? '保存记录' : 'Save'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/** Header 组件 */
const Header = memo(function Header() {
  const { t } = useTranslation()
  return (
    <header className="glass border-b sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/favicon-192.png" alt="GymLog" className="h-8 w-8 rounded-lg" />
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
  const [selectedSide, setSelectedSide] = useState<'left' | 'right'>('left')
  const [weekNumber, setWeekNumber] = useState(1)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [config, setConfig] = useState<AiCoachConfigResponse | null>(null)

  const [exerciseAttempt, setExerciseAttempt] = useState(0)
  const [exerciseLoadError, setExerciseLoadError] = useState(false)
  const [startupError, setStartupError] = useState<string | null>(null)
  const [detectionAttempt, setDetectionAttempt] = useState(0)
  const configRequestRef = useRef(0)
  const previewSessionRef = useRef<{ configId: string; weekNumber: number } | null>(null)
  const sessionRef = useRef<{ configId: string; weekNumber: number } | null>(null)
  const detectionReadyRef = useRef(false)
  const startingRef = useRef(false)
  const sessionGenerationRef = useRef(0)

  // Training state
  const [showPreview, setShowPreview] = useState(false)
  const [isTraining, setIsTraining] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const isTrainingRef = useRef(false)
  const isPausedRef = useRef(false)
  const [startTime, setStartTime] = useState<Date | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [currentAngle, setCurrentAngle] = useState(0)
  const [currentScore, setCurrentScore] = useState(0)
  const [totalReps, setTotalReps] = useState(0)
  const [totalSets, setTotalSets] = useState(0)
  const [maxRom, setMaxRom] = useState(0)
  const [avgScore, setAvgScore] = useState<number | null>(null)
  const [voiceCorrections, setVoiceCorrections] = useState(0)
  const [compensations, setCompensations] = useState(0)
  const [lastVoicePrompt, setLastVoicePrompt] = useState('')
  const [voicePromptVisible, setVoicePromptVisible] = useState(false)
  const [voicePromptIsWarning, setVoicePromptIsWarning] = useState(false)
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
  // 新 Rep 评分 refs
  const isRepActiveRef = useRef(false)           // 当前 rep 是否在进行中
  const currentHoldRef = useRef(0)               // 当前连续保持在目标区的时间（秒）
  const maxHoldRef = useRef(0)                   // 当前 rep 最长连续保持时间（秒）
  const repLastTimestampRef = useRef(0)          // 上一帧时间戳（用于计算 hold 时间）
  const repStartTimeRef = useRef(0)              // rep 开始时的时间戳
  const repScoresRef = useRef<number[]>([])      // 所有 rep 的分数
  const angleBufferRef = useRef<number[]>([])    // 5 帧角度滑动窗口
  const voiceTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const trunkAngleBufferRef = useRef<number[]>([])
  const trunkBaselineBetaRef = useRef<number | null>(null)
  const compensationLeanStartRef = useRef<number>(0)
  const compensationArmedRef = useRef<boolean>(true)
  const [cameraReady, setCameraReady] = useState(false)
  const [videoMounted, setVideoMounted] = useState(false)
  const mountedRef = useRef(true)
  const graphReadyRef = useRef(false) // tracks whether MediaPipe graph is loaded

  // 加载动作列表
  useEffect(() => {
    let cancelled = false
    getAiCoachExercises().then(data => {
      if (!cancelled) { setExercises(data.exercises); setExerciseLoadError(false) }
    }).catch(() => {
      if (!cancelled) {
        setExerciseLoadError(true)
        setStartupError('Unable to load exercises. Please try again.')
      }
    })
    return () => { cancelled = true }
  }, [exerciseAttempt])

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
      try {
        await video.play()
      } catch {
        if (mountedRef.current) setStartupError('Unable to start the camera preview. Please try again.')
        return
      }
      if (!mountedRef.current || !isTrainingRef.current) return
      // console.log('[CameraBind] Video playing, readyState:', video.readyState)
      setCameraReady(true)
    }
    video.onerror = (e) => {
      console.error('[CameraBind] Video error:', e)
    }
  }, [isTraining, videoMounted])

  // 页面卸载时清理（用户离开页面但没点"结束"时防止摄像头残留）
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopGlobalStream()
    }
  }, [])

  // 同步 config ref
  useEffect(() => {
    configRef.current = config
  }, [config])

  // 选择动作后加载配置
  const handleConfigSelect = useCallback((configId: string) => {
    configRequestRef.current++
    setSelectedConfigId(configId)
    setConfig(null)
    setShowPreview(false)
    setStartupError(null)
  }, [])

  // 切换训练侧
  const handleSideChange = useCallback((side: 'left' | 'right') => {
    setSelectedSide(side)
  }, [])

  // 开始训练 → 先显示预览
  const handleStart = useCallback(async () => {
    if (!selectedConfigId) return
    const request = ++configRequestRef.current
    setStartupError(null)
    try {
      const { config: c } = await getAiCoachConfig({ configId: selectedConfigId, weekNumber })
      if (!mountedRef.current || request !== configRequestRef.current) return
      if (!c) throw new Error('Missing configuration')
      configRef.current = c
      previewSessionRef.current = { configId: selectedConfigId, weekNumber }
      setConfig(c)
      setShowPreview(true)
    } catch {
      if (mountedRef.current && request === configRequestRef.current) setStartupError('Unable to load AI configuration. Please try again.')
    }
  }, [selectedConfigId, weekNumber])

  // 确认开始 → 启动摄像头（只获取流，设置 srcObject 交给 useEffect）
  const handleConfirmStart = useCallback(async () => {
    if (startingRef.current) return
    setShowPreview(false)
    setStartupError(null)

    const currentConfig = configRef.current
    if (!currentConfig || !previewSessionRef.current) {
      console.error('Config not loaded')
      return
    }

    const request = configRequestRef.current
    const session = { ...previewSessionRef.current }
    startingRef.current = true
    // console.log('Starting camera...')
    try {
      const stream = await getCameraStream()
      if (!mountedRef.current) return
      if (request !== configRequestRef.current) { stopGlobalStream(); return }
      // console.log('Camera stream obtained:', stream)
      streamRef.current = stream
      cameraStreamRef.current = stream
    } catch (err) {
      if (!mountedRef.current) return
      console.error('Camera start failed:', err)
      setStartupError('Unable to start the camera. Check camera permissions and try again.')
      return
    } finally {
      startingRef.current = false
    }

    sessionRef.current = session
    configRef.current = currentConfig
    setConfig(currentConfig)
    sessionGenerationRef.current++
    detectionReadyRef.current = false
    setIsTraining(true)
    isTrainingRef.current = true
    setIsPaused(false)
    isPausedRef.current = false
    setStartTime(new Date())
    setElapsed(0)
    setTotalReps(0)
    setTotalSets(0)
    setMaxRom(0)
    setAvgScore(null)
    setVoiceCorrections(0)
    setCompensations(0)
    setVoicePromptVisible(false)
    setVoicePromptIsWarning(false)
    setCameraReady(false)
    setVideoMounted(false)
    repStateRef.current = { phase: 'idle' }
    isRepActiveRef.current = false
    currentHoldRef.current = 0
    maxHoldRef.current = 0
    repScoresRef.current = []
    maxHoldRef.current = 0
    angleBufferRef.current = []
    trunkAngleBufferRef.current = []
    trunkBaselineBetaRef.current = null
    compensationLeanStartRef.current = 0
    compensationArmedRef.current = true
    repLastTimestampRef.current = 0
    repStartTimeRef.current = 0
    lastVoiceTimeRef.current = 0

    // 计时器
    timerRef.current = window.setInterval(() => {
      if (detectionReadyRef.current && !isPausedRef.current) setElapsed(value => value + 1)
    }, 1000)
  }, [i18n.language])

  // 暂停/继续
  const handlePause = useCallback(() => {
    isRepActiveRef.current = false
    currentHoldRef.current = 0
    maxHoldRef.current = 0
    repLastTimestampRef.current = 0
    repStartTimeRef.current = 0
    trunkBaselineBetaRef.current = null
    compensationLeanStartRef.current = 0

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
    stopGlobalStream()
  }, [])

  // 保存记录
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const handleSave = useCallback(async () => {
    if (savingRef.current) return
    // console.log('[handleSave] selectedConfigId:', selectedConfigId, 'startTime:', startTime, 'elapsed:', elapsed)
    if (!selectedConfigId || !startTime) {
      console.error('[handleSave] 缺少必要参数', { selectedConfigId, startTime })
      alert(i18n.language === 'zh' ? '保存失败：缺少必要参数' : 'Save failed: missing required parameters')
      return
    }
    const generation = sessionGenerationRef.current
    savingRef.current = true
    setSaving(true)
    const endTime = new Date()
    try {
      const payload = {
        configId: sessionRef.current?.configId || selectedConfigId,
        weekNumber: sessionRef.current?.weekNumber || weekNumber,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        durationSeconds: elapsed,
        totalReps,
        totalSets: (totalReps > 0 ? Math.max(1, totalSets) : 0),
        avgScore: avgScore != null ? avgScore : (repScoresRef.current.length > 0 ? Math.round(repScoresRef.current.reduce((a, b) => a + b, 0) / repScoresRef.current.length) : null),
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
      await saveAiCoachSession(payload)
      if (!mountedRef.current || generation !== sessionGenerationRef.current) return
      // console.log('[handleSave] saved:', result)
      alert(i18n.language === 'zh' ? '训练记录已保存！' : 'Session saved!')
      navigate('/dashboard')
    } catch (e) {
      if (!mountedRef.current || generation !== sessionGenerationRef.current) return
      console.error('[handleSave] Failed to save session:', e)
      alert(i18n.language === 'zh' ? `保存失败：${e instanceof Error ? e.message : '未知错误'}` : `Save failed: ${e instanceof Error ? displayError(e.message) : 'Unknown error'}`)
    } finally {
      savingRef.current = false
      if (mountedRef.current) setSaving(false)
    }
  }, [selectedConfigId, startTime, elapsed, totalReps, totalSets, avgScore, maxRom, config, voiceCorrections, voiceEnabled, compensations, navigate, i18n.language, weekNumber])

  // 清理（MediaPipe / 定时器，流由页面级 cleanup 统一关闭）
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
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

    let active = true
    let ownedPose: any = null
    let poseClosed = false
    const closeOwnedPose = () => {
      if (!ownedPose || poseClosed) return
      poseClosed = true
      try { ownedPose.close?.() } catch {}
      if (poseRef.current === ownedPose) poseRef.current = null
    }
    const runDetection = async () => {
      // console.log('[runDetection] Starting...')
      if (!active || !videoRef.current || !canvasRef.current || !config) {
        // console.log('[runDetection] Missing:', { video: !!videoRef.current, canvas: !!canvasRef.current, config: !!config })
        return
      }

      const video = videoRef.current
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Unable to create the detection canvas')

      canvas.width = video.videoWidth || 640
      canvas.height = video.videoHeight || 480

      // 捕获当前 config、ctx、语言和侧别状态
      const currentConfig = config
      const currentCtx = ctx!
      const currentIsZh = isZh
      const currentSide = selectedSide

      // 创建全新的 Pose 实例（每次训练都新建）
      const PoseCtor = await loadMediaPipePose()
      if (!active) return
      const pose = new PoseCtor({
        locateFile: (file: string) => `/mediapipe/pose/${file}`,
      })

      // onResults 必须在 initialize 之前注册
      pose.onResults(() => {
        // console.log('[runDetection] WASM graph loaded!')
      })

      ownedPose = pose
      await pose.initialize()
      if (!active) { closeOwnedPose(); return }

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
      if (!active) { closeOwnedPose(); return }

      detectionReadyRef.current = true
      graphReadyRef.current = true
      poseRef.current = pose
      // console.log('[runDetection] Pose ready, registering callback')

      // onResults 回调（函数表达式，必须在注册前定义）
      const onResults = async (results: any) => {
        if (!active || !isTrainingRef.current || isPausedRef.current) return
        currentCtx.clearRect(0, 0, canvas.width, canvas.height)

        // 绘制标准视频画面作为背景
        currentCtx.save()
        currentCtx.translate(canvas.width, 0)
        currentCtx.scale(-1, 1) // 镜像
        currentCtx.drawImage(video, 0, 0, canvas.width, canvas.height)
        currentCtx.restore()

        const triggerVoicePrompt = (msg: string, isWarning = false) => {
          setLastVoicePrompt(msg)
          setVoicePromptIsWarning(isWarning)
          setVoicePromptVisible(true)
          if (voiceTimerRef.current) clearTimeout(voiceTimerRef.current)
          voiceTimerRef.current = setTimeout(() => setVoicePromptVisible(false), 2500)
        }

        if (results.poseLandmarks) {
          const landmarks = results.poseLandmarks
          drawSkeleton(currentCtx, landmarks, canvas.width, canvas.height, currentIsZh)

          // 躯干倾斜角 β（用于代偿检测）
          const lm11 = landmarks[11], lm12 = landmarks[12]
          const lm23 = landmarks[23], lm24 = landmarks[24]
          const trunkVisible = lm11 && lm12 && lm23 && lm24 &&
            (lm11.visibility ?? 0) >= 0.5 && (lm12.visibility ?? 0) >= 0.5 &&
            (lm23.visibility ?? 0) >= 0.5 && (lm24.visibility ?? 0) >= 0.5
          let smoothedBeta = 0
          if (trunkVisible) {
            const Sx = (lm11.x + lm12.x) / 2, Sy = (lm11.y + lm12.y) / 2
            const Hx = (lm23.x + lm24.x) / 2, Hy = (lm23.y + lm24.y) / 2
            const rawBeta = Math.abs(Math.atan2(Sx - Hx, Hy - Sy)) * (180 / Math.PI)
            const tbuf = trunkAngleBufferRef.current
            tbuf.push(rawBeta)
            if (tbuf.length > 20) tbuf.shift()
            smoothedBeta = tbuf.reduce((a, b) => a + b, 0) / tbuf.length
          }

          // 计算角度（按选择的侧别过滤）
          if (currentConfig.angleConfig?.length > 0) {
            const angleDef = currentConfig.angleConfig.find((ac: any) => ac.side === currentSide) || currentConfig.angleConfig[0]
            const lmA = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[0]]]
            const lmB = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[1]]]
            const lmC = landmarks[MEDIAPIPE_LANDMARKS[angleDef.landmarks[2]]]

            if (lmA && lmB && lmC) {
              // 检查关键点可见度
              const visA = lmA.visibility ?? 0
              const visB = lmB.visibility ?? 0
              const visC = lmC.visibility ?? 0
              const minVis = Math.min(visA, visB, visC)

              const isBodyVisible = minVis >= 0.5

              // 【可见性修复】只有在身体可见时才计算角度、更新 ROM 和计数
              let rawAngle = 0
              let rounded = 0
              let effectiveAngle = rounded
              if (isBodyVisible) {
                // 高亮显示角度测量的三个关键点
                drawAngleHighlight(currentCtx, lmA, lmB, lmC, canvas.width, canvas.height)

                const angle = calculateAngle(
                  { x: lmA.x, y: lmA.y },
                  { x: lmB.x, y: lmB.y },
                  { x: lmC.x, y: lmC.y }
                )
                rawAngle = Math.round(angle)

                // 20 帧滑动平均：push 新角度，保留最近 20 帧
                const buf = angleBufferRef.current
                buf.push(rawAngle)
                if (buf.length > 20) buf.shift()
                // 平均值至少 2 帧才生效，否则用原始值
                const avgAngle = buf.length >= 2
                  ? buf.reduce((a, b) => a + b, 0) / buf.length
                  : rawAngle
                rounded = Math.round(avgAngle)

                // decreasing 模式：翻转角度，统一按 increasing 处理
                const repDir = currentConfig.repDetectionConfig?.repDirection || 'increasing'
                effectiveAngle = repDir === 'decreasing' ? 180 - rounded : rounded

                setCurrentAngle(effectiveAngle)

                // 更新最大 ROM（函数式更新，避免闭包读取陈旧 maxRom）
                setMaxRom(prev => Math.max(prev, effectiveAngle))

                // ===== 新 Rep 评分逻辑 =====
                if (currentConfig.standardAngle?.[0]) {
                  const std = currentConfig.standardAngle[0]
                  const targetAngle = std.targetAngle
                  const tolerance = std.tolerance
                  const phaseHold = currentConfig.tempoConfig?.phaseHold || 0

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
                    if (trunkVisible) trunkBaselineBetaRef.current = smoothedBeta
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
                      // 最终 hold 时间取 max(最长连续, 当前还在保持的)
                      const finalHold = Math.max(maxHoldRef.current, currentHoldRef.current)
                      // 效率比：在目标区的时间占总时间的比例
                      const efficiencyRatio = Math.min(finalHold / Math.max(totalTime, 0.01), 1)
                      // 评分：hold 分数 × 开根号后的效率比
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
                        const msg = currentIsZh
                          ? `${score}分，下一个`
                          : `${score} points, next`
                        speak(msg, currentIsZh ? 'zh' : 'en')
                        triggerVoicePrompt(msg)
                        lastVoiceTimeRef.current = now
                      }

                      setTotalReps(total)
                      if (total > 0 && total % 10 === 0) {
                        setTotalSets((s) => s + 1)
                        if (voiceEnabled) {
                          const setMsg = currentIsZh ? `第 ${total / 10} 组完成！` : `Set ${total / 10} complete!`
                          speak(setMsg, currentIsZh ? 'zh' : 'en')
                          triggerVoicePrompt(setMsg)
                        }
                      }
                    }
                  }

                  // Watchdog：rep 超过 30s 未完成，重置状态机
                  if (isRepActiveRef.current && repStartTimeRef.current > 0 &&
                      now - repStartTimeRef.current > 30000) {
                    isRepActiveRef.current = false
                    currentHoldRef.current = 0
                    maxHoldRef.current = 0
                    repStartTimeRef.current = 0
                    trunkBaselineBetaRef.current = null
                    compensationLeanStartRef.current = 0
                    compensationArmedRef.current = true
                    if (voiceEnabled) {
                      const msg = currentIsZh ? '请重新开始' : 'Try again'
                      speak(msg, currentIsZh ? 'zh' : 'en')
                      triggerVoicePrompt(msg)
                    }
                  }

                  // 实时分数显示（rep 进行中用 calculateScore）
                  const sc = calculateScore(effectiveAngle, targetAngle, tolerance)
                  if (isRepActiveRef.current) {
                    setCurrentScore(sc)
                  }
                }
              }

              // 在画面上显示角度 + rep 信息
              const reps = repScoresRef.current.length
              const targetAngle = currentConfig.standardAngle?.[0]?.targetAngle ?? '--'
              const phaseHold = currentConfig.tempoConfig?.phaseHold ?? 0

              // 构建监测点名称（中文/英文）
              const angleDef = currentConfig.angleConfig?.find((ac: any) => ac.side === currentSide) || currentConfig.angleConfig?.[0]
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
              const pointLabels = (angleDef?.landmarks || []).map((lm: string) =>
                currentIsZh ? (landmarkLabelsZh[lm] || lm) : (landmarkLabelsEn[lm] || lm)
              )
              const pointsStr = pointLabels.join('→')

              // 计算浮层高度：5 行 + 可能多一行警告
              const overlayHeight = isBodyVisible ? 130 : 148

              currentCtx.save()
              currentCtx.fillStyle = 'rgba(0,0,0,0.65)'
              currentCtx.fillRect(10, 10, 360, overlayHeight)
              currentCtx.fillStyle = '#fff'
              currentCtx.font = 'bold 14px sans-serif'

              // 第 1 行：监测点
              currentCtx.fillStyle = '#93c5fd'
              currentCtx.fillText(pointsStr, 20, 30)

              // 第 2 行：目标角度 + 保持目标
              currentCtx.fillText(`${currentIsZh ? '目标' : 'Target'}: ${targetAngle}°  |  ${currentIsZh ? '保持' : 'Hold'}: ${phaseHold}s`, 20, 50)

              // 第 3 行：实时角度 + 当前连续保持
              currentCtx.fillStyle = '#fff'
              currentCtx.font = 'bold 18px sans-serif'
              const currentHold = currentHoldRef.current.toFixed(1)
              currentCtx.fillText(`${currentIsZh ? '角度' : 'Angle'}: ${effectiveAngle}°  |  ${currentIsZh ? '当前' : 'Now'}: ${currentHold}s`, 20, 74)

              // 第 4 行：Rep 计数 + 最长连续保持
              currentCtx.font = '14px sans-serif'
              const maxHold = maxHoldRef.current.toFixed(1)
              currentCtx.fillStyle = '#86efac'
              currentCtx.fillText(`Rep: ${reps}  |  ${currentIsZh ? '最长' : 'Best'}: ${maxHold}s`, 20, 96)

              // 第 5 行：Score（进行中显示 0，结束后显示分数）
              const lastScore = repScoresRef.current.length > 0 ? repScoresRef.current[repScoresRef.current.length - 1] : 0
              const displayScore = isRepActiveRef.current ? 0 : lastScore
              const scoreColor = displayScore >= 80 ? '#4ade80' : displayScore >= 50 ? '#fbbf24' : '#f87171'
              currentCtx.fillStyle = scoreColor
              currentCtx.fillText(`Score: ${displayScore}`, 20, 116)

              // 关键点不可见警告
              if (!isBodyVisible) {
                currentCtx.fillStyle = '#fca5a5'
                currentCtx.font = 'bold 12px sans-serif'
                currentCtx.fillText(
                  currentIsZh ? '⚠️ 关键点不可见，请调整摄像头' : '⚠️ Landmarks not visible',
                  20, 130
                )
              }
              currentCtx.restore()
            }
          }

          // 代偿检测：躯干倾斜（per-rep 基线）
          if (trunkVisible && trunkBaselineBetaRef.current !== null && !isPausedRef.current) {
            const deviation = Math.abs(smoothedBeta - trunkBaselineBetaRef.current)
            const now = Date.now()
            if (compensationArmedRef.current) {
              if (deviation > 15) {
                if (compensationLeanStartRef.current === 0) {
                  compensationLeanStartRef.current = now
                } else if (now - compensationLeanStartRef.current >= 500) {
                  setCompensations((prev) => prev + 1)
                  compensationArmedRef.current = false
                  compensationLeanStartRef.current = 0
                  if (voiceEnabled) {
                    const msg = currentIsZh ? '注意躯干倾斜' : 'Watch your trunk lean'
                    speak(msg, currentIsZh ? 'zh' : 'en')
                    triggerVoicePrompt(msg, true)
                  }
                }
              } else {
                compensationLeanStartRef.current = 0
              }
            } else if (deviation < 10) {
              compensationArmedRef.current = true
              compensationLeanStartRef.current = 0
            }
          }
        }
      }

      // 注册 onResults 回调（直接在这个新实例上）
      pose.onResults(onResults)

      // 持续推理循环
      async function detectLoop() {
        if (!active || !isTrainingRef.current || !videoRef.current) return
        if (isPausedRef.current) {
          animFrameRef.current = requestAnimationFrame(detectLoop)
          return
        }
        try {
          await pose.send({ image: videoRef.current })
        } catch (e) {
          // console.warn('[detectLoop] send error:', (e as Error).message)
        }
        if (active && isTrainingRef.current) {
          animFrameRef.current = requestAnimationFrame(detectLoop)
        }
      }

      // console.log('[runDetection] Starting detectLoop')
      detectLoop()
    }

    const video = videoRef.current
    const onCanPlay = () => {
      void runDetection().catch(error => {
        closeOwnedPose()
        if (active) {
          detectionReadyRef.current = false
          setStartupError('Unable to start AI detection. Please try again.')
        }
      })
    }
    if (video && video.readyState >= 2) onCanPlay()
    else video?.addEventListener('canplay', onCanPlay, { once: true })

    return () => {
      active = false
      detectionReadyRef.current = false
      video?.removeEventListener('canplay', onCanPlay)
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = undefined
      }
      // 关闭当前 Pose（如果有）
      if (ownedPose && poseRef.current === ownedPose) closeOwnedPose()
      graphReadyRef.current = false
    }
  }, [isTraining, config, voiceEnabled, i18n.language, isZh, cameraReady, selectedSide, detectionAttempt])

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
            sets={(totalReps > 0 ? Math.max(1, totalSets) : 0)}
            avgScore={avgScore}
            maxRom={maxRom > 0 ? maxRom : null}
            targetRom={config?.standardAngle?.[0]?.targetAngle || null}
            voiceCorrections={voiceCorrections}
            compensations={compensations}
            saving={saving}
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
      <div className="px-4 pb-2 fade-in">
        <PageHeader
          back
          backTo="/profile"
          title={isZh ? 'AI 实时教练' : 'AI Coach'}
          subtitle={isZh ? '选动作 → 对准摄像头 → 实时纠正与计分' : 'Pick an exercise, face the camera, get real-time scoring'}
        />

        {startupError && <div role="alert" className="rounded-xl bg-white p-4">
          <p>{startupError}</p><button onClick={() => { if (exerciseLoadError) { setStartupError(null); setExerciseAttempt(value => value + 1) } else { void handleStart() } }}>Retry</button>
        </div>}
        <ExerciseSelector
          exercises={exercises}
          selectedConfigId={selectedConfigId}
          selectedSide={selectedSide}
          weekNumber={weekNumber}
          voiceEnabled={voiceEnabled}
          onConfigSelect={handleConfigSelect}
          onSideChange={handleSideChange}
          onWeekChange={value => { configRequestRef.current++; setWeekNumber(value); setConfig(null); setShowPreview(false) }}
          onVoiceToggle={() => setVoiceEnabled((v) => !v)}
          onStart={handleStart}
        />

        {/* 训练预览弹窗 */}
        {showPreview && config && (
          <TrainingPreview
            config={config}
            selectedSide={selectedSide}
            weekNumber={weekNumber}
            voiceEnabled={voiceEnabled}
            onVoiceToggle={() => setVoiceEnabled((v) => !v)}
            onConfirm={handleConfirmStart}
            onCancel={() => { configRequestRef.current++; setShowPreview(false) }}
          />
        )}
      </div>
    )
  }

  // 训练中 UI
  return (
    <div className="fixed inset-0 bg-black overflow-hidden z-50">
      {startupError && <div role="alert" className="absolute top-4 left-4 right-4 z-50 rounded-xl bg-white p-4">
        <p>{startupError}</p><button onClick={async () => {
          setStartupError(null)
          try {
            await videoRef.current?.play()
            if (!mountedRef.current || !isTrainingRef.current) return
            setCameraReady(true)
            setDetectionAttempt(value => value + 1)
          } catch { if (mountedRef.current) setStartupError('Unable to start the camera preview. Please try again.') }
        }}>Retry</button>
      </div>}
      {/* 视频 + Canvas */}
      <div className="relative w-full h-full">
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

        {/* 语音字幕覆盖层 */}
        <div
          className={`absolute left-0 right-0 flex justify-center px-6 pointer-events-none transition-opacity duration-300 ${voicePromptVisible ? 'opacity-100' : 'opacity-0'}`}
          style={{ bottom: '6.5rem' }}
        >
          <div className={`px-4 py-2 rounded-full text-sm font-semibold backdrop-blur-sm ${voicePromptIsWarning ? 'bg-red-900/80 text-red-100' : 'bg-black/70 text-white'}`}>
            🔊 {lastVoicePrompt}
          </div>
        </div>

        {/* 底部控制面板 */}
        <div className="absolute bottom-0 left-0 right-0 bg-black/70 backdrop-blur px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-3 gap-2 text-center text-white">
            <div>
              <div className="text-xs opacity-70">{i18n.language === 'zh' ? '时间' : 'Time'}</div>
              <div className="text-xl font-bold">{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</div>
            </div>
            <div>
              <div className="text-xs opacity-70">{i18n.language === 'zh' ? '次数' : 'Reps'}</div>
              <div className="text-xl font-bold">{totalReps}</div>
            </div>
            <div>
              <div className="text-xs opacity-70">{i18n.language === 'zh' ? '平均得分' : 'Avg Score'}</div>
              <div className="text-xl font-bold" style={{ color: (avgScore ?? currentScore) >= 80 ? '#4ade80' : (avgScore ?? currentScore) >= 50 ? '#fbbf24' : '#f87171' }}>
                {avgScore != null ? avgScore : '--'}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/10">
            <button
              onClick={handleEnd}
              className="flex items-center gap-1.5 text-white text-sm hover:text-red-400 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              {i18n.language === 'zh' ? '结束' : 'End'}
            </button>
            <button
              onClick={handlePause}
              className="text-white text-sm hover:text-blue-400 transition-colors"
            >
              {isPaused
                ? (i18n.language === 'zh' ? '▶ 继续' : '▶ Resume')
                : (i18n.language === 'zh' ? '⏸ 暂停' : '⏸ Pause')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
