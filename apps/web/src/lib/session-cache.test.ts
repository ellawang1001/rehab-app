import { afterEach, expect, it } from 'vitest'
import { queryClient } from './query-client'
import { logout, setAuthToken } from './api'
afterEach(() => { queryClient.clear(); localStorage.clear() })
it('clears private memory and disk data before switching accounts', async () => {
  setAuthToken('A')
  queryClient.setQueryData(['userPlans', 'list', 'all', 'all'], { plans: ['A'] })
  localStorage.setItem('rehab-app-query-cache', 'old data')
  setAuthToken('B')
  expect(queryClient.getQueryCache().getAll()).toHaveLength(0)
  expect(localStorage.getItem('rehab-app-query-cache')).toBeNull()
  expect(await queryClient.fetchQuery({ queryKey: ['userPlans', 'list', 'all', 'all'], queryFn: async () => ({ plans: ['B'] }) })).toEqual({ plans: ['B'] })
})
it('logout cancels a late query so it cannot repopulate the next account cache', async () => {
  let resolve!: (value: string) => void
  const pending = queryClient.fetchQuery({ queryKey: ['user'], queryFn: () => new Promise<string>(r => { resolve = r }) }).catch(() => null)
  logout()
  setAuthToken('B')
  resolve('A')
  await pending
  expect(queryClient.getQueryData(['user'])).toBeUndefined()
})
