import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import indexCss from '../styles/index.css?raw'
import { App } from '../App'
import { kk } from '../i18n/kk'
import { ru } from '../i18n/ru'
import { digest } from '../lib/snapshot-key'
import { createDemoProfile } from '../lib/user-profile'

const methodologist = createDemoProfile('methodologist', 'ru')

describe('W14 accessibility, locales, theme and overflow', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    document.documentElement.lang = 'ru'
  })

  it('INT-22 covers navigation, statuses and errors in both locales without hardcoded demo counts', () => {
    const sections = Object.keys(ru) as (keyof typeof ru)[]
    expect(Object.keys(kk)).toEqual(sections)
    for (const section of sections) {
      const ruKeys = Object.keys(ru[section])
      const kkKeys = Object.keys(kk[section])
      expect(kkKeys).toEqual(ruKeys)
      for (const key of ruKeys) {
        const ruText = (ru[section] as Record<string, string>)[key] ?? ''
        const kkText = (kk[section] as Record<string, string>)[key] ?? ''
        expect(ruText.trim().length).toBeGreaterThan(0)
        expect(kkText.trim().length).toBeGreaterThan(0)
        expect(ruText).not.toMatch(/\b(20|21|12|13|40|123)\b|\b3 учебн|\b3 оқу/)
        expect(kkText).not.toMatch(/\b(20|21|12|13|40|123)\b|\b3 учебн|\b3 оқу/)
      }
    }
  })

  it('INT-03,22 opens source dialog via keyboard, closes on Escape and restores focus', async () => {
    const user = userEvent.setup()
    render(<App initial={raw} initialProfile={methodologist} />)
    await screen.findByRole('heading', { name: 'Регулировка приборов' })

    await user.click(screen.getByRole('button', { name: /Профиль и смена роли/ }))
    await user.click(screen.getByRole('menuitemradio', { name: /Аналитик/ }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.querySelector('tr[aria-selected="true"]')).toBeNull()

    const rowButton = screen.getByRole('button', { name: /№2 · Регулировка приборов/ })
    await user.click(rowButton)
    expect(screen.getByRole('dialog', { name: 'Регулировка приборов' })).toBeVisible()

    const sourceBtn = screen.getByRole('button', { name: /Открыть фрагмент · vac-004/ })
    sourceBtn.focus()
    expect(document.activeElement).toBe(sourceBtn)

    await user.keyboard('{Enter}')
    const dialogs = await screen.findAllByRole('dialog')
    expect(dialogs.at(-1)).toHaveTextContent('Корректировка показаний приборов в рабочих условиях')

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))
    expect(document.activeElement).toBe(sourceBtn)

    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(document.activeElement).toBe(rowButton)
  })

  it('INT-22 preserves locale and theme across release switch and prevents horizontal overflow', async () => {
    const user = userEvent.setup()
    render(<App initial={raw} initialProfile={methodologist} />)
    await screen.findByRole('heading', { name: 'Регулировка приборов' })

    await user.click(screen.getByRole('button', { name: 'KZ' }))
    await user.click(screen.getByRole('button', { name: /Тақырып|светлую|жарық/i }))
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    await user.click(screen.getByRole('button', { name: /Тақырып|тёмную|қараңғы/i }))
    expect(document.documentElement.lang).toBe('kk')
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    await user.click(screen.getByRole('button', { name: /Профиль және рөлді ауыстыру/ }))
    await user.click(screen.getByRole('menuitem', { name: /JSON жүктеу/ }))
    const other = JSON.parse(raw)
    delete other.meta.snapshotKey
    other.meta.edition = 'kz-dark-release'
    other.evidence.vacancies[0].title =
      'SuperLongUnbrokenToken_' + 'X'.repeat(160) + '_EndToken'
    other.meta.snapshotKey = await digest(other)

    const text = JSON.stringify(other)
    const file = new File([text], 'kz-release.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', { value: async () => text })
    fireEvent.change(screen.getByLabelText(/\.json/), { target: { files: [file] } })

    expect((await screen.findAllByText(/kz-release\.json/)).length).toBeGreaterThan(0)
    expect(document.documentElement.lang).toBe('kk')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('talap-locale')).toBe('kk')
    expect(localStorage.getItem('talap-color-scheme')).toBe('dark')

    await user.click(screen.getByRole('button', { name: /Профиль және рөлді ауыстыру/ }))
    await user.click(screen.getByRole('menuitemradio', { name: /Талдаушы/ }))
    await user.click(within(screen.getAllByRole('navigation')[0]!).getByRole('button', { name: /Дереккөздер/ }))
    expect(screen.getByText(/SuperLongUnbrokenToken_/)).toBeVisible()

    expect(indexCss).toContain('overflow-wrap: anywhere')
    expect(indexCss).toContain('@container (width < 640px)')
    expect(indexCss).toContain('body:has(> .talap-handout) > :not(.talap-handout)')
  })
})
