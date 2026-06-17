import { Dumbbell, ClipboardList, CalendarCheck, User } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavTab {
  key: string
  /** i18n key for the tab label */
  labelKey: string
  icon: LucideIcon
  path: string
  /** route prefixes that should highlight this tab (longest match wins) */
  matchPrefixes: string[]
}

/** The 4 bottom-tab destinations. Single source of truth for mobile + desktop nav. */
export const NAV_TABS: NavTab[] = [
  {
    key: 'library',
    labelKey: 'nav.tabExercises',
    icon: Dumbbell,
    path: '/library',
    matchPrefixes: ['/library'],
  },
  {
    key: 'plans',
    labelKey: 'nav.tabPlans',
    icon: ClipboardList,
    path: '/plans',
    matchPrefixes: ['/plans'],
  },
  {
    key: 'checkins',
    labelKey: 'nav.tabCheckins',
    icon: CalendarCheck,
    path: '/checkins',
    matchPrefixes: ['/checkins'],
  },
  {
    key: 'profile',
    labelKey: 'nav.tabProfile',
    icon: User,
    path: '/profile',
    // pages reached from the 我的 hub highlight this tab.
    // longer prefixes (e.g. /checkins/stats) win over the checkins tab's /checkins.
    matchPrefixes: [
      '/profile',
      '/body-measurements',
      '/my-plans',
      '/progress',
      '/recovery-effect',
      '/notifications',
      '/ai-coach',
      '/checkins/stats',
      '/checkins/history',
    ],
  },
]

/** Returns the key of the tab whose matchPrefix best (longest) matches the pathname. */
export function activeTabKey(pathname: string): string | null {
  let best: string | null = null
  let bestLen = -1
  for (const tab of NAV_TABS) {
    for (const p of tab.matchPrefixes) {
      if (pathname === p || pathname.startsWith(p + '/')) {
        if (p.length > bestLen) {
          best = tab.key
          bestLen = p.length
        }
      }
    }
  }
  return best
}
