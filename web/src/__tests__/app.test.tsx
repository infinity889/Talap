import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../App'

describe('Talap Web Frontend role-based flows', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    document.documentElement.lang = 'ru'
  })

  it('walks through Methodologist -> Instructor -> Analyst role workflows cleanly', async () => {
    const user = userEvent.setup()
    render(<App />)

    // 1. Default role: Methodologist sees specialty, priority PLC gap, and modules
    expect(
      screen.getByRole('heading', { name: /Диагностика промышленных контроллеров \(ПЛК\)/i })
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Измерения в системах автоматизации/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Промышленные контроллеры/i })).toBeInTheDocument()

    // Open Curriculum Edit from priority card
    await user.click(screen.getByRole('button', { name: /Открыть правку модуля/i }))
    expect(
      screen.getByRole('heading', { level: 1, name: /Правка модуля/i })
    ).toBeInTheDocument()
    expect(screen.getByText(/Предлагаемое дополнение/i)).toBeInTheDocument()

    // 2. Switch to Instructor role -> sees stand task & interactive checklist
    const roleNav = screen.getByRole('navigation', { name: /Роль в системе/i })
    await user.click(within(roleNav).getByRole('button', { name: /Преподаватель/i }))
    expect(
      screen.getByRole('heading', { level: 1, name: /Задания на стенде/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: /Практическая проверка: диагностика отказа канала ПЛК/i
      })
    ).toBeInTheDocument()

    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes.length).toBeGreaterThanOrEqual(3)
    await user.click(checkboxes[0]!)
    expect(checkboxes[0]).toBeChecked()
    expect(screen.getByText(/1\//)).toBeInTheDocument()

    // Switch to SCADA stand task
    const taskGroup = screen.getByRole('group', { name: /Выберите практическое задание/i })
    await user.click(within(taskGroup).getByRole('button', { name: /SCADA/i }))
    expect(screen.getAllByText(/потери связи/i).length).toBeGreaterThanOrEqual(1)

    // 3. Switch to Analyst role -> sees Demand evidence & Sources audit
    await user.click(within(roleNav).getByRole('button', { name: /Аналитик/i }))
    expect(
      screen.getByRole('heading', { level: 1, name: /Спрос по навыкам/i })
    ).toBeInTheDocument()
    await user.click(
      screen.getAllByText(/Диагностика промышленных контроллеров \(ПЛК\)/i)[0]!
    )
    expect(screen.getByText(/troubleshoot, configure and upgrade/i)).toBeInTheDocument()
    expect(screen.getByText(/review-2/i)).toBeInTheDocument()
    expect(screen.getByText(/Почему похожие упоминания не засчитаны/i)).toBeInTheDocument()

    // Open Sources view and audit dialog
    await user.click(screen.getByRole('button', { name: /Источники/i }))
    const openButtons = screen.getAllByRole('button', { name: /Открыть запись/i })
    await user.click(openButtons[0]!)
    expect(screen.getByText(/Оригинальный текст/i)).toBeInTheDocument()
  })

  it('switches UI between RU and KZ while preserving verbatim original quotes', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Проверить в аналитике/i }))
    await user.click(screen.getByRole('button', { name: 'KZ' }))

    expect(
      screen.getByRole('heading', { level: 1, name: /Дағдылар сұранысы/i })
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('kk')
    expect(
      screen.getByText(/диагностика, обеспечение надежной и безопасной эксплуатации/i)
    ).toBeInTheDocument()
    expect(screen.getByText(/troubleshoot, configure and upgrade/i)).toBeInTheDocument()
  })

  it('toggles dark theme and reflects it on root element', async () => {
    const user = userEvent.setup()
    render(<App />)

    const themeBtn = screen.getByRole('button', { name: /Переключить на тёмную тему/i })
    await user.click(themeBtn)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('talap-color-scheme')).toBe('dark')
  })

  it('safely imports uploaded JSON, prevents XSS, and keeps working UI on broken JSON', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Загрузить JSON/i }))
    const fileInput = screen.getByLabelText(/Выбрать файл \.json/i) as HTMLInputElement

    // 1. Broken JSON shows alert and keeps app alive
    const badFile = new File(['{broken'], 'bad.json', { type: 'application/json' })
    Object.defineProperty(badFile, 'text', { value: async () => '{broken' })
    fireEvent.change(fileInput, { target: { files: [badFile] } })

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Не удалось применить файл/i)
    })

    // 2. Valid JSON containing XSS payload renders safely as literal text
    const xssPayload = JSON.stringify({
      evidence: [
        {
          evidenceId: 'ev-xss-1',
          sourceType: 'vacancy',
          sourceId: 'vac-xss',
          fragmentId: 'frag-xss',
          quote: '<img src=x onerror=alert(1)> проверка ПЛК',
          start: 0,
          end: 41,
          language: 'ru',
          kind: 'action',
          action: 'проверка',
          object: 'ПЛК',
          conceptId: 'xss-test-skill',
          canonicalLabel: 'Тест безопасности <img src=x onerror=alert(1)>',
          employer_id: 'emp-xss',
          status: 'active',
          publisherRole: 'direct',
          decision: 'accepted'
        }
      ]
    })
    const goodFile = new File([xssPayload], 'skill-evidence.json', { type: 'application/json' })
    Object.defineProperty(goodFile, 'text', { value: async () => xssPayload })
    fireEvent.change(fileInput, { target: { files: [goodFile] } })

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Сбросить к демо/i })).toBeInTheDocument()
    })

    const roleNav = screen.getByRole('navigation', { name: /Роль в системе/i })
    await user.click(within(roleNav).getByRole('button', { name: /Аналитик/i }))
    expect(
      screen.getAllByText(/<img src=x onerror=alert\(1\)>/i).length
    ).toBeGreaterThanOrEqual(1)
    expect(document.querySelector('img[src="x"]')).toBeNull()
  })
})
