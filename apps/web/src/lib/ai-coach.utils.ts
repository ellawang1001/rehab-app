/**
 * AI 教练共享工具函数（从 AICoachPage 提取）
 */

/** MediaPipe 关节点名称映射 */
export const MEDIAPIPE_LANDMARKS: Record<string, number> = {
  nose: 0,
  leftShoulder: 11, rightShoulder: 12,
  leftElbow: 13, rightElbow: 14,
  leftWrist: 15, rightWrist: 16,
  leftHip: 23, rightHip: 24,
  leftKnee: 25, rightKnee: 26,
  leftAnkle: 27, rightAnkle: 28,
  leftFootIndex: 31, rightFootIndex: 32,
  leftHeel: 29, rightHeel: 30,
}

/** 三点角度计算（余弦定理） */
export function calculateAngle(
  a: { x: number; y: number },
  b: { x: number; y: number },
  c: { x: number; y: number }
): number {
  const ab = Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2)
  const bc = Math.sqrt((b.x - c.x) ** 2 + (b.y - c.y) ** 2)
  const ac = Math.sqrt((c.x - a.x) ** 2 + (c.y - a.y) ** 2)
  const cos = (ab ** 2 + bc ** 2 - ac ** 2) / (2 * ab * bc)
  return Math.acos(Math.max(-1, Math.min(1, cos))) * (180 / Math.PI)
}

/** 评分算法 */
export function calculateScore(currentAngle: number, targetAngle: number, tolerance: number): number {
  const deviation = Math.abs(currentAngle - targetAngle)
  if (deviation <= tolerance) return 100
  if (deviation <= tolerance * 2) {
    return Math.round(100 - ((deviation - tolerance) / tolerance) * 40)
  }
  return Math.max(0, Math.round(60 - ((deviation - tolerance * 2) / tolerance) * 60))
}

/** 语音播报 */
export function speak(text: string, lang: string) {
  if (!window.speechSynthesis) return
  if (window.speechSynthesis.speaking) window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang === 'zh' ? 'zh-CN' : 'en-US'
  utterance.rate = 0.9
  window.speechSynthesis.speak(utterance)
}

/** 骨骼连线绘制 */
export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: any[],
  w: number,
  h: number,
  isZh: boolean
) {
  const connections = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 24],
    [23, 25], [25, 27], [24, 26], [26, 28],
  ]
  ctx.save()
  ctx.translate(w, 0)
  ctx.scale(-1, 1)
  ctx.strokeStyle = 'rgba(0, 200, 255, 0.7)'
  ctx.lineWidth = 3
  for (const [i, j] of connections) {
    if (landmarks[i] && landmarks[j]) {
      ctx.beginPath()
      ctx.moveTo(landmarks[i].x * w, landmarks[i].y * h)
      ctx.lineTo(landmarks[j].x * w, landmarks[j].y * h)
      ctx.stroke()
    }
  }
  for (let i = 0; i < landmarks.length; i++) {
    if (landmarks[i].visibility > 0.5) {
      ctx.beginPath()
      ctx.arc(landmarks[i].x * w, landmarks[i].y * h, 4, 0, 2 * Math.PI)
      ctx.fillStyle = isZh ? '#fbbf24' : '#60a5fa'
      ctx.fill()
    }
  }
  ctx.restore()
}

/** 角度高亮绘制 */
export function drawAngleHighlight(
  ctx: CanvasRenderingContext2D,
  lmA: any, lmB: any, lmC: any,
  w: number, h: number
) {
  ctx.save()
  ctx.translate(w, 0)
  ctx.scale(-1, 1)
  ctx.strokeStyle = 'rgba(255, 100, 100, 0.9)'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(lmA.x * w, lmA.y * h)
  ctx.lineTo(lmB.x * w, lmB.y * h)
  ctx.lineTo(lmC.x * w, lmC.y * h)
  ctx.stroke()
  const points = [
    { lm: lmA, color: '#ff6b6b' },
    { lm: lmB, color: '#ffd43b' },
    { lm: lmC, color: '#69db7c' },
  ]
  for (const { lm, color } of points) {
    ctx.beginPath()
    ctx.arc(lm.x * w, lm.y * h, 10, 0, 2 * Math.PI)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  ctx.restore()
}
