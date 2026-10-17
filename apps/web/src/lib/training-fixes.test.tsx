import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import RomInputPage from '../pages/RomInputPage'
import AICoachPage from '../pages/AICoachPage'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { PoseMonitorModal } from '../pages/plan-detail/components/PoseMonitorModal'
import AllTrainingView from '../pages/plan-detail/components/AllTrainingView'
import { saveAiCoachSession, getAiCoachConfig, getAiCoachExercises } from './ai-coach.api'
import { getCameraStream } from './camera-manager'
import { toLocalDateStr, parseLocalDate } from './timezone'

vi.mock('./ai-coach.api', () => ({ getAiCoachConfig: vi.fn(), getAiCoachExercises: vi.fn(), saveAiCoachSession: vi.fn() }))
vi.mock('./camera-manager', () => ({ getCameraStream: vi.fn(), stopGlobalStream: vi.fn() }))
const geometry = vi.hoisted(() => ({ angle: 90, onResults: null as any }))
vi.mock('./ai-coach.utils', async importOriginal => ({
  ...await importOriginal<any>(), calculateAngle: () => geometry.angle, drawSkeleton: () => {}, drawAngleHighlight: () => {}, speak: () => {},
}))
const poseSend = vi.hoisted(() => vi.fn())
const poseInitialize = vi.hoisted(() => vi.fn())
const poseClose = vi.hoisted(() => vi.fn())
vi.mock('./mediapipe-loader', () => ({ loadMediaPipePose: async () => class {
  onResults(callback: any) { geometry.onResults = callback } async initialize() { return poseInitialize() } setOptions() {} async send(...args: unknown[]) { return poseSend(...args) } close() { poseClose() }
} }))
vi.mock('@/components/LottieBox', () => ({ default: () => null }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }))
vi.mock('@/hooks/useUserPlans', () => ({ useUserPlans: () => ({ data: [{ id: 'p1', template: { nameZh: '肩部训练', nameEn: 'Shoulder training' } }], isLoading: false }) }))
vi.mock('@/hooks/useRomMeasurements', () => ({
  useRomWeeks: () => ({ data: undefined }),
  useRomMeasurements: () => ({ data: undefined, refetch: vi.fn() }),
  useBatchUpsertRomMeasurements: () => ({ mutateAsync: vi.fn() }),
}))
vi.mock('@/components/ui/Select', () => {
  const Box = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>
  return { Select: Box, SelectContent: Box, SelectItem: Box, SelectTrigger: Box, SelectValue: Box }
})
beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(getAiCoachConfig).mockResolvedValue({ config: { standardAngle: [], angleConfig: [] } } as any)
  vi.mocked(getCameraStream).mockResolvedValue({ getTracks: () => [] } as any)
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1))
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })
it('keeps AI results on failure, allows retry, and prevents concurrent saves', async () => {
  const onClose = vi.fn()
  const { container } = render(<PoseMonitorModal exerciseName="Test" aiCoachConfigId="c1" onClose={onClose} t={k => k} i18n={{ language: 'en' }} />)
  await screen.findByText('End')
  await waitFor(() => expect(container.querySelector('video')!.onloadedmetadata).toBeTruthy())
  await act(async () => { fireEvent.loadedMetadata(container.querySelector('video')!) })
  fireEvent.click(screen.getByText('End'))
  vi.mocked(saveAiCoachSession).mockRejectedValueOnce(new Error('Server unavailable'))
  fireEvent.click(screen.getByText('planDetail.save'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable')
  expect(onClose).not.toHaveBeenCalled()
  expect(screen.getByText('planDetail.save')).toBeEnabled()
  let resolve!: (value: any) => void
  vi.mocked(saveAiCoachSession).mockImplementationOnce(() => new Promise(r => { resolve = r }))
  fireEvent.click(screen.getByText('planDetail.save'))
  fireEvent.click(screen.getByText('planDetail.save'))
  expect(saveAiCoachSession).toHaveBeenCalledTimes(2)
  expect(screen.getByText('planDetail.save')).toBeDisabled()
  await act(async () => { resolve({ session: { id: 's1' } }) })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(screen.getByText('planDetail.save')).toBeDisabled()
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), { timeout: 1500 })
  const [first, retry] = vi.mocked(saveAiCoachSession).mock.calls
  expect(retry[0].startTime).toBe(first[0].startTime)
  expect(retry[0].totalReps).toBe(first[0].totalReps)
})
it('round-trips calendar dates without UTC shifts', () => {
  for (const date of ['2026-03-08', '2026-11-01', '2026-12-31']) {
    expect(toLocalDateStr(parseLocalDate(date))).toBe(date)
  }
  expect(toLocalDateStr(new Date(2026, 9, 17, 23, 30))).toBe('2026-10-17')
  expect(toLocalDateStr(new Date(2026, 9, 17, 0, 30))).toBe('2026-10-17')
})
it('shows the selected calendar weekday and marks today correctly', () => {
  vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 9, 17, 23, 30))
  render(<AllTrainingView plan={{}} trainingDays={[{ week: 1, day: 0, date: '2026-10-17', exercises: [], sessionNumber: 1 }]} selectedDayIndex={0} onSelectDay={() => {}} checkinStatus={{}} t={k => k} i18n={{ language: 'en' }} />)
  expect(screen.getByText('Sa')).toBeInTheDocument()
  expect(screen.getByText('10/17')).toBeInTheDocument()
  expect(document.querySelector('.bg-blue-500')).toBeInTheDocument()
})

