import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { App } from '../App'
import { loadStoredProfile } from '../lib/user-profile'
import { makePlan } from '../lib/workflow'
import type { Pack } from '../types/analysis'
import type { UserProfile } from '../types/talap'

const pack: Pack = JSON.parse(raw)

describe('PF10,PF11 Instructor workflow, safe handout delivery and focus isolation', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'ru'
  })

  it('PW-11,12,15 prepares M1/M2 lesson, keeps teacher key and profile out of all handouts and preserves focus when browsing another task', async () => {
    const user = userEvent.setup()
    const m2Plan = makePlan(pack, 'instructor', { moduleId: 'module-2', goal: 'update-module' })!
    const profile: UserProfile = {
      role: 'instructor',
      name: 'Данияр Сериков',
      organization: 'АПК им. Мукашева',
      isDemo: false,
      onboardingCompleted: true,
      plans: { instructor: m2Plan },
      createdAt: '2026-12-18T00:00:00Z'
    }

    const blobs: Blob[] = []
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob)
      return 'blob:student'
    })
    URL.revokeObjectURL = vi.fn()
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {})
    const copySpy = vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))

    try {
      render(<App initial={raw} initialProfile={profile} />)
      await screen.findByText(/Выполнено 0\/3/)

      // Expand teacher answer key
      await user.click(screen.getByRole('button', { name: /Ключ преподавателя/ }))
      expect(document.body.textContent).toContain('11→10')

      // All 3 delivery methods while key is expanded: none leaks answers, hidden fault or profile, and none auto-completes step
      await user.click(screen.getByRole('button', { name: /Скачать задание студенту/ }))
      expect(screen.getByText(/Файл подготовлен/)).toBeVisible()
      await user.click(screen.getByRole('button', { name: /Печать задания студенту/ }))
      expect(screen.getByText(/Вызвана печать/)).toBeVisible()
      expect(printSpy).toHaveBeenCalledOnce()
      await user.click(screen.getByRole('button', { name: /Копировать задание студенту/ }))

      const fallback = screen.getByRole('textbox', { name: /Задание студенту/ }) as HTMLTextAreaElement
      const downloaded = await new Promise<string>((done, fail) => {
        const reader = new FileReader()
        reader.onload = () => done(String(reader.result))
        reader.onerror = fail
        reader.readAsText(blobs.at(-1)!)
      })
      const printArea = document.querySelector('.talap-handout')?.textContent ?? ''

      for (const output of [downloaded, fallback.value, printArea]) {
        expect(output).not.toContain('11→10')
        expect(output).not.toContain('Данияр Сериков')
        expect(output).not.toContain('АПК им. Мукашева')
      }
      expect(screen.getByText(/Выполнено 0\/3/)).toBeVisible()

      // Browsing another stand task does not overwrite saved M2 plan
      await user.click(screen.getByRole('button', { name: /Приоритет анализа/ }))
      expect(screen.getByRole('button', { name: /Вернуться к моему плану/ })).toBeVisible()
      expect(loadStoredProfile()?.plans?.instructor?.target).toBe('module-2')

      await user.click(screen.getByRole('button', { name: /Вернуться к моему плану/ }))
      expect(screen.getByRole('button', { name: /Сценарий защиты/, pressed: true })).toBeVisible()
    } finally {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      anchorClick.mockRestore()
      printSpy.mockRestore()
      copySpy.mockRestore()
    }
  }, 15000)

  it('PW-05 restricts M3 to reading outcomes and criteria inside Instructor cabinet without any handout', async () => {
    const user = userEvent.setup()
    const m3Plan = makePlan(pack, 'instructor', { moduleId: 'module-3', goal: 'update-module' })!
    const profile: UserProfile = {
      role: 'instructor',
      name: 'Данияр',
      isDemo: false,
      onboardingCompleted: true,
      plans: { instructor: m3Plan },
      createdAt: '2026-12-18T00:00:00Z'
    }
    render(<App initial={raw} initialProfile={profile} />)
    await screen.findByText(/Выполнено 0\/1/)
    expect(screen.getByText(/Доступны только результаты обучения/)).toBeVisible()
    expect(screen.queryByRole('button', { name: /Ключ преподавателя|Скачать|Печать/ })).toBeNull()

    await user.click(screen.getByRole('checkbox'))
    expect(screen.getByText(/Выполнено 1\/1 · Результаты модуля просмотрены/)).toBeVisible()
  }, 15000)
})
