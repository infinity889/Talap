import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import { App } from '../App'
import { SourceProvider } from '../components/shared/source-dialog'
import { SkillDetailPanel } from '../components/views/skill-detail-panel'
import { I18nProvider } from '../i18n/use-i18n'
import { loadSnapshot } from '../lib/analysis-index'
import { computeSkillDemandList, DEFAULT_DEMAND_FILTERS } from '../lib/demand'
import { digest } from '../lib/snapshot-key'
import { createDemoProfile } from '../lib/user-profile'
import type { Pack } from '../types/analysis'

const methodologist = createDemoProfile('methodologist', 'ru')

async function sealPack(pack: Pack): Promise<string> {
  const { recommendationKey: _rk, ...recMeta } = pack.recommendation.meta
  const recKey = await digest({ ...pack.recommendation, meta: recMeta })
  pack.recommendation.meta = { ...recMeta, recommendationKey: recKey }

  const { snapshotKey: _sk, ...meta } = pack.meta
  const nextMeta = { ...meta, recommendationKey: recKey }
  const snapshotKey = await digest({ ...pack, meta: nextMeta })
  pack.meta = { ...nextMeta, snapshotKey }
  return JSON.stringify(pack)
}

function setPlcDirectEmployers(
  pack: Pack,
  status: 'historical' | 'active',
  activeVacancyIds: string[]
) {
  const plcVacIds = ['vac-001', 'vac-002']
  pack.evidence.vacancies = pack.evidence.vacancies.map((v) =>
    plcVacIds.includes(v.id)
      ? {
          ...v,
          publisherRole: 'direct',
          verifiedEmployerId: v.employer_id,
          status: activeVacancyIds.includes(v.id) ? 'active' : 'archived'
        }
      : v
  )
  const vacMap = new Map(pack.evidence.vacancies.map((v) => [v.id, v]))
  pack.evidence.evidence = pack.evidence.evidence.map((ev) => {
    if (ev.sourceType === 'vacancy' && plcVacIds.includes(ev.sourceId)) {
      const v = vacMap.get(ev.sourceId)!
      const nextEv = {
        ...ev,
        publisherRole: v.publisherRole,
        verifiedEmployerId: v.verifiedEmployerId,
        status: v.status
      }
      if (pack.demand.proof[ev.evidenceId]) {
        pack.demand.proof[ev.evidenceId] = { ...nextEv }
      }
      return nextEv
    }
    return ev
  })
  const row = pack.demand.rows.find((r) => r.conceptId === 'diagnose/plc')!
  const skill = pack.analysis.skills.find((s) => s.conceptId === 'diagnose/plc')!
  const cand = pack.recommendation.selection.considered.find((c) => c.conceptId === 'diagnose/plc')!
  const card = pack.recommendation.defense.card!

  const verifiedIds = Array.from(new Set(plcVacIds.map((id) => vacMap.get(id)!.employer_id)))
  const activeIds = Array.from(
    new Set(activeVacancyIds.map((id) => vacMap.get(id)!.employer_id))
  )
  row.verifiedEmployers = verifiedIds
  row.activeEmployers = activeIds
  row.counts.verifiedEmployers = verifiedIds.length
  row.counts.activeEmployers = activeIds.length
  skill.counts = { ...row.counts }
  cand.counts = { ...row.counts }
  card.evidence.verifiedEmployers = [...verifiedIds]
  card.evidence.activeEmployers = [...activeIds]
  card.evidence.counts = { ...row.counts }
  card.evidence.quotes = card.evidence.quotes.map((q) => {
    const v = vacMap.get(q.sourceId)
    return v
      ? {
          ...q,
          publisherRole: v.publisherRole,
          verifiedEmployerId: v.verifiedEmployerId,
          status: v.status
        }
      : q
  })
  pack.recommendation.defense.status = status
}

