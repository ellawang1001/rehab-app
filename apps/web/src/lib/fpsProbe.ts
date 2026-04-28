// FPS / latency 探针 - 仅用于性能测量实验
// localStorage gated, 默认 OFF, 不影响生产路径

export type FpsSample = { t: number; fps: number; latencyMs: number }

export type FpsExperiment = {
  device: string
  userAgent: string
  screen: string
  modelComplexity: 0 | 1 | 2
  exercise: string | null
  side: 'left' | 'right' | null
  startedAt: string
  endedAt: string
  durationSec: number
  samples: FpsSample[]
  summary: {
    avgFps: number
    minFps: number
    maxFps: number
    avgLatencyMs: number
    p50LatencyMs: number
    p95LatencyMs: number
    p99LatencyMs: number
    n: number
  }
}

const KEY_ENABLED = 'debugFps_enabled'
const KEY_MC = 'debugFps_modelComplexity'
const KEY_DEVICE = 'debugFps_device'
const KEY_EXPERIMENTS = 'debugFps_experiments'

export function isProbeEnabled(): boolean {
  try { return localStorage.getItem(KEY_ENABLED) === '1' } catch { return false }
}

export function setProbeEnabled(v: boolean): void {
  try { localStorage.setItem(KEY_ENABLED, v ? '1' : '0') } catch { /* ignore */ }
}

export function getModelComplexity(): 0 | 1 | 2 {
  try {
    const v = parseInt(localStorage.getItem(KEY_MC) || '1', 10)
    return v === 0 || v === 2 ? (v as 0 | 2) : 1
  } catch { return 1 }
}

export function setModelComplexity(v: 0 | 1 | 2): void {
  try { localStorage.setItem(KEY_MC, String(v)) } catch { /* ignore */ }
}

export function getDeviceLabel(): string {
  try {
    const stored = localStorage.getItem(KEY_DEVICE)
    if (stored) return stored
  } catch { /* ignore */ }
  return guessDeviceLabel()
}

export function setDeviceLabel(v: string): void {
  try { localStorage.setItem(KEY_DEVICE, v) } catch { /* ignore */ }
}

export function guessDeviceLabel(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
  const m = ua.match(/iPhone OS ([\d_]+)/)
  if (m) return `iPhone (iOS ${m[1].replace(/_/g, '.')})`
  const am = ua.match(/Android ([\d.]+)/)
  if (am) return `Android ${am[1]}`
  return 'Unknown'
}

export function loadExperiments(): FpsExperiment[] {
  try {
    const raw = localStorage.getItem(KEY_EXPERIMENTS)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch { return [] }
}

export function saveExperiment(exp: FpsExperiment): void {
  try {
    const all = loadExperiments()
    all.push(exp)
    localStorage.setItem(KEY_EXPERIMENTS, JSON.stringify(all))
  } catch { /* ignore */ }
}

export function clearAll(): void {
  try {
    localStorage.removeItem(KEY_ENABLED)
    localStorage.removeItem(KEY_MC)
    localStorage.removeItem(KEY_DEVICE)
    localStorage.removeItem(KEY_EXPERIMENTS)
  } catch { /* ignore */ }
}

function round1(v: number): number {
  return Math.round(v * 10) / 10
}

export function summarize(samples: FpsSample[]): FpsExperiment['summary'] {
  const n = samples.length
  if (n === 0) {
    return {
      avgFps: 0, minFps: 0, maxFps: 0,
      avgLatencyMs: 0, p50LatencyMs: 0, p95LatencyMs: 0, p99LatencyMs: 0,
      n: 0,
    }
  }
  const fpsList = samples.map((s) => s.fps).slice().sort((a, b) => a - b)
  const latList = samples.map((s) => s.latencyMs).slice().sort((a, b) => a - b)
  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0)
  const pct = (arr: number[], p: number) => {
    const i = Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * p)))
    return arr[i]
  }
  return {
    avgFps: round1(sum(fpsList) / n),
    minFps: round1(fpsList[0]),
    maxFps: round1(fpsList[n - 1]),
    avgLatencyMs: round1(sum(latList) / n),
    p50LatencyMs: round1(pct(latList, 0.5)),
    p95LatencyMs: round1(pct(latList, 0.95)),
    p99LatencyMs: round1(pct(latList, 0.99)),
    n,
  }
}

export function experimentsToCSV(experiments: FpsExperiment[]): string {
  const header = [
    'device', 'modelComplexity', 'exercise', 'side',
    'durationSec', 'n',
    'avgFps', 'minFps', 'maxFps',
    'avgLatencyMs', 'p50LatencyMs', 'p95LatencyMs', 'p99LatencyMs',
    'startedAt',
  ].join(',')
  const escape = (v: string | null | undefined) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const rows = experiments.map((e) => [
    escape(e.device),
    e.modelComplexity,
    escape(e.exercise),
    escape(e.side),
    e.durationSec,
    e.summary.n,
    e.summary.avgFps,
    e.summary.minFps,
    e.summary.maxFps,
    e.summary.avgLatencyMs,
    e.summary.p50LatencyMs,
    e.summary.p95LatencyMs,
    e.summary.p99LatencyMs,
    escape(e.startedAt),
  ].join(','))
  return [header, ...rows].join('\n')
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}
