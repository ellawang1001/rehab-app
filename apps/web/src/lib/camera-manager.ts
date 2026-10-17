/**
 * 全局摄像头流管理器
 *
 * 策略：流创建后保持活跃，跨组件/跨 Modal 复用，避免重复触发浏览器权限弹窗。
 * 关闭时只解绑 video 元素，不停止流。仅在页面完全离开或显式调用 forceClose 时停止。
 */

let globalStream: MediaStream | null = null
let generation = 0
let pendingStream: Promise<MediaStream> | null = null

/**
 * 获取摄像头流。如果已有活跃流则直接复用，否则创建新流。
 * 不会增加引用计数，调用方不需要配对 release。
 */
export async function getCameraStream(): Promise<MediaStream> {
  if (globalStream && globalStream.active) {
    return globalStream
  }

  if (pendingStream) return pendingStream
  const requestGeneration = generation
  const request = navigator.mediaDevices.getUserMedia({
    video: { width: 640, height: 480, facingMode: 'user' },
  }).then(stream => {
    if (requestGeneration !== generation) {
      stream.getTracks().forEach(track => track.stop())
      throw new DOMException('Camera request cancelled', 'AbortError')
    }
    globalStream = stream
    return stream
  })
  pendingStream = request
  try {
    return await request
  } finally {
    if (pendingStream === request) pendingStream = null
  }
}

/**
 * 停止并清理全局流。应在训练结束、离开页面等场景调用。
 */
export function stopGlobalStream(): void {
  generation++
  pendingStream = null
  if (globalStream) {
    globalStream.getTracks().forEach((t) => t.stop())
    globalStream = null
  }
}

/**
 * 获取当前流（只读，不创建）。
 */
export function peekCameraStream(): MediaStream | null {
  return globalStream
}