describe('W15 end-to-end integration coverage INT-01..INT-22', () => {
  it('INT-01,02,04..09,11,12 verifies corpus counts, bilingual search, filters, suspended and pedagogy separation', async () => {
    const user = userEvent.setup()
    render(<App initial={raw} initialProfile={methodologist} />)
    await screen.findByRole('heading', { name: 'Регулировка приборов' })

    await user.click(screen.getByText(/Сводка выборки/))
    expect(screen.getByText(/Активная 5 · Архив 15 · Приостановлена 1/)).toBeVisible()
    expect(screen.getByText(/Организации 9 · Прямые наниматели 4 \(из них активных 0\)/)).toBeVisible()
    expect(screen.getByText(/Сравнения · 123 · Только по отзывам 1/)).toBeVisible()

    await user.click(screen.getByRole('button', { name: /Открыть задание/ }))
    expect(screen.getByText(/Выше по спросу №1 · Проверка средств автоматики/)).toBeVisible()
    expect(screen.getAllByText(/повторить измерения в трёх точках/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/0,1/).length).toBeGreaterThan(0)
    expect(document.body.textContent).not.toContain('−0,4')

    await user.click(screen.getByRole('button', { name: /Профиль и смена роли/ }))
    await user.click(screen.getByRole('menuitemradio', { name: /Аналитик/ }))

    const search = screen.getByPlaceholderText(/Поиск по названию/)
    await user.type(search, 'диагностика')
    expect(screen.getByRole('button', { name: /Диагностика ПЛК/ })).toBeVisible()
    await user.clear(search)
    await user.type(search, 'troubleshoot')
    expect(screen.getByRole('button', { name: /Диагностика ПЛК/ })).toBeVisible()
    await user.clear(search)

    expect(screen.getByRole('button', { name: /— Диагностика логики ПЛК/ })).toBeVisible()
    expect(screen.queryByRole('button', { name: /explain\/plc/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Архив' }))
    await user.click(screen.getByRole('button', { name: 'Приостановлена' }))
    await user.type(search, 'несуществующий_запрос')
    expect(screen.getByText(/По заданным фильтрам навыки не найдены/)).toBeVisible()
    await user.click(screen.getAllByRole('button', { name: /Сбросить фильтры/ })[1]!)
    expect(screen.getByRole('button', { name: /№2 · Регулировка приборов/ })).toBeVisible()
  }, 15000)

  it('INT-10,13,14 handles choose-module, no-candidate, stale manual decision and conflict states', async () => {
    const user = userEvent.setup()
    const choosePack: Pack = JSON.parse(raw)
    const inst = choosePack.recommendation.card!
    const pair1 = '081696d9104c36fa931b8f9e7700253f92b0568fbd6fb9ab4f30fdfc48eae9c6'
    const pair2 = '6e3a38c15d582167eb370951408414db2dd78d1ee6e250c3e44e33bf8f9392b8'
    const options = [
      { moduleId: 'module-1', basis: [{ pairId: pair1, outcomeId: 'outcome-1', reason: 'Вариант модуля 1' }] },
      { moduleId: 'module-2', basis: [{ pairId: pair2, outcomeId: 'outcome-2', reason: 'Вариант модуля 2' }] }
    ]
    choosePack.curriculum.byConcept.find((c) => c.conceptId === 'adjust/instrument')!.options = options
    choosePack.analysis.skills.find((s) => s.conceptId === 'adjust/instrument')!.options = options
    const { student: _s, addition: _a, variant: _v, version: _ver, excerpt: _e, evidenceId: _ev, ...instBase } = inst
    choosePack.recommendation.card = {
      ...instBase,
      status: 'choose-module',
      reason: 'Равнозначные модули',
      place: { options }
    }
    const chooseRaw = await sealPack(choosePack)
    const r0 = render(<App initial={chooseRaw} initialProfile={methodologist} />)
    await screen.findByRole('heading', { name: 'Регулировка приборов' })
    await user.click(screen.getByRole('button', { name: /Открыть задание/ }))
    expect(screen.getByText(/Выберите модуль при проверке программы/)).toBeVisible()
    expect(screen.getByText(/Вариант модуля 1/)).toBeVisible()
    expect(screen.getByText(/Вариант модуля 2/)).toBeVisible()
    r0.unmount()

    const noCandPack: Pack = JSON.parse(raw)
    for (const s of noCandPack.analysis.skills) {
      if (s.holds.length === 0) s.holds = ['no-direct-employer']
    }
    noCandPack.recommendation.selection = {
      conceptId: null,
      status: 'no-candidate',
      reason: 'no-candidate',
      considered: noCandPack.recommendation.selection.considered.map((c) => ({
        ...c,
        eligible: false,
        holds: c.holds.length ? c.holds : ['no-direct-employer']
      }))
    }
    noCandPack.recommendation.card = null
    noCandPack.recommendation.manual = {
      status: 'stale',
      decision: {
        conceptId: 'adjust/instrument',
        author: 'Методист А.',
        date: '2026-12-17',
        reason: 'Устаревший выбор',
        basisKey: 'old-basis',
        moduleId: 'module-1'
      },
      conflicts: [
        {
          conceptId: 'adjust/instrument',
          author: 'Методист Б.',
          date: '2026-12-17',
          reason: 'Конфликтная запись',
          basisKey: 'old-basis',
          moduleId: 'module-2'
        }
      ]
    }
    const noCandRaw = await sealPack(noCandPack)
    render(<App initial={noCandRaw} initialProfile={methodologist} />)
    expect(await screen.findByText(/Нет обоснованной автоматической рекомендации/)).toBeVisible()

    await user.click(screen.getByRole('button', { name: /Профиль и смена роли/ }))
    await user.click(screen.getByRole('menuitemradio', { name: /Преподаватель/ }))
    await user.click(screen.getByRole('button', { name: /Выбор методиста/ }))
    expect(screen.getByText(/Методист Б\. · Конфликтная запись/)).toBeVisible()
    expect(screen.getByRole('heading', { name: /Нужно повторно сверить решение/ })).toBeVisible()
  })

  it('INT-18 reflects defense evidence thresholds without altering automatic priority', async () => {
    const hist: Pack = JSON.parse(raw)
    setPlcDirectEmployers(hist, 'historical', [])
    const histRaw = await sealPack(hist)
    const r1 = render(<App initial={histRaw} initialProfile={methodologist} />)
    expect((await screen.findAllByText(/Подтверждено за весь период/)).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: 'Регулировка приборов' })).toBeVisible()
    r1.unmount()

    const act: Pack = JSON.parse(raw)
    setPlcDirectEmployers(act, 'active', ['vac-001', 'vac-002'])
    const actRaw = await sealPack(act)
    const r2 = render(<App initial={actRaw} initialProfile={methodologist} />)
    expect((await screen.findAllByText(/Подтверждено активными вакансиями/)).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: 'Регулировка приборов' })).toBeVisible()
    r2.unmount()

    const abs: Pack = JSON.parse(raw)
    abs.recommendation.defense.status = 'absent'
    delete abs.recommendation.defense.card
    const absRaw = await sealPack(abs)
    const r3 = render(<App initial={absRaw} initialProfile={methodologist} />)
    expect((await screen.findAllByText(/Навык отсутствует в выборке/)).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: 'Регулировка приборов' })).toBeVisible()
    r3.unmount()
  })

  it('INT-21 refuses to turn unsafe non-HTTPS URLs into clickable links', async () => {
    const snapshot = await loadSnapshot(raw)
    const unsafe = {
      ...snapshot,
      vacancies: snapshot.vacancies.map((v, i) =>
        i === 0 ? { ...v, sourceUrl: 'javascript:alert(1)' } : v
      ),
      evidence: snapshot.evidence.map((ev) =>
        ev.sourceId === snapshot.vacancies[0]!.id
          ? { ...ev, sourceUrl: 'javascript:alert(1)' }
          : ev
      )
    }
    const rows = computeSkillDemandList(unsafe, DEFAULT_DEMAND_FILTERS, 'ru')
    const targetRow = rows.find((r) =>
      r.acceptedVacancyEvidence.some((e) => e.sourceId === snapshot.vacancies[0]!.id)
    )!

    const user = userEvent.setup()
    render(
      <I18nProvider>
        <SourceProvider snapshot={unsafe}>
          <SkillDetailPanel snapshot={unsafe} demand={targetRow} onOpenRecommendation={() => {}} />
        </SourceProvider>
      </I18nProvider>
    )
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull()

    await user.click(
      screen.getByRole('button', {
        name: new RegExp(`Открыть фрагмент · ${snapshot.vacancies[0]!.id}`)
      })
    )
    await waitFor(() => expect(screen.getByRole('dialog')).toBeVisible())
    expect(document.querySelector('a[href^="javascript:"]')).toBeNull()
  })
})
