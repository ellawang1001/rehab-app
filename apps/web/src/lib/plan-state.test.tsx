import React from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { act, cleanup, renderHook, waitFor, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useCreateCheckin, useUpdatePlanStatus } from '@/hooks/usePlanDetail'
import { createCheckin } from './checkins.api'
import { updateRehabPlanStatus } from './rehab-plans.api'
import MyPlansPage from '@/pages/MyPlansPage'
vi.mock('./checkins.api', () => ({ createCheckin: vi.fn(), getPlanCheckins: vi.fn() }))
vi.mock('./user-plans.api', () => ({ getUserPlan: async () => ({ plan: { planType: 'REHAB' } }) }))
vi.mock('./rehab-plans.api', () => ({ updateRehabPlanStatus: vi.fn() }))
vi.mock('./api', () => ({ getAuthToken: () => 'test-token' }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }))
vi.mock('@/hooks/useUserPlans', () => ({ useUserPlans: () => ({ data: [{
  id: 'p1', status: 'ACTIVE', expectedEndDate: '2026-10-17T00:00:00Z', template: { nameEn: 'Shoulder', nameZh: '肩', bodyPart: 'SHOULDER' },
}], isLoading: false }) }))
let backendStatus: string
let client: QueryClient
beforeEach(() => {
  vi.resetAllMocks(); backendStatus = 'ACTIVE'
  client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } } })
  vi.mocked(createCheckin).mockImplementation(async () => { backendStatus = 'COMPLETED'; return {} as any })
  vi.mocked(updateRehabPlanStatus).mockImplementation(async () => { backendStatus = 'COMPLETED'; return {} as any })
})
afterEach(() => { cleanup(); client.clear() })
const keys = [['todayTraining', 'p1'], ['planDetail', 'detail', 'p1'], ['userPlans', 'list', 'all', 'all'], ['checkins', 'today'], ['checkins', 'stats', 'plan', 'p1', 'REHAB']]
const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
it.each(['checkin', 'manual'] as const)('refreshes mounted plan, list and checkin views after %s completion', async mode => {
  const { result } = renderHook(() => {
    const today = useQuery({ queryKey: keys[0], queryFn: async () => backendStatus })
    const detail = useQuery({ queryKey: keys[1], queryFn: async () => backendStatus })
    const list = useQuery({ queryKey: keys[2], queryFn: async () => backendStatus })
    const checkins = useQuery({ queryKey: keys[3], queryFn: async () => backendStatus })
    const stats = useQuery({ queryKey: keys[4], queryFn: async () => backendStatus })
    return { values: [today.data, detail.data, list.data, checkins.data, stats.data], checkin: useCreateCheckin(), manual: useUpdatePlanStatus() }
  }, { wrapper })
  await waitFor(() => expect(result.current.values).toEqual(Array(5).fill('ACTIVE')))
  await act(async () => {
    if (mode === 'checkin') await result.current.checkin.mutateAsync({ planId: 'p1', planType: 'REHAB', scheduledDate: '2026-10-17', status: 'COMPLETED' })
    else await result.current.manual.mutateAsync({ id: 'p1', data: { status: 'COMPLETED' } })
  })
  await waitFor(() => expect(result.current.values).toEqual(Array(5).fill('COMPLETED')))
})
it('keeps the calendar end date in the plan list on an American device', () => {
  render(<MemoryRouter><MyPlansPage /></MemoryRouter>)
  expect(screen.getByText('Ends October 17, 2026')).toBeInTheDocument()
  expect(screen.queryByText('Ends October 16, 2026')).not.toBeInTheDocument()
})
