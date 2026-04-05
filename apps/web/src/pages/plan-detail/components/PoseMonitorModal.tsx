import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/Button'

const API_BASE_URL = import.meta.env.DEV ? '' : import.meta.env.VITE_API_URL || 'https://rehab-app-production.up.railway.app'

interface PoseMonitorModalProps {
  exerciseName: string
  videoUrl?: string | null
  mediaUrl?: string | null
  onClose: () => void
  t: (key: string) => string
  i18n: { language: string }
}

export const PoseMonitorModal = React.memo(({
  exerciseName,
  videoUrl,
  mediaUrl,
  onClose,
  t,
  i18n,
}: PoseMonitorModalProps) => {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [permissionRequested, setPermissionRequested] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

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
  }, [getCameraErrorMessage])

  const handleRetry = useCallback(() => {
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
})
PoseMonitorModal.displayName = 'PoseMonitorModal'

export default PoseMonitorModal
