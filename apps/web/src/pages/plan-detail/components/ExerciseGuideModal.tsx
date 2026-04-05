import React from 'react'
import { Button } from '@/components/ui/Button'

const API_BASE_URL = import.meta.env.DEV ? '' : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

interface ExerciseGuideModalProps {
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
}

export const ExerciseGuideModal = React.memo(({
  guideExercise,
  onClose,
  onMonitor,
  t,
  i18n,
}: ExerciseGuideModalProps) => {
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
})
ExerciseGuideModal.displayName = 'ExerciseGuideModal'

export default ExerciseGuideModal
