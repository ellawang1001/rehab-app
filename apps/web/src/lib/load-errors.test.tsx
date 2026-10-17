import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import MyPlansPage from '../pages/MyPlansPage'
import CheckinsPage from '../pages/CheckinsPage'
import CheckinStatsPage from '../pages/CheckinStatsPage'
const state = vi.hoisted(() => ({ refetch: vi.fn(), failPlans: true, plans: [{ id: 'p1', status: 'ACTIVE', planType: 'REHAB', template: { nameEn: 'Plan' } }] }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }))
vi.mock('@/lib/api', () => ({ getAuthToken: () => 'token' }))
vi.mock('@/hooks/useUserPlans', () => ({ useUserPlans: () => ({ data: state.failPlans ? undefined : state.plans, isLoading: false, error: state.failPlans ? new Error('Offline') : null, refetch: state.refetch }) }))
vi.mock('@/hooks/useCheckins', () => ({ useTodayCheckinsAll: () => ({ error: new Error('Offline'), isLoading: false, refetch: state.refetch }), useCheckinStatsByPlan: () => ({ error: new Error('Offline'), isLoading: false, refetch: state.refetch }) }))
beforeEach(() => { vi.clearAllMocks(); state.failPlans = true })
afterEach(cleanup)
it.each([['plans', MyPlansPage], ['checkins', CheckinsPage], ['stats', CheckinStatsPage]] as const)('shows a retryable error instead of empty success for %s', (_name, Page) => {
  if (Page === CheckinStatsPage) state.failPlans = false
  render(<MemoryRouter><Page /></MemoryRouter>)
  expect(screen.getByRole('alert')).toHaveTextContent('Unable to load data')
  expect(screen.queryByText('No plans yet')).not.toBeInTheDocument()
  expect(screen.queryByText('checkins.allCompleted')).not.toBeInTheDocument()
  expect(screen.queryByText('0%')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(state.refetch).toHaveBeenCalledTimes(1)
})
