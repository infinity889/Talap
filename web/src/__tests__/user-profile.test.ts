import { beforeEach, describe, expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import {
  clearStoredProfile,
  createDemoProfile,
  loadStoredProfile,
  PROFILE_STORAGE_KEY,
  profileInitials,
  saveStoredProfile
} from '../lib/user-profile'
import { makePlan } from '../lib/workflow'
import type { Pack } from '../types/analysis'
import type { UserProfile } from '../types/talap'

const pack: Pack = JSON.parse(raw)

describe('PF03 user-profile persistence, migration and isolation', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('PW-17 migrates legacy v1 profile without losing name or organization', () => {
    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({
        role: 'methodologist',
        name: 'Айгуль Нурланова',
        organization: 'АПК',
        onboardingCompleted: true,
        plan: { moduleId: 'module-1', goal: 'update-module' },
        createdAt: '2026-12-18T00:00:00Z'
      })
    )
    const loaded = loadStoredProfile()
    expect(loaded).not.toBeNull()
    expect(loaded?.name).toBe('Айгуль Нурланова')
    expect(loaded?.organization).toBe('АПК')
    expect(loaded?.needsReview).toBe(true)
    expect(loaded?.plan).toEqual({ moduleId: 'module-1', goal: 'update-module' })
    expect(loaded?.plans).toEqual({})
  })

  it('PW-15,17 isolates a damaged plan for one role without erasing the other role plan', () => {
    const validInstructor = makePlan(pack, 'instructor', {
      moduleId: 'module-2',
      goal: 'update-module'
    })!
    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({
        version: 2,
        role: 'methodologist',
        name: 'Серик',
        onboardingCompleted: true,
        plans: {
          methodologist: { moduleId: 'module-1', goal: 'broken-goal' },
          instructor: validInstructor
        },
        createdAt: '2026-12-18T00:00:00Z'
      })
    )
    const loaded = loadStoredProfile()
    expect(loaded?.needsReview).toBe(true)
    expect(loaded?.plans?.methodologist).toBeUndefined()
    expect(loaded?.plans?.instructor?.target).toBe('module-2')
    expect(loaded?.plans?.instructor?.mode).toBe('defense')
  })

  it('PW-14,17 stores no pack payload or teacher answers and keeps demo isolated', () => {
    const profile: UserProfile = {
      role: 'instructor',
      name: 'Данияр',
      organization: 'Колледж',
      onboardingCompleted: true,
      plans: {
        instructor: makePlan(pack, 'instructor', { moduleId: 'module-1', goal: 'close-gap' })
      },
      createdAt: '2026-12-18T00:00:00Z'
    }
    expect(saveStoredProfile(profile)).toBe(true)
    const storedText = localStorage.getItem(PROFILE_STORAGE_KEY) ?? ''
    expect(storedText).not.toContain('−0,4')
    expect(storedText).not.toContain('vacancies')
    expect(storedText).not.toContain('teacher')

    const demo = createDemoProfile('methodologist', 'ru')
    expect(saveStoredProfile(demo)).toBe(true)
    expect(loadStoredProfile()?.name).toBe('Данияр')
    expect(profileInitials(demo.name)).toBe('М')
    expect(profileInitials('Айгуль Нурланова')).toBe('АН')
  })

  it('PW-17 handles storage read, write and clear failures gracefully', () => {
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('read denied')
    })
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('write denied')
    })
    const removeSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('remove denied')
    })
    try {
      expect(loadStoredProfile()).toBeNull()
      expect(
        saveStoredProfile({
          role: 'methodologist',
          name: 'Тест',
          createdAt: '2026-12-18T00:00:00Z'
        })
      ).toBe(false)
      expect(clearStoredProfile()).toBe(false)
    } finally {
      getSpy.mockRestore()
      setSpy.mockRestore()
      removeSpy.mockRestore()
    }
  })
})
