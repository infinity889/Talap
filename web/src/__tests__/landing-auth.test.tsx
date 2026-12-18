import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { App, buildLandingMetrics } from '../App'
import { ru } from '../i18n/ru'
import { loadSnapshot } from '../lib/analysis-index'
import { handout, reportMarkdown } from '../lib/materials'
import { loadStoredProfile, PROFILE_STORAGE_KEY } from '../lib/user-profile'

describe('Role-based landing, registration & adaptive workspaces (AUTH-01..AUTH-05)', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    document.documentElement.lang = 'ru'
  })

  it('UX-03 joins the quote by source id and never borrows an unrelated record', async () => {
    const snapshot = await loadSnapshot(raw)
    const reordered = {...snapshot, vacancies: [...snapshot.vacancies].reverse()}
    expect(buildLandingMetrics(reordered, 'ru')).toMatchObject({
      priorityStatus: 'archived', priorityPublishedOn: '2022-02-16', priorityVacancyId: 'vac-004'
    })
    const undated = snapshot.vacancies.map(v => ({...v, publishedOn: null}))
    expect(buildLandingMetrics({...snapshot, vacancies: undated}, 'ru').priorityPublishedOn).toBeNull()
    expect(buildLandingMetrics({...snapshot, vacancies: []}, 'kk')).toMatchObject({
      priorityEmployer: '', priorityQuote: '', priorityStatus: null
    })
    expect(buildLandingMetrics({...snapshot, analysis: undefined}, 'ru')).toMatchObject({
      priorityModuleTitle: '', prioritySkillLabel: '', priorityVacancyId: ''
    })
  })

  it('AUTH-01,02 shows LandingView first, validates name, and adapts workspace to Instructor on registration', async () => {
    const user = userEvent.setup()
    render(<App initial={raw} />)

    // First visit lands on LandingView with verified live snapshot stats
    expect(
      await screen.findByRole('heading', { name: /Обновляйте учебные программы/ })
    ).toBeVisible()
    expect(screen.getByText(/Архив · 16.02.2022/)).toBeVisible()
    expect(screen.getByRole('link', {name: 'Сравнить кабинеты'})).toHaveAttribute('href', '#workspaces')
    expect(screen.getByText(/Учебных модулей · 3 · По всей программе · Пробелы 33/)).toBeVisible()
    expect(screen.getByText('21')).toBeVisible()
    expect(screen.getByText('2 / 40')).toBeVisible()

    // Interactive role showcase tabs switch the live workspace preview before signing in
    await user.click(screen.getByRole('tab', { name: /Преподаватель/ }))
    expect(screen.getByRole('tabpanel')).toHaveTextContent(/Учебный стенд без аналитического шума/)

    // Open the registration modal from the landing CTA and test role-aware specialty info + validation + Instructor login
    await user.click(screen.getByRole('button', { name: /Выбрать роль и войти/ }))
    const authDialog = screen.getByRole('dialog')
    expect(within(authDialog).getByText('07140100')).toBeVisible()
    expect(
      within(authDialog).getByText(/Автоматизация и управление технологическими процессами/)
    ).toBeVisible()
    expect(within(authDialog).getByText(/40 навыков, 3 учебных модулей/)).toBeVisible()

    await user.click(screen.getByRole('radio', { name: /Аналитик/ }))
    expect(within(authDialog).getByText(/21 публикаций, 24 источников/)).toBeVisible()

    await user.click(screen.getByRole('radio', { name: /Преподаватель/ }))
    expect(
      within(authDialog).getByText(/^Открываются готовые задания на учебном стенде/)
    ).toBeVisible()
    await user.click(screen.getByRole('button', { name: /^Открыть кабинет$/ }))
    expect(screen.getByRole('alert')).toHaveTextContent(/Укажите имя/)

    // Completing registration shows onboarding setup first, then opens Instructor Stand workspace
    await user.type(screen.getByLabelText(/Имя и фамилия/), 'Данияр Сериков')
    await user.type(screen.getByLabelText(/Колледж или организация/), 'АПК им. Мукашева')
    await user.click(screen.getByRole('button', { name: /^Открыть кабинет$/ }))

    expect(
      await screen.findByRole('heading', { name: /Настройте фокус работы/ })
    ).toBeVisible()
    expect(screen.getByText(/Добро пожаловать, Данияр Сериков · АПК им. Мукашева/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Сформировать план/ }))

    // Instructor workspace is focused: stand task visible, no JSON button in header, no analytics tabs
    expect(await screen.findByRole('button', { name: /Ключ преподавателя/ })).toBeVisible()
    expect(screen.getByText(/Регулировка приборов/)).toBeVisible()
    const nav = within(screen.getAllByRole('navigation')[0]!)
    expect(nav.getByRole('button', { name: /Задания на стенде/ })).toBeVisible()
    expect(nav.queryByRole('button', { name: /Обзор и пробелы/ })).toBeNull()
    expect(nav.queryByRole('button', { name: /Спрос по навыкам/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Загрузить JSON/ })).toBeNull()

    // Profile persisted in localStorage with onboarding plan
    const saved = loadStoredProfile()
    expect(saved?.role).toBe('instructor')
    expect(saved?.name).toBe('Данияр Сериков')
    expect(saved?.organization).toBe('АПК им. Мукашева')
    expect(saved?.onboardingCompleted).toBe(true)
    expect(saved?.plan).toEqual({ moduleId: 'all', goal: 'close-gap' })
  })

  it('builds a tailored 3-step plan for Methodologist after onboarding and allows toggling full overview', async () => {
    const user = userEvent.setup()
    render(<App initial={raw} />)
    await screen.findByRole('heading', { name: /Обновляйте учебные программы/ })

    await user.click(screen.getByRole('button', { name: /Выбрать роль и войти/ }))
    await user.type(screen.getByLabelText(/Имя и фамилия/), 'Айгуль Нурланова')
    await user.click(screen.getByRole('button', { name: /^Открыть кабинет$/ }))

    expect(
      await screen.findByRole('heading', { name: /Настройте фокус работы/ })
    ).toBeVisible()
    await user.click(screen.getByRole('radio', { name: /Промышленные контроллеры/ }))
    expect(screen.getByRole('button',{name:/Сформировать план/})).toBeDisabled()
    await user.click(screen.getByRole('radio',{name:/Разобрать конкретный учебный модуль/}))
    await user.click(screen.getByRole('button', { name: /Сформировать план/ }))

    expect(await screen.findByRole('heading', { name: /Ваш персональный план/ })).toBeVisible()
    expect(screen.getByText(/^Шаг 1$/)).toBeVisible()
    expect(screen.getByText(/^Шаг 2$/)).toBeVisible()
    expect(screen.getByText(/^Шаг 3$/)).toBeVisible()
    expect(screen.queryByText(/Публикации 21/)).toBeNull()

    await user.click(screen.getByRole('button', { name: /Показать весь обзор/ }))
    expect(screen.getByText(/Публикации 21/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Вернуться к моему плану/ }))
    expect(screen.getByRole('heading', { name: /Ваш персональный план/ })).toBeVisible()
  })

  it('AUTH-03,04 switches roles via profile menu, shows Methodologist cross-role return bar, and signs out cleanly', async () => {
    const user = userEvent.setup()
    render(<App initial={raw} />)
    await screen.findByRole('heading', { name: /Обновляйте учебные программы/ })

    // 1-click quick demo entry as Analyst via auth modal
    await user.click(screen.getByRole('button', { name: /^Войти$/ }))
    const quickDemoButtons = screen.getAllByRole('button', { name: /^Аналитик$/ })
    await user.click(quickDemoButtons[0]!)

    // Analyst header has Demand + Sources tabs and Загрузить JSON button directly in header
    expect(await screen.findByRole('heading', { name: /Спрос работодателей/ })).toBeVisible()
    expect(screen.getByRole('button', { name: /Загрузить JSON/ })).toBeVisible()
    const analystNav = within(screen.getAllByRole('navigation')[0]!)
    expect(analystNav.getByRole('button', { name: /Спрос по навыкам/ })).toBeVisible()
    expect(analystNav.getByRole('button', { name: /Источники \(24\)/ })).toBeVisible()

    // Switch role to Methodologist via Profile menu
    await user.click(screen.getByRole('button', { name: /Профиль и смена роли/ }))
    await user.click(screen.getByRole('menuitemradio', { name: /Методист/ }))

    expect(await screen.findByRole('heading', { name: 'Регулировка приборов' })).toBeVisible()
    const methodologistNav = within(screen.getAllByRole('navigation')[0]!)
    expect(methodologistNav.getByRole('button', { name: /Обзор и пробелы/ })).toBeVisible()
    expect(methodologistNav.getByRole('button', { name: /Правка модуля/ })).toBeVisible()
    // Header upload button is tucked into profile menu for Methodologist
    expect(screen.queryByRole('button', { name: /Загрузить JSON/ })).toBeNull()

    // Cross-role jump from Methodologist shows explicit return button
    await user.click(screen.getByRole('button', { name: /Открыть задание/ }))
    const crossNav = within(screen.getAllByRole('navigation')[0]!)
    const returnBtn = crossNav.getByRole('button', { name: /Вернуться в кабинет методиста/ })
    expect(returnBtn).toBeVisible()
    await user.click(returnBtn)
    expect(screen.getByRole('heading', { name: 'Регулировка приборов' })).toBeVisible()

    // Sign out returns to LandingView and clears localStorage
    await user.click(screen.getByRole('button', { name: /Профиль и смена роли/ }))
    await user.click(screen.getByRole('menuitem', { name: /Выйти на главную/ }))
    expect(
      await screen.findByRole('heading', { name: /Обновляйте учебные программы/ })
    ).toBeVisible()
    expect(localStorage.getItem(PROFILE_STORAGE_KEY)).toBeNull()
  })

  it('AUTH-05 includes author & college in Methodologist Markdown export while keeping student handout isolated', async () => {
    const snapshot = await loadSnapshot(raw)
    const pack = snapshot.analysis!.pack
    const card = pack.recommendation.card!

    const report = reportMarkdown(pack, card, 'automatic', ru, {
      name: 'Айгуль Нурланова',
      organization: 'Атырауский политехнический колледж'
    })
    expect(report).toContain('Подготовил: Айгуль Нурланова')
    expect(report).toContain('Организация: Атырауский политехнический колледж')

    const studentMd = handout(card.student!, [], ru)
    expect(studentMd).not.toContain('−0,4')
    expect(studentMd).not.toContain('Айгуль Нурланова')
  })

  it('defaults landing to dark monochrome, toggles to light monochrome with synced modal, and switches pipeline stage modes', async () => {
    const user = userEvent.setup()
    const { container } = render(<App initial={raw} />)
    await screen.findByRole('heading', { name: /Обновляйте учебные программы/ })

    const landingRoot = container.querySelector('.talap-landing-mono')
    expect(landingRoot).toHaveAttribute('data-landing-theme', 'dark')

    // Interactive stage mode switcher toggles canvas views
    const switcher = screen.getByRole('group', { name: /Режимы интерактивной схемы/ })
    await user.click(within(switcher).getByRole('button', { name: 'Доказательства' }))
    expect(screen.getByText(/Диагностика ПЛК/)).toBeVisible()
    await user.click(within(switcher).getByRole('button', { name: 'Материалы' }))
    expect(screen.getByText(/Правка модуля и отчёт для методкомиссии/)).toBeVisible()

    // Toggle landing theme to crisp light monochrome and confirm auth dialog inherits it
    await user.click(screen.getByRole('button', { name: /Переключить на светлую тему/ }))
    expect(landingRoot).toHaveAttribute('data-landing-theme', 'light')

    await user.click(screen.getByRole('button', { name: /^Войти$/ }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveClass('talap-landing-mono')
    expect(dialog).toHaveAttribute('data-landing-theme', 'light')
  })
})
