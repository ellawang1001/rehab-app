import { afterEach, expect, it, vi } from 'vitest'
import { getCameraStream, stopGlobalStream, peekCameraStream } from './camera-manager'

afterEach(() => { stopGlobalStream(); vi.unstubAllGlobals() })
it('stops a camera stream that arrives after exit without replacing a newer stream', async () => {
  let resolveOld!: (value: MediaStream) => void
  const oldStop = vi.fn(), newStop = vi.fn()
  const oldStream = { active: true, getTracks: () => [{ stop: oldStop }] } as unknown as MediaStream
  const newStream = { active: true, getTracks: () => [{ stop: newStop }] } as unknown as MediaStream
  const getUserMedia = vi.fn().mockImplementationOnce(() => new Promise<MediaStream>(r => { resolveOld = r })).mockResolvedValueOnce(newStream)
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  const oldRequest = getCameraStream().catch(error => error)
  stopGlobalStream()
  expect(await getCameraStream()).toBe(newStream)
  resolveOld(oldStream)
  expect(await oldRequest).toMatchObject({ name: 'AbortError' })
  expect(oldStop).toHaveBeenCalledTimes(1)
  expect(newStop).not.toHaveBeenCalled()
  expect(peekCameraStream()).toBe(newStream)
})
it('shares concurrent requests and allows a retry after permission failure', async () => {
  const getUserMedia = vi.fn().mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError')).mockResolvedValue({ active: true, getTracks: () => [] })
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  const results = await Promise.allSettled([getCameraStream(), getCameraStream()])
  expect(results.every(result => result.status === 'rejected')).toBe(true)
  expect(getUserMedia).toHaveBeenCalledTimes(1)
  await getCameraStream()
  expect(getUserMedia).toHaveBeenCalledTimes(2)
})
