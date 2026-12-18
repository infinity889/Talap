import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { App } from '../App'
import { kk } from '../i18n/kk'
import { ru } from '../i18n/ru'
import { loadSnapshot } from '../lib/analysis-index'
import {
  askMethodologistAssistant,
  buildLocalMethodologistReply
} from '../lib/methodologist-assistant'
import { createDemoProfile, loadStoredProfile } from '../lib/user-profile'

describe('Methodologist mini AI chat and improved onboarding', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'ru'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('opens mini-chat on demand, answers grounded methodologist prompts without teacher keys, and jumps to edit/quotes', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    const user = userEvent.setup()
    render(<App initial={raw} initialProfile={createDemoProfile('methodologist', 'ru')} />)

    await screen.findByRole('heading', { name: 'Регулировка приборов' })

    // Collapsed by default to keep overview uncluttered
    expect(screen.queryByRole('complementary', { name: /ИИ-помощник методиста/ })).toBeNull()

    // Open mini-chat via compact button
    await user.click(screen.getByRole('button', { name: /ИИ-помощник/ }))
    const panel = screen.getByRole('complementary', { name: /ИИ-помощник методиста/ })
    expect(panel).toBeVisible()
    expect(panel).toHaveClass('no-print')

    // Ask quick prompt about committee justification
    await user.click(within(panel).getByRole('button', { name: /Обоснование для комиссии по правке/ }))
    expect(await within(panel).findByText(/Черновик обоснования для методкомиссии/)).toBeVisible()
    expect(within(panel).getByText(/Измерения в системах автоматизации/)).toBeVisible()
    expect(panel.textContent).not.toContain('−0,4')
    expect(panel.textContent).not.toContain('11→10')

    // Jump straight to CurriculumEditView from assistant action link
    await user.click(within(panel).getByRole('button', { name: /Открыть правку/ }))
    expect(await screen.findByText(/Было в модуле/)).toBeVisible()

    // Ask about PLC from edit view button
    await user.click(screen.getByRole('button', { name: /Свернуть ИИ-помощника/ }))
    expect(screen.queryByRole('complementary', { name: /ИИ-помощник методиста/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: /Обсудить правку с ИИ/ }))
    const reopened = await screen.findByRole('complementary', { name: /ИИ-помощник методиста/ })
    expect(await within(reopened).findByText(/Черновик обоснования для методкомиссии/)).toBeVisible()
  }, 15000)

  it('answers review queue, PLC defense, and M3 draft questions accurately in RU and KK', async () => {
    const snapshot = await loadSnapshot(raw)

    const reviewRu = buildLocalMethodologistReply({
      question: 'Почему пропущен №1 и 5 на проверке?',
      snapshot,
      locale: 'ru',
      t: ru,
      contextModuleId: null
    })
    expect(reviewRu.text).toContain('5')
    expect(reviewRu.text).toContain('Проверка средств автоматики')
    expect(reviewRu.text).not.toContain('−0,4')

    const plcRu = buildLocalMethodologistReply({
      question: 'Почему по ПЛК 0 прямых нанимателей?',
      snapshot,
      locale: 'ru',
      t: ru,
      contextModuleId: 'module-2'
    })
    expect(plcRu.text).toContain('Диагностика ПЛК')
    expect(plcRu.text).toContain('подтверждённых прямых нанимателей: 0')
    expect(plcRu.relatedEditMode).toBe('defense')

    const m3Ru = buildLocalMethodologistReply({
      question: 'Черновик правки для модуля M3',
      snapshot,
      locale: 'ru',
      t: ru,
      contextModuleId: 'module-3'
    })
    expect(m3Ru.text).toContain('Диспетчеризация')
    expect(m3Ru.text).toContain('Черновик дополнения')
    expect(m3Ru.relatedEditMode).toBeUndefined()

    const memoKk = buildLocalMethodologistReply({
      question: 'Комиссияға түзету негіздемесі',
      snapshot,
      locale: 'kk',
      t: kk,
      contextModuleId: 'module-1'
    })
    expect(memoKk.text).toContain('Әдістемелік комиссияға арналған қысқаша негіздеме')
    expect(memoKk.relatedEditMode).toBe('automatic')
  })

  it('uses live /api/methodologist-chat when server responds and never sends teacher keys', async () => {
    const snapshot = await loadSnapshot(raw)
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          provider: 'Gemini',
          model: 'gemini-2.5-flash',
          reply: 'Краткий ответ методисту с опорой на 1 архивную вакансию.'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    )

    const result = await askMethodologistAssistant({
      question: 'Сделай тезис для методкомиссии',
      history: [],
      snapshot,
      locale: 'ru',
      t: ru,
      contextModuleId: 'module-1',
      endpoint: 'http://127.0.0.1:8787/api/methodologist-chat'
    })

    expect(result.mode).toBe('ai')
    expect(result.providerLabel).toBe('Gemini · gemini-2.5-flash')
    expect(result.text).toContain('1 архивную вакансию')

    const sentBody = String(fetchSpy.mock.calls[0]?.[1]?.body ?? '')
    expect(sentBody).not.toContain('−0,4')
    expect(sentBody).not.toContain('11→10')
  })

  it('lets a demo Methodologist open onboarding setup on demand without persisting to localStorage', async () => {
    const user = userEvent.setup()
    render(<App initial={raw} initialProfile={createDemoProfile('methodologist', 'ru')} />)

    await screen.findByRole('heading', { name: 'Регулировка приборов' })
    await user.click(screen.getByRole('button', { name: /Настроить мой план/ }))

    expect(await screen.findByRole('heading', { name: /Настройте фокус работы/ })).toBeVisible()
    expect(screen.getByText('Шаг 1 из 2')).toBeVisible()
    expect(screen.getByText('Шаг 2 из 2')).toBeVisible()

    await user.click(screen.getByRole('button', { name: /Сформировать план/ }))
    expect(await screen.findByRole('heading', { name: /Ваш персональный план/ })).toBeVisible()
    expect(screen.getByRole('button', { name: /Спросить ИИ по плану/ })).toBeVisible()
    // Demo profile must remain isolated from localStorage
    expect(loadStoredProfile()).toBeNull()
  }, 15000)
})
