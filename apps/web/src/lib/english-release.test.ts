import { createElement } from 'react'
import { render, renderHook, waitFor, cleanup, act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('MODE', 'production.overseas')
  vi.stubEnv('VITE_ENGLISH_ONLY', '')
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./api')
  vi.doUnmock('@/hooks/useSurveys')
})

describe('overseas language policy', () => {
  it('ignores Chinese device language and saved language on startup', async () => {
    localStorage.setItem('i18nextLng', 'zh')
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('zh-CN')
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['zh-CN'])
    const { default: i18n } = await import('../i18n')
    expect(i18n.language).toBe('en')
    expect(i18n.t('common.cancel')).toBe('Cancel')
    // Detection/caching is not used by the overseas release.
    expect(localStorage.getItem('i18nextLng')).toBe('zh')
    vi.restoreAllMocks()
  })

  it('does not enable English-only behavior for a China build', async () => {
    vi.stubEnv('MODE', 'production.cn')
    vi.stubEnv('VITE_ENGLISH_ONLY', 'true')
    const { ENGLISH_ONLY } = await import('./language-policy')
    expect(ENGLISH_ONLY).toBe(false)
  })

  it('does not change ordinary builds unless explicitly enabled', async () => {
    vi.stubEnv('MODE', 'production')
    const { ENGLISH_ONLY } = await import('./language-policy')
    expect(ENGLISH_ONLY).toBe(false)
  })

  it('preserves English requirements already stored in legacy single-value fields', async () => {
    const { getSetsReps, getDailyFrequency } = await import('./localization')
    expect(getSetsReps('3 sets x 10 reps', null, 'en')).toBe('3 sets x 10 reps')
    expect(getDailyFrequency('3 times per week', null, 'en')).toBe('3 times per week')
    expect(getSetsReps('3 组 x10 次', null, 'en')).toBe('3 sets x 10 reps')
    expect(getDailyFrequency('每周 3 次', null, 'en')).toBe('3 times/week')
  })

  it('repairs legacy mixed-language dose strings without changing numeric requirements', async () => {
    const { normalizeEnglishDosing, getSetsReps } = await import('./localization')
    expect(normalizeEnglishDosing('hold 几 s')).toBe('hold a few seconds')
    expect(normalizeEnglishDosing('hold 数 s')).toBe('hold a few seconds')
    expect(getSetsReps('多 reps', null, 'en')).toBe('several times')
    expect(getSetsReps(null, '多 reps/day', 'en')).toBe('several times/day')
    expect(normalizeEnglishDosing('3 sets x 10 reps')).toBe('3 sets x 10 reps')
  })

  it('keeps critical instructions explicit when an English field is missing', async () => {
    const { contentFallback, getTemplateName } = await import('./localization')
    expect(getTemplateName({ nameZh: '中文计划' }, 'en')).toBe('Training plan')
    expect(contentFallback(undefined, '中文说明', 'English instructions unavailable.')).toBe('English instructions unavailable.')
    expect(contentFallback('Hold for 5 seconds.', '保持五秒', '')).toBe('Hold for 5 seconds.')
  })
})

describe('English errors preserve machine-readable failure information', () => {
  it('preserves 401 status and raw error while showing English', async () => {
    const { ApiError } = await import('./errors')
    const error = new ApiError(401, '无效的令牌或令牌已过期', '无效的令牌或令牌已过期')
    expect(error.status).toBe(401)
    expect(error.rawMessage).toBe('无效的令牌或令牌已过期')
    expect(error.message).toMatch(/session has expired/)
  })

  it('does not expose unknown Chinese errors or lose English errors', async () => {
    const { displayError } = await import('./errors')
    expect(displayError('中文未知错误')).toBe('Something went wrong. Please try again.')
    expect(displayError('Network unavailable')).toBe('Network unavailable')
    expect(displayError('验证码错误')).toBe('Incorrect verification code.')
  })

  it('preserves business codes in API errors', async () => {
    const { handleApiResponse } = await import('./api-config')
    const response = { ok: false, status: 409, json: async () => ({ error: 'DUPLICATE_REHAB_PLAN', message: '已有相同计划' }) } as Response
    await expect(handleApiResponse(response)).rejects.toMatchObject({
      status: 409,
      errorCode: 'DUPLICATE_REHAB_PLAN',
      rawMessage: 'DUPLICATE_REHAB_PLAN',
      message: 'Something went wrong. Please try again.',
    })
  })

  it('keeps successful response data unchanged', async () => {
    const { handleApiResponse } = await import('./api-config')
    const data = { id: 'plan-1', weeklyFrequency: 3, scheduledDays: [0, 2, 4] }
    const response = { ok: true, json: async () => data } as Response
    expect(await handleApiResponse(response)).toEqual(data)
  })
})

