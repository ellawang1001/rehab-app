import React from 'react'
import { Button } from '@/components/ui/Button'

interface MediaPreview {
  type: 'video' | 'image'
  url: string
  exerciseName: string
}

interface MediaPreviewModalProps {
  previewMedia: MediaPreview
  onClose: () => void
  t: (key: string) => string
}

export const MediaPreviewModal = React.memo(({
  previewMedia,
  onClose,
  t,
}: MediaPreviewModalProps) => {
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
          <Button onClick={onClose} variant="outline">{t('planDetail.resultClose')}</Button>
        </div>
      </div>
    </div>
  )
})
MediaPreviewModal.displayName = 'MediaPreviewModal'

export default MediaPreviewModal
