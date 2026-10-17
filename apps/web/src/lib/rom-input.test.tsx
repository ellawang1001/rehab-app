import React from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RecoveryEffectPage from '../pages/RecoveryEffectPage'
import RomInputPage from '../pages/RomInputPage'
const state = vi.hoisted(() => ({
  measurements: [] as { item: string; value: number; notes?: string }[],
  save: vi.fn(), toast: vi.fn(), refetch: vi.fn(),
  plans: [{ id: 'p1', startDate: '2026-10-17', template: { nameEn: 'Shoulder training', bodyPart: 'SHOULDER' } }],
}))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }) }))
vi.mock('@/hooks/useUserPlans', () => ({ useUserPlans: () => ({ data: state.plans }) }))
vi.mock('@/hooks/useRecoveryLevels', () => ({ useRecoveryOverview: () => ({ data: {} }) }))
vi.mock('@/hooks/useRomMeasurements', () => ({
  useRomWeeks: () => ({ data: undefined }),
  useRomMeasurements: (filters: any) => ({ data: filters?.bodyPart ? state.measurements : undefined, refetch: state.refetch }),
  useBatchUpsertRomMeasurements: () => ({ mutateAsync: state.save, isPending: false }),
}))
// Excluded features are not loaded or exercised by this ROM-only suite.
vi.mock('@/components/BaselineSurveyContent', () => ({ default: () => null }))
vi.mock('@/components/FinalSurveyContent', () => ({ default: () => null }))
vi.mock('../pages/RomComparePage', () => ({ default: () => null }))
vi.mock('@/components/ui/Toast', () => ({ useToast: () => ({ showToast: state.toast, ToastComponent: null }) }))
vi.mock('@/components/ui/Select', () => ({
  Select: ({ children, value, onValueChange, disabled }: any) => <select value={value} onChange={e => onValueChange(e.target.value)} disabled={disabled}><option value="" />{children}</select>,
  SelectTrigger: () => null, SelectValue: () => null,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
}))
beforeEach(() => {
  vi.clearAllMocks()
  state.measurements = [{ item: '\u524d\u5c48', value: 90, notes: 'Existing note' }]
  state.save.mockResolvedValue({})
})
afterEach(cleanup)
for (const page of ['overview', 'standalone'] as const) {
  describe(`ROM ${page}`, () => {
    const count = page === 'overview' ? 3 : 4
    const open = async () => {
      render(<MemoryRouter initialEntries={['/rom/p1']}><Routes><Route path="/rom/:planId" element={page === 'overview' ? <RecoveryEffectPage /> : <RomInputPage />} /></Routes></MemoryRouter>)
      const selects = screen.getAllByRole('combobox') as HTMLSelectElement[]
      const week = selects.find(select => Array.from(select.options).some(option => option.value === '1'))!
      fireEvent.change(week, { target: { value: '1' } })
      if (page === 'standalone') {
        const part = selects.find(select => Array.from(select.options).some(option => option.value === 'SHOULDER'))!
        fireEvent.change(part, { target: { value: 'SHOULDER' } })
      }
      await waitFor(() => expect(screen.getAllByRole('spinbutton')).toHaveLength(count))
      return screen.getAllByRole('spinbutton') as HTMLInputElement[]
    }
    it('keeps missing default fields and existing notes after partial saving', async () => {
      const inputs = await open()
      expect(inputs[0]).toHaveValue(90)
      expect(inputs[1]).toHaveValue(null)
      expect(screen.getByDisplayValue('Existing note')).toBeInTheDocument()
      fireEvent.change(inputs[1], { target: { value: '45' } })
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }))
      await waitFor(() => expect(state.save).toHaveBeenCalled())
      expect(state.save.mock.calls[0][0].measurements.map((m: any) => m.value)).toEqual([90, 45])
    })
    it('updates an existing value to zero and restores it on reopening', async () => {
      const inputs = await open()
      fireEvent.change(inputs[0], { target: { value: '0' } })
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }))
      await waitFor(() => expect(state.save).toHaveBeenCalled())
      const saved = state.save.mock.calls[0][0].measurements
      expect(saved).toEqual([{ item: '\u524d\u5c48', value: 0, notes: 'Existing note' }])
      cleanup()
      state.measurements = saved
      expect((await open())[0]).toHaveValue(0)
    })
    it.each(['-1', '181'])('rejects invalid value %s instead of silently saving other fields', async value => {
      const inputs = await open()
      fireEvent.change(inputs[1], { target: { value } })
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }))
      expect(state.save).not.toHaveBeenCalled()
      expect(state.toast).toHaveBeenCalledWith('rom.enterValidValue', 'error')
    })
    it('does not convert an entirely blank form to zeros', async () => {
      state.measurements = []
      await open()
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }))
      expect(state.save).not.toHaveBeenCalled()
      expect(state.toast).toHaveBeenCalledWith('rom.enterValidValue', 'error')
    })
  })
}
