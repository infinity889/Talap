import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import report from '../../../skill-evidence.json'
import { App } from '../App'
import { DEMO_SNAPSHOT } from '../data/demo-snapshot'
import { parseUploadedSnapshot } from '../lib/snapshot-adapter'
import { computeSkillDemandList } from '../lib/demand'

const parse = (value: unknown) => parseUploadedSnapshot(JSON.stringify(value), 'Qwen', DEMO_SNAPSHOT)

it('imports local Qwen metadata, decisions and market evidence without adding demo claims', () => {
  const result = parse(report)
  if (!result.ok) throw Error(result.error)
  expect(result.snapshot.vacancies).toHaveLength(report.stats.vacancies)
  expect(result.snapshot.vacancies.find(v => v.id === 'vac-021')).toMatchObject({
    title: 'Старший сменный инженер', status: 'suspended', verifiedEmployerId: null
  })
  const rows = computeSkillDemandList(result.snapshot)
  expect(rows).toHaveLength(report.skills.length)
  for (const row of rows) {
    const group = report.skills.find(s => s.conceptId === row.concept.conceptId)
    expect([...row.uniqueVacancies].sort()).toEqual(group?.groups)
    expect(row.acceptedVacancyEvidence.every(x => x.origin === 'published')).toBe(true)
  }
  expect(parse({ ...report, evidence: [{ ...report.evidence[0], start: -1 }] }).ok).toBe(false)
})

it('renders embedded analysis without fetch', () => {
  const data = document.createElement('script')
  data.type = 'application/json'
  data.id = 'talap-analysis'
  data.textContent = JSON.stringify(report)
  document.body.append(data)
  const network = vi.spyOn(globalThis, 'fetch')
  try {
    render(<App />)
    expect(screen.getAllByText(String(report.stats.vacancies)).length).toBeGreaterThan(0)
    expect(network).not.toHaveBeenCalled()
  } finally {
    data.remove()
    network.mockRestore()
  }
})
