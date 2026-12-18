import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { SourceProvider } from '../components/shared/source-dialog'
import { MethodologistOverview } from '../components/views/methodologist-overview'
import { I18nProvider } from '../i18n/use-i18n'
import { programSummary } from '../lib/demand'
import { loadSnapshot } from '../lib/analysis-index'

it('UX-05 counts each market skill once, including missing and partial assessments', () => {
  expect(programSummary([]).total).toBe(0)
  expect(programSummary([{coverageStatus: 'partial'}, {coverageStatus: 'unassessed'}]))
    .toMatchObject({total: 2, partial: 1, unassessed: 1, gap: 0})
})

it('INT-02,11,16 displays the selected instrument skill and a separate PLC route', async () => {
  const snapshot = await loadSnapshot(raw)
  const open = vi.fn()
  render(
    <I18nProvider>
      <MethodologistOverview
        snapshot={snapshot}
        onOpenModule={vi.fn()}
        onOpenCurriculumEdit={vi.fn()}
        onOpenStandTask={open}
        onInspectInAnalyst={vi.fn()}
        onOpenSources={vi.fn()}
      />
    </I18nProvider>
  )
  expect(screen.getByRole('heading', { name: 'Регулировка приборов' })).toBeVisible()
  expect(screen.getByText(/Только в архиве/i)).toBeVisible()
  expect(screen.getByText(/Активных подтверждений от прямых нанимателей нет/)).toBeVisible()
  expect(screen.getByText(/Уникальные вакансии · 2/)).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: /Сценарий защиты/ }))
  expect(open).toHaveBeenCalledWith('diagnose/plc', 'defense')
})

it('UX-03 does not classify suspended evidence as archived', async () => {
  const snapshot = await loadSnapshot(raw)
  const evidence = snapshot.evidence.map(item => item.sourceId === 'vac-004'
    ? {...item, status: 'suspended' as const} : item)
  render(
    <I18nProvider>
      <MethodologistOverview snapshot={{...snapshot, evidence}}
        onOpenModule={vi.fn()} onOpenCurriculumEdit={vi.fn()} onOpenStandTask={vi.fn()}
        onInspectInAnalyst={vi.fn()} onOpenSources={vi.fn()} />
    </I18nProvider>
  )
  expect(screen.getByRole('heading', {name: 'Регулировка приборов'})).toBeVisible()
  expect(screen.queryByText(/Только в архиве/i)).toBeNull()
})

it('opens status modal from non-zero tiles, drills into skill quotes and restores focus', async () => {
  const snapshot = await loadSnapshot(raw)
  const openEdit = vi.fn()
  const user = userEvent.setup()
  render(
    <I18nProvider>
      <SourceProvider snapshot={snapshot}>
        <MethodologistOverview
          snapshot={snapshot}
          onOpenModule={vi.fn()}
          onOpenCurriculumEdit={openEdit}
          onOpenStandTask={vi.fn()}
          onInspectInAnalyst={vi.fn()}
          onOpenSources={vi.fn()}
        />
      </SourceProvider>
    </I18nProvider>
  )

  expect(screen.queryByRole('button', { name: /Частично/ })).toBeNull()
  const gapTile = screen.getByRole('button', { name: /Пробел: 33/ })
  await user.click(gapTile)

  const dialog = screen.getByRole('dialog')
  expect(within(dialog).getByRole('heading', { name: 'Пробел' })).toBeVisible()
  expect(within(dialog).getByRole('button', { name: /№2 · Регулировка приборов/ })).toBeVisible()

  await user.click(within(dialog).getByRole('button', { name: /№2 · Регулировка приборов/ }))
  expect(within(dialog).getByRole('heading', { name: 'Регулировка приборов' })).toBeVisible()
  expect(within(dialog).getByRole('button', { name: /Назад к списку навыков/ })).toBeVisible()

  await user.click(within(dialog).getByRole('button', { name: /Назад к списку навыков/ }))
  expect(within(dialog).getByRole('heading', { name: 'Пробел' })).toBeVisible()

  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(gapTile).toHaveFocus()

  await user.click(gapTile)
  const editButtons = within(screen.getByRole('dialog')).getAllByRole('button', {
    name: /Правка модуля/
  })
  await user.click(editButtons[0]!)
  expect(openEdit).toHaveBeenCalledWith('adjust/instrument', 'automatic')
})