it('uses the English plan name in the ROM plan selector', () => {
  render(<MemoryRouter><RomInputPage /></MemoryRouter>)
  expect(screen.getByText('Shoulder training')).toBeInTheDocument()
  expect(screen.queryByText('肩部训练')).not.toBeInTheDocument()
})

it('saves zero compensations when a session ends without detecting any', async () => {
  vi.mocked(getAiCoachExercises).mockResolvedValue({ exercises: { KNEE: [{ id: 'c1', exerciseNameEn: 'Knee test', exerciseNameZh: '测试', bodyPart: 'KNEE' }] } } as any)
  vi.mocked(getAiCoachConfig).mockResolvedValue({ config: { exerciseNameEn: 'Knee test', bodyPart: 'KNEE', angleConfig: [], standardAngle: [], compensationConfig: [], repDetectionConfig: {} } } as any)
  vi.mocked(saveAiCoachSession).mockResolvedValue({ session: { id: 's1' } } as any)
  vi.spyOn(window, 'alert').mockImplementation(() => {})
  render(<MemoryRouter><AICoachPage /></MemoryRouter>)
  fireEvent.click(await screen.findByText('Knee test'))
  fireEvent.click(screen.getByRole('button', { name: 'Start Training' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
  fireEvent.click(await screen.findByRole('button', { name: 'End' }))
  expect(screen.getByText('Compensations').parentElement).toHaveTextContent('Compensations0')
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(saveAiCoachSession).toHaveBeenCalledWith(expect.objectContaining({ compensationEvents: 0, totalSets: 0, weekNumber: 1 })))
})

it('resumes AI inference after pausing and stops scheduling after ending', async () => {
  vi.mocked(getAiCoachExercises).mockResolvedValue({ exercises: { KNEE: [{ id: 'c1', exerciseNameEn: 'Knee test', bodyPart: 'KNEE' }] } } as any)
  vi.mocked(getAiCoachConfig).mockResolvedValue({ config: { exerciseNameEn: 'Knee test', bodyPart: 'KNEE', angleConfig: [], standardAngle: [], compensationConfig: [], repDetectionConfig: {} } } as any)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn() } as any)
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4)
  const frames = new Map<number, FrameRequestCallback>()
  let nextFrame = 0
  vi.stubGlobal('requestAnimationFrame', vi.fn((callback: FrameRequestCallback) => {
    frames.set(++nextFrame, callback)
    return nextFrame
  }))
  vi.stubGlobal('cancelAnimationFrame', vi.fn((id: number) => frames.delete(id)))
  const step = async () => {
    const [id, callback] = [...frames.entries()][0]
    frames.delete(id)
    await act(async () => { await callback(0) })
  }
  const { container } = render(<MemoryRouter><AICoachPage /></MemoryRouter>)
  fireEvent.click(await screen.findByText('Knee test'))
  fireEvent.click(screen.getByRole('button', { name: 'Start Training' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
  await waitFor(() => expect(container.querySelector('video')!.onloadedmetadata).toBeTruthy())
  await act(async () => { fireEvent.loadedMetadata(container.querySelector('video')!) })
  await waitFor(() => expect(frames.size).toBe(1))
  const initialSends = poseSend.mock.calls.length
  expect(initialSends).toBeGreaterThan(0)
  for (let i = 0; i < 2; i++) {
    fireEvent.click(screen.getByRole('button', { name: /Pause/ }))
    const beforePause = poseSend.mock.calls.length
    await step()
    await step()
    expect(poseSend).toHaveBeenCalledTimes(beforePause)
    expect(frames.size).toBe(1)
    fireEvent.click(screen.getByRole('button', { name: /Resume/ }))
    await step()
    expect(poseSend).toHaveBeenCalledTimes(beforePause + 1)
    expect(frames.size).toBe(1)
  }
  // Ending while a frame is in flight must not restart the loop when it resolves.
  let finishSend!: () => void
  poseSend.mockImplementationOnce(() => new Promise<void>(resolve => { finishSend = resolve }))
  const [id, callback] = [...frames.entries()][0]
  frames.delete(id)
  let pendingFrame: unknown
  act(() => { pendingFrame = callback(0) })
  fireEvent.click(screen.getByRole('button', { name: 'End' }))
  await act(async () => { finishSend(); await pendingFrame })
  expect(frames.size).toBe(0)
})

it('shows AI configuration failure, permits retry, and always permits closing', async () => {
  vi.mocked(getAiCoachConfig).mockRejectedValueOnce(new Error('Offline'))
  const onClose = vi.fn()
  render(<PoseMonitorModal exerciseName="Test" aiCoachConfigId="c1" onClose={onClose} t={k => k} i18n={{ language: 'en' }} />)
  expect(screen.getByRole('button', { name: 'Close' })).toBeEnabled()
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load AI configuration')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await screen.findByText('End')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(onClose).toHaveBeenCalledTimes(1)
})
it('shows camera permission failure in AI mode and retries the camera', async () => {
  vi.mocked(getCameraStream).mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'))
  render(<PoseMonitorModal exerciseName="Test" aiCoachConfigId="c1" onClose={() => {}} t={k => k} i18n={{ language: 'en' }} />)
  expect(await screen.findByRole('alert')).toHaveTextContent('planDetail.cameraDenied')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(getCameraStream).toHaveBeenCalledTimes(2))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
it.each(['modal', 'page'])('closes a late AI model after leaving the %s', async (entry) => {
  let finishInitialize!: () => void
  poseInitialize.mockImplementationOnce(() => new Promise<void>(resolve => { finishInitialize = resolve }))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn() } as any)
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4)
  vi.mocked(getAiCoachExercises).mockResolvedValue({ exercises: { KNEE: [{ id: 'c1', exerciseNameEn: 'Knee test', bodyPart: 'KNEE' }] } } as any)
  const view = entry === 'modal'
    ? render(<PoseMonitorModal exerciseName="Test" aiCoachConfigId="c1" onClose={() => {}} t={k => k} i18n={{ language: 'en' }} />)
    : render(<MemoryRouter><AICoachPage /></MemoryRouter>)
  if (entry === 'page') {
    fireEvent.click(await screen.findByText('Knee test'))
    fireEvent.click(screen.getByRole('button', { name: 'Start Training' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
  }
  await waitFor(() => expect(view.container.querySelector('video')!.onloadedmetadata).toBeTruthy())
  await act(async () => { fireEvent.loadedMetadata(view.container.querySelector('video')!) })
  await waitFor(() => expect(poseInitialize).toHaveBeenCalledTimes(1))
  view.unmount()
  await act(async () => { finishInitialize() })
  expect(poseClose).toHaveBeenCalledTimes(1)
  expect(poseSend).not.toHaveBeenCalled()
  expect(requestAnimationFrame).not.toHaveBeenCalled()
})

it('shows AI initialization failure and starts successfully after retry', async () => {
  poseInitialize.mockRejectedValueOnce(new Error('Model unavailable'))
  const view = render(<PoseMonitorModal exerciseName="Test" aiCoachConfigId="c1" onClose={() => {}} t={k => k} i18n={{ language: 'en' }} />)
  await waitFor(() => expect(view.container.querySelector('video')!.onloadedmetadata).toBeTruthy())
  await act(async () => { fireEvent.loadedMetadata(view.container.querySelector('video')!) })
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to start AI detection')
  expect(poseClose).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(getCameraStream).toHaveBeenCalledTimes(2))
  await act(async () => { fireEvent.loadedMetadata(view.container.querySelector('video')!) })
  await waitFor(() => expect(poseSend).toHaveBeenCalled())
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

async function openCoach() {
  vi.mocked(getAiCoachExercises).mockResolvedValue({ exercises: { KNEE: [
    { id: 'A', exerciseNameEn: 'Exercise A', bodyPart: 'KNEE' },
    { id: 'B', exerciseNameEn: 'Exercise B', bodyPart: 'KNEE' },
  ] } } as any)
  const view = render(<MemoryRouter><AICoachPage /></MemoryRouter>)
  await screen.findByText('Exercise A')
  return view
}
it('ignores a late configuration response for a previously selected exercise', async () => {
  let resolveA!: (value: any) => void
  vi.mocked(getAiCoachConfig).mockImplementation(({ configId }) => configId === 'A'
    ? new Promise(resolve => { resolveA = resolve })
    : Promise.resolve({ config: { configId: 'B', exerciseNameEn: 'Config B', angleConfig: [], standardAngle: [] } } as any))
  await openCoach()
  fireEvent.click(screen.getByText('Exercise A'))
  fireEvent.click(screen.getByRole('button', { name: 'Start Training' }))
  fireEvent.click(screen.getByText('Exercise B'))
  fireEvent.click(screen.getByRole('button', { name: 'Start Training' }))
  await screen.findByText('Config B')
  await act(async () => { resolveA({ config: { configId: 'A', exerciseNameEn: 'Config A', angleConfig: [], standardAngle: [] } }) })
  expect(screen.getByText('Config B')).toBeInTheDocument()
  expect(screen.queryByText('Config A')).not.toBeInTheDocument()
})
it('shows standalone model failure and retries without counting failed startup time', async () => {
  poseInitialize.mockRejectedValueOnce(new Error('Failed'))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect: vi.fn() } as any)
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4)
  const view = await openCoach()
  fireEvent.click(screen.getByText('Exercise A'))
  fireEvent.click(screen.getByRole('button', { name: 'Start Training' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
  await waitFor(() => expect(view.container.querySelector('video')!.onloadedmetadata).toBeTruthy())
  await act(async () => { fireEvent.loadedMetadata(view.container.querySelector('video')!) })
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to start AI detection')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  await waitFor(() => expect(poseSend).toHaveBeenCalled())
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
it('does not close another modal when an old save finishes after unmount', async () => {
  let finish!: (value: any) => void
  vi.mocked(saveAiCoachSession).mockImplementation(() => new Promise(resolve => { finish = resolve }))
  const closeOld = vi.fn()
  const view = render(<PoseMonitorModal exerciseName="Test" aiCoachConfigId="c1" weekNumber={4} onClose={closeOld} t={k => k} i18n={{ language: 'en' }} />)
  await screen.findByText('End')
  await waitFor(() => expect(view.container.querySelector('video')!.onloadedmetadata).toBeTruthy())
  await act(async () => { fireEvent.loadedMetadata(view.container.querySelector('video')!) })
  fireEvent.click(screen.getByText('End'))
  fireEvent.click(screen.getByText('planDetail.save'))
  expect(screen.getByText('planDetail.resultClose')).toBeDisabled()
  expect(saveAiCoachSession).toHaveBeenCalledWith(expect.objectContaining({ weekNumber: 4, totalSets: 0 }))
  view.unmount()
  vi.useFakeTimers()
  await act(async () => { finish({}); await Promise.resolve() })
  await act(async () => { vi.runAllTimers() })
  expect(closeOld).not.toHaveBeenCalled()
})

it.each(['page', 'modal'])('does not score paused seconds as a held pose in the %s', async entry => {
  let clock = 1000
  vi.spyOn(Date, 'now').mockImplementation(() => clock)
  const context = new Proxy({}, { get: (_obj, name) => name === 'measureText' ? () => ({ width: 10 }) : () => {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as any)
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(4)
  vi.spyOn(window, 'alert').mockImplementation(() => {})
  vi.mocked(getAiCoachConfig).mockResolvedValue({ config: {
    configId: 'c1', exerciseNameEn: 'Knee test', bodyPart: 'KNEE',
    angleConfig: [{ side: 'left', landmarks: ['leftHip', 'leftKnee', 'leftAnkle'] }],
    standardAngle: [{ targetAngle: 90, tolerance: 10 }], tempoConfig: { phaseHold: 5 },
    compensationConfig: [], repDetectionConfig: {},
  } } as any)
  vi.mocked(saveAiCoachSession).mockResolvedValue({ session: {} } as any)
  const view = entry === 'page' ? await openCoach() : render(<PoseMonitorModal exerciseName="Test" aiCoachConfigId="c1" onClose={() => {}} t={k => k} i18n={{ language: 'en' }} />)
  if (entry === 'page') {
    fireEvent.click(screen.getByText('Exercise A'))
    fireEvent.click(screen.getByRole('button', { name: 'Start Training' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
  }
  await waitFor(() => expect(view.container.querySelector('video')!.onloadedmetadata).toBeTruthy())
  await act(async () => { fireEvent.loadedMetadata(view.container.querySelector('video')!) })
  await waitFor(() => expect(poseSend).toHaveBeenCalled())
  const results = { poseLandmarks: Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 })) }
  geometry.angle = 90
  await act(async () => { await geometry.onResults(results) })
  clock += 500
  await act(async () => { await geometry.onResults(results) })
  fireEvent.click(screen.getByRole('button', { name: /Pause/ }))
  clock += 10000
  fireEvent.click(screen.getByRole('button', { name: /Resume/ }))
  await act(async () => { await geometry.onResults(results) })
  geometry.angle = 60
  for (let i = 0; i < 25; i++) {
    clock += 20
    await act(async () => { await geometry.onResults(results) })
  }
  fireEvent.click(screen.getByRole('button', { name: 'End' }))
  fireEvent.click(screen.getByRole('button', { name: entry === 'page' ? 'Save' : 'planDetail.save' }))
  await waitFor(() => expect(saveAiCoachSession).toHaveBeenCalled())
  expect(vi.mocked(saveAiCoachSession).mock.calls[0][0]).toMatchObject({ totalReps: 1, avgScore: 0 })
})
it('retries a failed standalone exercise list', async () => {
  vi.mocked(getAiCoachExercises).mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ exercises: { KNEE: [{ id: 'A', exerciseNameEn: 'Exercise A', bodyPart: 'KNEE' }] } } as any)
  render(<MemoryRouter><AICoachPage /></MemoryRouter>)
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load exercises')
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('Exercise A')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
it('does not alert or navigate after leaving a standalone save in flight', async () => {
  let finish!: (value: any) => void
  vi.mocked(saveAiCoachSession).mockImplementation(() => new Promise(resolve => { finish = resolve }))
  const alert = vi.spyOn(window, 'alert').mockImplementation(() => {})
  const view = await openCoach()
  fireEvent.click(screen.getByText('Exercise A'))
  fireEvent.click(screen.getByRole('button', { name: 'Start Training' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Start' }))
  fireEvent.click(await screen.findByRole('button', { name: 'End' }))
  fireEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled()
  view.unmount()
  await act(async () => { finish({}) })
  expect(alert).not.toHaveBeenCalled()
})
