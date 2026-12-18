import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { WorkflowPlan } from '../components/shared/workflow-plan'
import { I18nProvider } from '../i18n/use-i18n'
import { loadSnapshot } from '../lib/analysis-index'
import { makePlan, type SavedPlan } from '../lib/workflow'
import type { TalapSnapshot, UserProfile, UserRole } from '../types/talap'

function Harness({
  snapshot,
  role,
  initialPlan,
  onOpen
}: {
  snapshot: TalapSnapshot
  role: UserRole
  initialPlan: SavedPlan
  onOpen: (step: string) => void
}) {
  const [plan, setPlan] = useState(initialPlan)
  const profile: UserProfile = {
    role,
    name: 'Айгуль',
    organization: 'АПК',
    createdAt: '2026-12-18T00:00:00Z'
  }
  return (
    <I18nProvider>
      <WorkflowPlan
        snapshot={snapshot}
        profile={profile}
        plan={plan}
        save={setPlan}
        open={onOpen}
        configure={vi.fn()}
        browse={vi.fn()}
      />
    </I18nProvider>
  )
}

describe('PF07 WorkflowPlan controlled progress across 1, 2 and 3 steps', () => {
  it('PW-13 supports 3-step manual progress, Continue button and unchecking completion', async () => {
    const snapshot = await loadSnapshot(raw)
    const initial = makePlan(snapshot.analysis!.pack, 'methodologist', {
      moduleId: 'module-1',
      goal: 'close-gap'
    })!
    const open = vi.fn()
    const user = userEvent.setup()

    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    URL.createObjectURL = vi.fn(() => 'blob:report')
    URL.revokeObjectURL = vi.fn()
    const anchorClick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    try {
      render(<Harness snapshot={snapshot} role="methodologist" initialPlan={initial} onOpen={open} />)
      expect(screen.getByText(/Выполнено 0\/3/)).toBeVisible()

      // Clicking step or Continue opens it without marking it done
      await user.click(screen.getByRole('button', { name: /^Продолжить$/ }))
      expect(open).toHaveBeenCalledWith('evidence')
      expect(screen.getByText(/Выполнено 0\/3/)).toBeVisible()

      // Mark step 1 -> Continue moves to step 2 (edit)
      const boxes = screen.getAllByRole('checkbox')
      await user.click(boxes[0]!)
      expect(screen.getByText(/Выполнено 1\/3/)).toBeVisible()
      await user.click(screen.getByRole('button', { name: /^Продолжить$/ }))
      expect(open).toHaveBeenCalledWith('edit')

      // Mark steps 2 and 3 -> completed; unchecking reopens work
      await user.click(boxes[1]!)
      await user.click(boxes[2]!)
      expect(screen.getByText(/Выполнено 3\/3 · План выполнен/)).toBeVisible()
      expect(screen.queryByRole('button', { name: /^Продолжить$/ })).toBeNull()

      await user.click(boxes[1]!)
      expect(screen.getByText(/Выполнено 2\/3/)).toBeVisible()
      expect(screen.getByRole('button', { name: /^Продолжить$/ })).toBeVisible()

      // Step 3 download reports prepared status without closing step
      await user.click(screen.getByRole('button', { name: /Подготовить проект отчёта/ }))
      expect(screen.getByText(/Файл подготовлен/)).toBeVisible()
      expect(anchorClick).toHaveBeenCalledOnce()
    } finally {
      URL.createObjectURL = originalCreate
      URL.revokeObjectURL = originalRevoke
      anchorClick.mockRestore()
    }
  })

  it('PW-05,13 supports 2-step Methodologist M3 and 1-step Instructor M3 read-only routes', async () => {
    const snapshot = await loadSnapshot(raw)
    const user = userEvent.setup()

    const m3Method = makePlan(snapshot.analysis!.pack, 'methodologist', {
      moduleId: 'module-3',
      goal: 'update-module'
    })!
    const r1 = render(
      <Harness snapshot={snapshot} role="methodologist" initialPlan={m3Method} onOpen={vi.fn()} />
    )
    expect(screen.getByText(/Выполнено 0\/2/)).toBeVisible()
    for (const box of screen.getAllByRole('checkbox')) await user.click(box)
    expect(screen.getByText(/Выполнено 2\/2 · Результаты модуля просмотрены/)).toBeVisible()
    r1.unmount()

    const m3Inst = makePlan(snapshot.analysis!.pack, 'instructor', {
      moduleId: 'module-3',
      goal: 'update-module'
    })!
    render(<Harness snapshot={snapshot} role="instructor" initialPlan={m3Inst} onOpen={vi.fn()} />)
    expect(screen.getByText(/Выполнено 0\/1/)).toBeVisible()
    await user.click(screen.getByRole('checkbox'))
    expect(screen.getByText(/Выполнено 1\/1 · Результаты модуля просмотрены/)).toBeVisible()
  })
})
