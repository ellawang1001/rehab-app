import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  delete (window as any).Pose
  document.querySelectorAll('script[src="/mediapipe/pose/pose.js"]').forEach(s => s.remove())
  vi.resetModules()
})

it.each(['load', 'error'])('retries after a failed script %s and shares concurrent loads', async event => {
  const { loadMediaPipePose } = await import('./mediapipe-loader')
  const first = loadMediaPipePose()
  expect(loadMediaPipePose()).toBe(first)
  const failedScript = document.querySelector('script[src="/mediapipe/pose/pose.js"]')!
  const rejected = expect(first).rejects.toThrow()
  failedScript.dispatchEvent(new Event(event))
  await rejected
  expect(failedScript.isConnected).toBe(false)

  const retry = loadMediaPipePose()
  expect(retry).not.toBe(first)
  const nextScript = document.querySelector('script[src="/mediapipe/pose/pose.js"]')!
  expect(nextScript).not.toBe(failedScript)
  const Pose = vi.fn()
  ;(window as any).Pose = Pose
  nextScript.dispatchEvent(new Event('load'))
  await expect(retry).resolves.toBe(Pose)
  await expect(loadMediaPipePose()).resolves.toBe(Pose)
})
