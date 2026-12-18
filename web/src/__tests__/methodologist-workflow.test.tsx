import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { App } from '../App'
import { digest } from '../lib/snapshot-key'
import { makePlan } from '../lib/workflow'
import type { Pack } from '../types/analysis'
import type { UserProfile } from '../types/talap'

const pack: Pack = JSON.parse(raw)

async function sealPack(data: Pack): Promise<string> {
  const { recommendationKey: _rk, ...recMeta } = data.recommendation.meta
  const recKey = await digest({ ...data.recommendation, meta: recMeta })
  data.recommendation.meta = { ...recMeta, recommendationKey: recKey }
  const { snapshotKey: _sk, ...meta } = data.meta
  const nextMeta = { ...meta, recommendationKey: recKey }
  const snapshotKey = await digest({ ...data, meta: nextMeta })
  data.meta = { ...nextMeta, snapshotKey }
  return JSON.stringify(data)
}

describe('PF08,PF09 Methodologist end-to-end workflow (M1, M2 defense, M3 read-only)', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = 'ru'
  })

  it('PW-09,15 walks M1 from quotes to edit comparison and downloads report with module and author', async () => {
    const user = userEvent.setup()
    const m1Plan = makePlan(pack, 'methodologist', { moduleId: 'module-1', goal: 'close-gap' })!
    const profile: UserProfile = {
      role: 'methodologist',
      name: 'Айгуль Нурланова',
      organization: 'АПК им. Мукашева',
      isDemo: false,
      onboardingCompleted: true,
      plans: { methodologist: m1Plan },
      createdAt: '2026-12-18T00:00:00Z'
    }
    const blobs: Blob[] = []
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob)
      return 'blob:report'
    })
    URL.revokeObjectURL = vi.fn()
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    try {
      render(<App initial={raw} initialProfile={profile} />)
      await screen.findByText(/Выполнено 0\/3/)
      expect(screen.getByText(/Измерения в системах автоматизации/)).toBeVisible()
      expect(screen.getByText(/Активных подтверждений от прямых нанимателей нет/)).toBeVisible()

      // Step 1: quotes modal opens in Analyst view, return restores focus to step-evidence
      await user.click(screen.getByRole('button', { name: /Проверить цитаты работодателей/ }))
      expect(screen.getByRole('dialog', { name: 'Регулировка приборов' })).toBeVisible()
      await user.keyboard('{Escape}')
      await user.click(screen.getByRole('button', { name: /Вернуться в кабинет методиста/ }))
      expect(screen.getByRole('button', { name: /Проверить цитаты работодателей/ })).toHaveFocus()

      // Step 2: comparison view opens M1 before/after, return restores step-edit
      await user.click(screen.getByRole('button', { name: /Посмотреть правку модуля/ }))
      expect(screen.getByText(/Было в модуле/)).toBeVisible()
      expect(screen.getByText(/Предлагаемое дополнение/)).toBeVisible()
      await user.click(screen.getByRole('button', { name: /Вернуться к моему плану/ }))
      expect(screen.getByRole('button', { name: /Посмотреть правку модуля/ })).toHaveFocus()

      // Step 3: download report includes target module, author, organization and archive caveat
      await user.click(screen.getByRole('button', { name: /Подготовить проект отчёта/ }))
      expect(screen.getByText(/Файл подготовлен/)).toBeVisible()
      expect(blobs.length).toBeGreaterThan(0)
      const reportText = await new Promise<string>((done, fail) => {
        const reader = new FileReader()
        reader.onload = () => done(String(reader.result))
        reader.onerror = fail
        reader.readAsText(blobs.at(-1)!)
      })
      expect(reportText).toContain('Измерения в системах автоматизации')
      expect(reportText).toContain('Айгуль Нурланова')
      expect(reportText).toContain('АПК им. Мукашева')
      expect(reportText).toContain('vac-004')
    } finally {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      anchorClick.mockRestore()
    }
  }, 15000)

  it('PW-10 shows PLC defense status, counts, limitation and allows opening demonstration stand task', async () => {
    const user = userEvent.setup()
    const m2Plan = makePlan(pack, 'methodologist', { moduleId: 'module-2', goal: 'stand-defense' })!
    const profile: UserProfile = {
      role: 'methodologist',
      name: 'Айгуль',
      isDemo: false,
      onboardingCompleted: true,
      plans: { methodologist: m2Plan },
      createdAt: '2026-12-18T00:00:00Z'
    }
    render(<App initial={raw} initialProfile={profile} />)
    await screen.findByText(/Выполнено 0\/3/)
    expect(screen.getByText(/Пробел · Уникальные вакансии 2 · Прямые наниматели 0/)).toBeVisible()
    expect(screen.getByText(/Нужно два подтверждённых нанимателя/)).toBeVisible()

    await user.click(screen.getByRole('button', { name: /Проверить демонстрационное задание/ }))
    expect(screen.getByText(/troubleshoot, configure/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: /Вернуться к моему плану/ }))
    expect(screen.getByText(/Выполнено 0\/3/)).toBeVisible()
  }, 15000)

  it('PW-05,13 allows finishing M3 review when module review queue is empty without leaking M1/M2 edits', async () => {
    const user = userEvent.setup()
    const modified: Pack = structuredClone(pack)
    for (const row of modified.curriculum.byModule) {
      if (row.moduleId === 'module-3' && row.status === 'review') row.status = 'gap'
    }
    const sealed = await sealPack(modified)
    const sealedPack: Pack = JSON.parse(sealed)
    const m3Plan = makePlan(sealedPack, 'methodologist', {
      moduleId: 'module-3',
      goal: 'update-module'
    })!
    const profile: UserProfile = {
      role: 'methodologist',
      name: 'Айгуль',
      isDemo: false,
      onboardingCompleted: true,
      plans: { methodologist: m3Plan },
      createdAt: '2026-12-18T00:00:00Z'
    }

    render(<App initial={sealed} initialProfile={profile} />)
    await screen.findByText(/На проверке · 0/)
    expect(screen.getByText(/Нет вопросов на проверке/)).toBeVisible()
    expect(screen.queryByRole('button', { name: /Подготовить проект отчёта/ })).toBeNull()

    for (const box of screen.getAllByRole('checkbox')) await user.click(box)
    expect(screen.getByText(/Выполнено 2\/2 · Результаты модуля просмотрены/)).toBeVisible()
  }, 15000)
})
