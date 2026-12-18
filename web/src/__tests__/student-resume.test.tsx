import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { App } from '../App'
import { loadSnapshot } from '../lib/analysis-index'
import {
  buildOfflineResumePlan,
  extractResumeText,
  generateResumePlan,
  SAMPLE_STUDENT_RESUME
} from '../lib/resume-plan'

describe('Student Resume AI Plan (hybrid AI + offline fallback)', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'ru'
  })

  it('matches real market skills from student resume offline and identifies priority gaps', async () => {
    const snapshot = await loadSnapshot(raw)
    const plan = buildOfflineResumePlan(snapshot, SAMPLE_STUDENT_RESUME.ru, 'ru', 'practice')

    expect(plan.mode).toBe('offline')
    expect(plan.totalMarketSkills).toBe(40)
    expect(plan.matched.length).toBeGreaterThanOrEqual(3)
    expect(plan.matched.some((m) => m.label.toLowerCase().includes('монтаж'))).toBe(true)
    expect(plan.steps.length).toBeGreaterThanOrEqual(3)
    expect(plan.gaps.some((g) => g.conceptId === 'adjust/instrument')).toBe(true)
  })

  it('uses AI server response when available, strips hallucinated conceptIds, and falls back offline on failure', async () => {
    const snapshot = await loadSnapshot(raw)
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          provider: 'Qwen',
          model: 'Qwen2.5-7B-Instruct',
          summary: 'ИИ подготовил план к практике.',
          matchedConceptIds: ['invented/fake-skill'],
          steps: [
            {
              conceptId: 'invented/fake-skill',
              title: 'Выдуманный шаг',
              rationale: 'Не должен попасть'
            },
            {
              conceptId: 'adjust/instrument',
              moduleId: 'module-1',
              title: 'Освоить регулировку приборов',
              rationale: 'Нужно для практики КИПиА',
              actionHint: 'Пройти стенд M1'
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    )

    try {
      const aiPlan = await generateResumePlan(
        snapshot,
        SAMPLE_STUDENT_RESUME.ru,
        'ru',
        'internship',
        { endpoint: 'http://127.0.0.1:8787/api/resume-plan' }
      )
      expect(aiPlan.mode).toBe('ai')
      expect(aiPlan.providerLabel).toBe('Qwen · Qwen2.5-7B-Instruct')
      expect(aiPlan.summary).toBe('ИИ подготовил план к практике.')
      expect(aiPlan.steps).toHaveLength(1)
      expect(aiPlan.steps[0]?.conceptId).toBe('adjust/instrument')
      expect(aiPlan.matched.some((m) => m.conceptId === 'invented/fake-skill')).toBe(false)

      fetchMock.mockRejectedValueOnce(new Error('connection refused'))
      const fallbackPlan = await generateResumePlan(
        snapshot,
        SAMPLE_STUDENT_RESUME.ru,
        'ru',
        'practice',
        { endpoint: 'http://127.0.0.1:8787/api/resume-plan' }
      )
      expect(fallbackPlan.mode).toBe('offline')
      expect(fallbackPlan.fallbackFromAi).toBe(true)
      expect(fallbackPlan.steps.length).toBeGreaterThanOrEqual(3)
    } finally {
      fetchMock.mockRestore()
    }
  })

  it('extracts text from .txt resume files and rejects unreadable binary PDFs', async () => {
    const txt = new File(['Студент 3 курса, монтаж схем соединений'], 'resume.txt', {
      type: 'text/plain'
    })
    Object.defineProperty(txt, 'text', { value: async () => 'Студент 3 курса, монтаж схем соединений' })
    expect(await extractResumeText(txt)).toContain('монтаж схем соединений')

    const badPdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x00, 0x01])], 'scan.pdf', {
      type: 'application/pdf'
    })
    Object.defineProperty(badPdf, 'arrayBuffer', {
      value: async () => new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x00, 0x01]).buffer
    })
    await expect(extractResumeText(badPdf)).rejects.toThrow('PDF_UNREADABLE')
  })

  it('lets a student enter, upload resume, generate a plan with checkboxes, inspect vacancy quotes and download .md', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    const blobs: Blob[] = []
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob)
      return 'blob:student-plan'
    })
    URL.revokeObjectURL = vi.fn()
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    try {
      render(<App initial={raw} />)
      await screen.findByRole('heading', { name: /Обновляйте учебные программы/ })

      // Enter as Student via quick demo in auth modal
      await user.click(screen.getByRole('button', { name: /^Войти$/ }))
      const studentDemoBtns = screen.getAllByRole('button', { name: /^Студент$/ })
      await user.click(studentDemoBtns[0]!)

      expect(
        await screen.findByRole('heading', { name: /План к практике и стажировке по резюме/ })
      ).toBeVisible()

      // Empty submit triggers validation
      await user.click(screen.getByRole('button', { name: /Построить план с ИИ/ }))
      expect(screen.getByRole('alert')).toHaveTextContent(/Добавьте текст резюме/)

      // Upload .txt file
      const fileText = SAMPLE_STUDENT_RESUME.ru
      const file = new File([fileText], 'my-resume.txt', { type: 'text/plain' })
      Object.defineProperty(file, 'text', { value: async () => fileText })
      fireEvent.change(screen.getByLabelText(/Загрузить файл резюме/), {
        target: { files: [file] }
      })
      expect(await screen.findByText('my-resume.txt')).toBeVisible()

      // Build plan (falls back to offline gracefully)
      await user.click(screen.getByRole('button', { name: /Построить план с ИИ/ }))
      expect(await screen.findByRole('heading', { name: /Сводка по вашему резюме/ })).toBeVisible()
      expect(screen.getByText(/Локальный офлайн-анализ/)).toBeVisible()

      // Toggle step completion checkbox
      const checkboxes = screen.getAllByRole('checkbox')
      await user.click(checkboxes[0]!)
      expect(screen.getByText(`1 / ${checkboxes.length}`)).toBeVisible()

      // Open real employer quotes modal from a plan step
      const quoteButtons = screen.getAllByRole('button', { name: /Цитаты вакансий/ })
      await user.click(quoteButtons[0]!)
      expect(screen.getByRole('dialog')).toBeVisible()
      await user.keyboard('{Escape}')

      // Download .md plan (contains steps, excludes teacher keys and raw resume)
      await user.click(screen.getByRole('button', { name: /Скачать план/ }))
      expect(screen.getByText(/План подготовлен к скачиванию/)).toBeVisible()
      const mdText = await new Promise<string>((done, fail) => {
        const reader = new FileReader()
        reader.onload = () => done(String(reader.result))
        reader.onerror = fail
        reader.readAsText(blobs.at(-1)!)
      })
      expect(mdText).toContain('Пошаговый план подготовки')
      expect(mdText).not.toContain('−0,4')
      expect(mdText).not.toContain('11→10')
      expect(mdText).not.toContain('Уверенный пользователь ПК')
    } finally {
      fetchMock.mockRestore()
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      anchorClick.mockRestore()
    }
  }, 15000)
})
