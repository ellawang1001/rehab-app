// 通过 <script> 标签加载 MediaPipe Pose 的 UMD 包，绕开 Vite/Rollup 对 UMD 的 CJS interop 问题
// dev 模式下 await import('@mediapipe/pose') 能拿到 Pose 构造函数,
// 但 prod build (vite build) 走 rollup 后 namespace 被打散导致 PoseModule.Pose 是 undefined
// 报错 "Pose is not a constructor"。直接用 window.Pose 不依赖 bundler 行为。

let _posePromise: Promise<any> | null = null

export function loadMediaPipePose(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  const existing = (window as any).Pose
  if (existing) return Promise.resolve(existing)
  if (_posePromise) return _posePromise
  _posePromise = new Promise<any>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = '/mediapipe/pose/pose.js'
    script.crossOrigin = 'anonymous'
    script.async = true
    const fail = (message: string) => {
      script.onload = null
      script.onerror = null
      script.remove()
      reject(new Error(message))
    }
    script.onload = () => {
      const P = (window as any).Pose
      if (P) resolve(P)
      else fail('Pose not exposed on window after pose.js loaded')
    }
    script.onerror = () => {
      fail('Failed to load /mediapipe/pose/pose.js')
    }
    document.head.appendChild(script)
  }).catch(error => {
    _posePromise = null
    throw error
  })
  return _posePromise
}