describe('authentication behavior in the English release', () => {
  async function setupAuth() {
    vi.stubGlobal('BroadcastChannel', class { onmessage = null; postMessage() {} close() {} })
    const user = { id: 'user-1', email: 'user@example.com', name: 'Sam', role: 'USER', languagePreference: 'ZH' }
    const api = {
      getMe: vi.fn().mockResolvedValue({ user }),
      getAuthToken: vi.fn().mockReturnValue('test-token'),
      decodeTokenInfo: vi.fn().mockReturnValue(user),
      setAuthToken: vi.fn(),
      logout: vi.fn(),
      login: vi.fn().mockResolvedValue({ user, token: 'new-token' }),
      register: vi.fn().mockResolvedValue({ user, token: 'new-token' }),
    }
    vi.doMock('./api', () => api)
    const { useAuth } = await import('../hooks/useAuth')
    const { default: i18n } = await import('../i18n')
    return { api, useAuth, i18n }
  }

  it('keeps English when restoring or logging into a Chinese-preference account', async () => {
    const { api, useAuth, i18n } = await setupAuth()
    const { result } = renderHook(() => useAuth())
    await waitFor(() => expect(api.getMe).toHaveBeenCalled())
    await act(async () => { await result.current.login({ email: 'user@example.com', password: 'test-only' }) })
    expect(i18n.language).toBe('en')
    expect(result.current.isAuthenticated).toBe(true)
  })

  it('clears an expired session even when its displayed error is English', async () => {
    const { api, useAuth } = await setupAuth()
    const { ApiError } = await import('./errors')
    api.getMe.mockRejectedValue(new ApiError(401, '无效的令牌或令牌已过期', 'Your session has expired.'))
    const { result } = renderHook(() => useAuth())
    await waitFor(() => expect(api.logout).toHaveBeenCalledOnce())
    expect(result.current.isAuthenticated).toBe(false)
  })

  it('does not log the user out on a temporary network failure', async () => {
    const { api, useAuth } = await setupAuth()
    api.getMe.mockRejectedValue(new TypeError('Failed to fetch'))
    const { result } = renderHook(() => useAuth())
    await act(async () => { await Promise.resolve() })
    expect(api.logout).not.toHaveBeenCalled()
    expect(result.current.isAuthenticated).toBe(true)
  })
})

describe('English user-facing forms and descriptions', () => {
  it('renders the complete final survey in English, including SUS questions and placeholders', async () => {
    await import('../i18n')
    vi.doMock('@/hooks/useSurveys', () => ({
      useSurveyStatus: () => ({ data: { hasFinal: false } }),
      useCreateFinalSurvey: () => ({ mutateAsync: vi.fn(), isPending: false }),
    }))
    const { MemoryRouter, Routes, Route } = await import('react-router-dom')
    const { default: FinalSurveyPage } = await import('../pages/FinalSurveyPage')
    const { container, getByText, getByPlaceholderText } = render(createElement(MemoryRouter,
      { initialEntries: ['/recovery-effect/plan-1/final-survey'] },
      createElement(Routes, null, createElement(Route, {
        path: '/recovery-effect/:planId/final-survey', element: createElement(FinalSurveyPage),
      })),
    ))
    expect(getByText(/I found the system unnecessarily complex/)).toBeTruthy()
    expect(getByPlaceholderText('What improvements would you suggest?')).toBeTruthy()
    expect(container.textContent).not.toMatch(/[\u3400-\u9fff]/)
    for (const input of container.querySelectorAll('[placeholder]')) {
      expect(input.getAttribute('placeholder')).not.toMatch(/[\u3400-\u9fff]/)
    }
  })

  it('retains English template descriptions and preserves an explicitly null fallback', async () => {
    const { localizeTemplate, getLocalizedField } = await import('./localization')
    const template = { id: 'plan-1', nameZh: '计划', nameEn: 'Plan', descriptionZh: '中文介绍', descriptionEn: 'English description', isActive: true, rehabType: 'REHAB', createdAt: '' } as const
    expect(localizeTemplate(template, 'en').description).toBe('English description')
    expect(getLocalizedField<string | null>('中文介绍', null, 'en', null)).toBeNull()
  })
})
