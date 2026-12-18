import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { App } from '../App'
import { loadSnapshot } from '../lib/analysis-index'
import { buildOfflineResumePlan, SAMPLE_STUDENT_RESUME } from '../lib/resume-plan'
import {
  askStudentTutor,
  buildInitialStudySchedule,
  buildLocalTutorReply,
  checkStudentTutorHealth,
  getStudentStandTasks
} from '../lib/student-tutor'

describe('Student Learning Hub, Calendar & AI Assistant', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'ru'
  })

  it('extracts only student-safe stand tasks and builds grounded local tutor replies without teacher keys', async () => {
    const snapshot = await loadSnapshot(raw)
    const standTasks = getStudentStandTasks(snapshot, 'ru')
    expect(standTasks.length).toBeGreaterThanOrEqual(1)
    for (const item of standTasks) {
      const serialized = JSON.stringify(item)
      expect(serialized).not.toContain('−0,4')
      expect(serialized).not.toContain('11→10')
    }

    const plan = buildOfflineResumePlan(snapshot, SAMPLE_STUDENT_RESUME.ru, 'ru', 'practice')
    const schedule = buildInitialStudySchedule(plan, standTasks, 'ru', new Date(2026, 11, 18))
    expect(schedule.length).toBeGreaterThanOrEqual(plan.steps.length)
    expect(schedule[0]?.date).toBe('2026-12-18')

    const scheduleReply = buildLocalTutorReply({
      question: 'Составь расписание на неделю',
      snapshot,
      plan,
      doneIds: [],
      locale: 'ru',
      contextModuleId: null
    })
    expect(scheduleReply.text).toContain('расписание на неделю')

    const standReply = buildLocalTutorReply({
      question: 'Подготовь к стенду',
      snapshot,
      plan,
      doneIds: [],
      locale: 'ru',
      contextModuleId: null
    })
    expect(standReply.text).toContain('Подготовка к заданию на учебном стенде')
    expect(standReply.text).not.toContain('−0,4')
    expect(standReply.text).not.toContain('11→10')

    const quizReply = buildLocalTutorReply({
      question: 'Мини-проверка знаний',
      snapshot,
      plan,
      doneIds: [],
      locale: 'ru',
      contextModuleId: snapshot.modules[0]?.id ?? null
    })
    expect(quizReply.text).toContain('Мини-проверка знаний')
  })

  it('transitions from generated resume plan to Student Learning Hub with bento dashboard, calendar and right AI assistant', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))

    try {
      render(
        <App
          initial={raw}
          initialProfile={{
            role: 'student',
            name: 'Нурбол Ахметов',
            organization: 'Атырауский политехнический колледж',
            isDemo: true,
            onboardingCompleted: true,
            createdAt: '2026-12-18T00:00:00.000Z'
          }}
        />
      )

      expect(
        await screen.findByRole('heading', { name: /План к практике и стажировке по резюме/ })
      ).toBeVisible()

      // Fill sample resume and build plan
      await user.click(screen.getByRole('button', { name: /Подставить пример резюме студента/ }))
      await user.click(screen.getByRole('button', { name: /Построить план с ИИ/ }))
      expect(await screen.findByRole('heading', { name: /Сводка по вашему резюме/ })).toBeVisible()

      // Click "Перейти к обучению" CTA
      await user.click(screen.getByRole('button', { name: /Перейти к обучению/ }))

      // Verify Bento Learning Dashboard (Photo 1 adapted for student)
      expect(await screen.findByRole('heading', { name: /Модули обучения/ })).toBeVisible()
      expect(screen.getByRole('heading', { name: /Календарь обучения/ })).toBeVisible()

      // Verify Right AI Assistant Panel (Photo 2 adapted to Talap)
      const aiPanel = screen.getByRole('complementary', { name: /ИИ-помощник/ })
      expect(aiPanel).toBeVisible()
      expect(within(aiPanel).getByText(/С возвращением, Нурбол\./)).toBeVisible()

      // Mark current focus step done and verify progress updates
      await user.click(screen.getByRole('button', { name: /Отметить выполненным/ }))
      expect(screen.getByRole('button', { name: /Пройдено: 1/ })).toBeVisible()

      // Open Module study dialog
      const studyButtons = screen.getAllByRole('button', { name: /Изучить/ })
      await user.click(studyButtons[0]!)
      expect(screen.getByRole('dialog')).toBeVisible()
      expect(screen.getByText(/Результаты обучения модуля/)).toBeVisible()
      await user.keyboard('{Escape}')

      // Open Student-only stand card dialog (verify zero teacher key leakage)
      await user.click(screen.getByRole('button', { name: /Открыть практикум/ }))
      const standDialog = screen.getByRole('dialog')
      expect(standDialog).toBeVisible()
      expect(standDialog.textContent).not.toContain('−0,4')
      expect(standDialog.textContent).not.toContain('11→10')
      await user.keyboard('{Escape}')

      // Add a custom study session to Calendar on today's selected date
      const eventInput = screen.getByLabelText(/Добавить занятие/)
      await user.type(eventInput, 'Повторить калибровку датчиков')
      await user.click(screen.getByRole('button', { name: /^Добавить$/ }))
      expect(await screen.findByText('Повторить калибровку датчиков')).toBeVisible()

      // Ask AI Assistant a quick prompt and verify grounded answer
      await user.click(within(aiPanel).getByRole('button', { name: /Составь расписание на неделю/ }))
      expect(
        await within(aiPanel).findByText(/Вот ориентировочное расписание на неделю/)
      ).toBeVisible()

      // Switch to Kazakh locale and verify Student Learning Hub adapts cleanly
      await user.click(screen.getByRole('button', { name: 'KZ' }))
      expect(await screen.findByRole('heading', { name: /Оқу модульдері/ })).toBeVisible()
      expect(screen.getByRole('heading', { name: /Оқу күнтізбесі/ })).toBeVisible()

      // Switch back to RU and collapse/reopen AI Assistant panel
      await user.click(screen.getByRole('button', { name: 'RU' }))
      const aiPanelAgain = await screen.findByRole('complementary', { name: /ИИ-помощник/ })
      await user.click(within(aiPanelAgain).getByRole('button', { name: /Свернуть ИИ-помощника/ }))
      expect(screen.queryByRole('complementary', { name: /ИИ-помощник/ })).toBeNull()
      await user.click(screen.getByRole('button', { name: /Открыть ИИ-помощника/ }))
      expect(screen.getByRole('complementary', { name: /ИИ-помощник/ })).toBeVisible()
    } finally {
      fetchMock.mockRestore()
    }
  }, 15000)

  it('detects live AI provider via /api/health and returns remote AI replies when /api/student-chat succeeds', async () => {
    const snapshot = await loadSnapshot(raw)
    const plan = buildOfflineResumePlan(snapshot, SAMPLE_STUDENT_RESUME.ru, 'ru', 'practice')
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/api/health')) {
        return new Response(
          JSON.stringify({
            ok: true,
            chatSupported: true,
            provider: 'Lightning AI',
            model: 'Qwen3-4B-Instruct-2507'
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      }
      return new Response(
        JSON.stringify({
          provider: 'Lightning AI',
          model: 'Qwen3-4B-Instruct-2507',
          reply: 'Начните с проверки питания и нуля датчика на стенде.'
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    })

    try {
      const health = await checkStudentTutorHealth('http://127.0.0.1:8787/api/student-chat')
      expect(health).toEqual({
        available: true,
        providerLabel: 'Lightning AI · Qwen3-4B-Instruct-2507'
      })

      const reply = await askStudentTutor({
        question: 'С чего начать на стенде?',
        history: [],
        snapshot,
        plan,
        doneIds: [],
        locale: 'ru',
        contextModuleId: null,
        endpoint: 'http://127.0.0.1:8787/api/student-chat'
      })
      expect(reply.mode).toBe('ai')
      expect(reply.providerLabel).toBe('Lightning AI · Qwen3-4B-Instruct-2507')
      expect(reply.text).toBe('Начните с проверки питания и нуля датчика на стенде.')
    } finally {
      fetchMock.mockRestore()
    }
  })
})
