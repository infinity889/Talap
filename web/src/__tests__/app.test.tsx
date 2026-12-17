import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { App } from '../App'

describe('Talap Web Frontend integration flows', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    document.documentElement.lang = 'ru'
  })

  it('walks through the full methodologist defense flow (Overview -> Demand -> Curriculum -> Recommendation -> Sources)', async () => {
    const user = userEvent.setup()
    render(<App />)

    // Overview shows real profile & priority PLC diagnosis finding
    expect(screen.getAllByText(/07140100/).length).toBeGreaterThanOrEqual(1)
    expect(
      screen.getByRole('heading', { name: /Диагностика промышленных контроллеров \(ПЛК\)/i })
    ).toBeInTheDocument()

    // Go to Demand evidence directly from priority card
    await user.click(screen.getByRole('button', { name: /Открыть цитаты и доказательства/i }))
    expect(
      screen.getByRole('heading', { level: 1, name: /Спрос работодателей по навыкам/i })
    ).toBeInTheDocument()
    // Quotes from vac-001 and vac-002 + excluded vac-011/013/017 + separate review-2
    expect(screen.getByText(/troubleshoot, configure and upgrade/i)).toBeInTheDocument()
    expect(screen.getByText(/review-2/i)).toBeInTheDocument()
    expect(screen.getByText(/Почему похожие упоминания не засчитаны/i)).toBeInTheDocument()

    // Navigate to Curriculum
    const nav = screen.getAllByRole('navigation')[0]!
    await user.click(within(nav).getByRole('button', { name: /Программа/i }))
    expect(
      screen.getByRole('heading', { name: /Измерения в системах автоматизации/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /Промышленные контроллеры/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: /Диспетчеризация и регистрация событий/i })
    ).toBeInTheDocument()

    // Navigate to Recommendation & interact with checklist
    await user.click(within(nav).getByRole('button', { name: /Рекомендация и стенд/i }))
    expect(screen.getByText(/Практическая проверка: диагностика отказа канала ПЛК/i)).toBeInTheDocument()
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes.length).toBeGreaterThanOrEqual(3)
    await user.click(checkboxes[0]!)
    expect(checkboxes[0]).toBeChecked()
    expect(screen.getByText(/Отмечено критериев: 1\//i)).toBeInTheDocument()

    // Switch to another skill recommendation dynamically (not hardcoded to PLC only)
    await user.click(
      screen.getByRole('button', { name: /Мониторинг и устранение неисправностей АСУ ТП/i })
    )
    expect(screen.getByText(/диагностика потери связи и качества тегов в SCADA/i)).toBeInTheDocument()

    // Navigate to Sources and open audit dialog
    await user.click(within(nav).getByRole('button', { name: /Источники/i }))
    const openButtons = screen.getAllByRole('button', { name: /Открыть запись/i })
    await user.click(openButtons[0]!)
    expect(screen.getByText(/Оригинальный текст/i)).toBeInTheDocument()
  })

  it('switches UI between RU and KZ while preserving verbatim original quotes', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Открыть цитаты и доказательства/i }))
    await user.click(screen.getByRole('button', { name: 'KZ' }))

    expect(
      screen.getByRole('heading', { level: 1, name: /Дағдылар бойынша жұмыс берушілер сұранысы/i })
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('kk')
    // Original Russian and English quotes remain untouched verbatim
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

    // Open upload dialog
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
      expect(screen.getByText(/Загруженный JSON/i)).toBeInTheDocument()
    })

    const nav = screen.getAllByRole('navigation')[0]!
    await user.click(within(nav).getByRole('button', { name: /Спрос/i }))
    expect(
      screen.getAllByText(/<img src=x onerror=alert\(1\)>/i).length
    ).toBeGreaterThanOrEqual(1)
    expect(document.querySelector('img[src="x"]')).toBeNull()
  })
})
