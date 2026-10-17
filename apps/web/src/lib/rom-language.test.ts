import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetModules()
})

it.each(['production.overseas', 'production.cn'])('requests the appropriate ROM image language for %s', async mode => {
  vi.stubEnv('MODE', mode)
  vi.stubEnv('VITE_API_URL', 'https://example.test')
  vi.stubEnv('VITE_ENGLISH_ONLY', '')
  const data = { measurements: [], organizedData: [], standardImage: null }
  const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data }) })
  vi.stubGlobal('fetch', fetchMock)
  const { getRomCompareData } = await import('./rom-measurements.api')
  expect(await getRomCompareData('plan-1')).toEqual(data)
  const url = new URL(fetchMock.mock.calls[0][0])
  expect(url.searchParams.get('language')).toBe(mode === 'production.overseas' ? 'en' : null)
  expect(url.searchParams.get('userPlanId')).toBe('plan-1')
})
