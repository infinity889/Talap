import type { NavTab, UiLocale, UserGoal, UserPlanPreferences, UserProfile, UserRole } from '../types/talap'

export const PROFILE_STORAGE_KEY = 'talap.profile.v1'

const VALID_ROLES: ReadonlySet<string> = new Set(['methodologist', 'instructor', 'analyst', 'student'])
const VALID_GOALS: ReadonlySet<string> = new Set(['close-gap', 'update-module', 'stand-defense'])

export const DEFAULT_TAB_BY_ROLE: Record<UserRole, NavTab> = {
  methodologist: 'gaps',
  instructor: 'stand-tasks',
  analyst: 'demand',
  student: 'student-plan'
}

export const ROLE_BY_TAB: Record<NavTab, UserRole> = {
  gaps: 'methodologist',
  'curriculum-edit': 'methodologist',
  'stand-tasks': 'instructor',
  demand: 'analyst',
  sources: 'analyst',
  'student-plan': 'student',
  'student-learning': 'student'
}

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && VALID_ROLES.has(value)
}

function isPlan(value: unknown): value is import('./workflow').SavedPlan {
  if (!value || typeof value !== 'object') return false
  const p = value as Record<string, unknown>
  return typeof p.moduleId === 'string' && typeof p.goal === 'string' && VALID_GOALS.has(p.goal)
    && typeof p.target === 'string' && typeof p.snapshotKey === 'string'
    && (p.concept === null || typeof p.concept === 'string')
    && (p.mode === undefined || ['automatic','manual','defense'].includes(String(p.mode)))
    && Array.isArray(p.done) && p.done.every(s => typeof s === 'string')
}

export function loadStoredProfile(): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const candidate = parsed as Record<string, unknown>
    if (!isUserRole(candidate.role)) return null
    if (typeof candidate.name !== 'string' || !candidate.name.trim()) return null
    const organization =
      typeof candidate.organization === 'string' && candidate.organization.trim()
        ? candidate.organization.trim()
        : undefined
    const rawPlan =
      candidate.plan && typeof candidate.plan === 'object'
        ? (candidate.plan as Record<string, unknown>)
        : null
    const plan: UserPlanPreferences | undefined =
      rawPlan &&
      typeof rawPlan.moduleId === 'string' &&
      rawPlan.moduleId.trim() &&
      typeof rawPlan.goal === 'string' &&
      VALID_GOALS.has(rawPlan.goal)
        ? { moduleId: rawPlan.moduleId.trim(), goal: rawPlan.goal as UserGoal }
        : undefined
    const plans: NonNullable<UserProfile['plans']> = {}
    const saved = candidate.version === 2 && candidate.plans && typeof candidate.plans === 'object'
      ? candidate.plans as Record<string, unknown> : {}
    for (const role of ['methodologist','instructor'] as const) {
      const entry = saved[role]
      if (isPlan(entry)) plans[role] = entry
    }
    const current = plans[candidate.role]
    return {
      plans,
      needsReview: Boolean(saved[candidate.role] && !current) || Boolean(candidate.version !== 2 && candidate.plan),
      role: candidate.role,
      name: candidate.name.trim(),
      organization,
      isDemo: candidate.isDemo === true,
      onboardingCompleted:
        typeof candidate.onboardingCompleted === 'boolean'
          ? candidate.onboardingCompleted
          : undefined,
      plan: current ? {moduleId: current.moduleId, goal: current.goal} : plan,
      createdAt:
        typeof candidate.createdAt === 'string' && candidate.createdAt
          ? candidate.createdAt
          : new Date().toISOString()
    }
  } catch {
    return null
  }
}

export function saveStoredProfile(profile: UserProfile): boolean {
  if (profile.isDemo) return true
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify({...profile, version: 2}))
    return true
  } catch {
    return false
  }
}

export function clearStoredProfile(): boolean {
  try {
    window.localStorage.removeItem(PROFILE_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

export function createDemoProfile(role: UserRole, locale: UiLocale): UserProfile {
  const names: Record<UiLocale, Record<UserRole, string>> = {
    ru: {
      methodologist: 'Методист (демо)',
      instructor: 'Преподаватель (демо)',
      analyst: 'Аналитик (демо)',
      student: 'Студент (демо)'
    },
    kk: {
      methodologist: 'Әдіскер (демо)',
      instructor: 'Оқытушы (демо)',
      analyst: 'Талдаушы (демо)',
      student: 'Студент (демо)'
    }
  }
  return {
    role,
    name: names[locale][role],
    isDemo: true,
    onboardingCompleted: true,
    createdAt: new Date().toISOString()
  }
}

export function profileInitials(name: string): string {
  const withoutParens = name.replace(/\([^)]*\)/g, ' ').trim()
  const source = withoutParens || name.trim()
  if (!source) return 'T'
  const words = source.match(/[\p{L}\p{N}]+/gu)
  if (!words || words.length === 0) return 'T'
  if (words.length >= 2) {
    return `${words[0]!.charAt(0)}${words[1]!.charAt(0)}`.toUpperCase()
  }
  return words[0]!.charAt(0).toUpperCase() || 'T'
}
