import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { OnboardingSetupView } from '../components/views/onboarding-setup-view'
import { I18nProvider } from '../i18n/use-i18n'
import { loadSnapshot } from '../lib/analysis-index'
import type { UserProfile } from '../types/talap'

const baseProfile: UserProfile = {
  role: 'methodologist',
  name: 'Айгуль Нурланова',
  organization: 'АПК',
  isDemo: false,
  onboardingCompleted: false,
  createdAt: '2026-12-18T00:00:00Z'
}

describe('PF04 OnboardingSetupView preview, conflict resolution and multi-option choice', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'ru'
  })

  it('PW-03,04 never silently changes goal on module select and requires explicit conflict resolution', async () => {
    const snapshot = await loadSnapshot(raw)
    const complete = vi.fn()
    const user = userEvent.setup()
    render(
      <I18nProvider>
        <OnboardingSetupView
          snapshot={snapshot}
          userProfile={baseProfile}
          onOpenUpload={vi.fn()}
          editing={false}
          stale={false}
          onInspect={vi.fn()}
          onCompletePlan={complete}
          onSkip={vi.fn()}
        />
      </I18nProvider>
    )

    // Default: all + close-gap -> ready M1
    expect(screen.getByRole('radio', { name: /Закрыть главный пробел/ })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    expect(screen.getByRole('button', { name: /Сформировать план/ })).toBeEnabled()

    // Select M3 while goal stays close-gap -> conflict, submit disabled, goal untouched
    await user.click(screen.getByRole('radio', { name: /Диспетчеризация/ }))
    expect(screen.getByRole('radio', { name: /Закрыть главный пробел/ })).toHaveAttribute(
      'aria-checked',
      'true'
    )
    expect(screen.getByRole('button', { name: /Сформировать план/ })).toBeDisabled()
    expect(screen.getByText(/Выбранная цель относится к другому модулю/)).toBeVisible()

    // Explicit resolution: stay on M3 -> switches goal to update-module and shows read-only preview
    await user.click(screen.getByRole('button', { name: /Разобрать выбранный модуль/ }))
    expect(screen.getByText(/Доступны только результаты обучения/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Сформировать план/ }))
    expect(complete).toHaveBeenCalledWith({ moduleId: 'module-3', goal: 'update-module' })
  })

  it('PW-06,07 requires choosing between multiple module options and renders in Kazakh locale', async () => {
    localStorage.setItem('talap-locale', 'kk')
    const snapshot = await loadSnapshot(raw)
    const pack = structuredClone(snapshot.analysis!.pack)
    const card = pack.recommendation.card!
    pack.recommendation.manual = {
      status: 'ready',
      decision: {
        moduleId: card.place.moduleId!,
        conceptId: card.conceptId,
        basisKey: pack.recommendation.meta.basisKey,
        date: '2026-12-17',
        author: 'Методист',
        reason: 'Комиссия'
      },
      card: { ...card, variant: 'manual-v1' }
    }
    const multiSnapshot = {
      ...snapshot,
      analysis: { ...snapshot.analysis!, pack }
    }
    const complete = vi.fn()
    const user = userEvent.setup()
    render(
      <I18nProvider>
        <OnboardingSetupView
          snapshot={multiSnapshot}
          userProfile={baseProfile}
          initial={{ moduleId: card.place.moduleId!, goal: 'update-module' }}
          onOpenUpload={vi.fn()}
          editing={false}
          stale={false}
          onInspect={vi.fn()}
          onCompletePlan={complete}
          onSkip={vi.fn()}
        />
      </I18nProvider>
    )

    expect(screen.getByRole('heading', { name: /Жұмыс бағытын баптаңыз/ })).toBeVisible()
    const submit = screen.getByRole('button', { name: /Жоспар құру/ })
    expect(submit).toBeDisabled()

    await user.click(screen.getByRole('button', { name: /Әдіскер таңдауы/ }))
    expect(submit).toBeEnabled()
    await user.click(submit)
    expect(complete).toHaveBeenCalledWith({
      moduleId: card.place.moduleId!,
      goal: 'update-module',
      mode: 'manual'
    })
  })
})
