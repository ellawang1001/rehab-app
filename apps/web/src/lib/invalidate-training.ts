import type { QueryClient } from '@tanstack/react-query'

/** Mutations can complete a plan: refresh every view of that plan and its check-ins. */
export async function invalidateTraining(queryClient: QueryClient, planId?: string) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: planId ? ['todayTraining', planId] : ['todayTraining'] }),
    queryClient.invalidateQueries({ queryKey: planId ? ['planDetail', 'detail', planId] : ['planDetail'] }),
    queryClient.invalidateQueries({ queryKey: ['userPlans'] }),
    queryClient.invalidateQueries({ queryKey: ['checkins'] }),
  ])
}
