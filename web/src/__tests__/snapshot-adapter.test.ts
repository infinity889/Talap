import { describe, expect, it } from 'vitest'
import { DEMO_SNAPSHOT } from '../data/demo-snapshot'
import { parseUploadedSnapshot } from '../lib/snapshot-adapter'

describe('parseUploadedSnapshot', () => {
  it('imports a valid skill-evidence.json payload and switches sourceMode to uploaded', () => {
    const payload = JSON.stringify({
      evidence: [
        {
          evidenceId: 'ev-custom-1',
          sourceType: 'vacancy',
          sourceId: 'vac-999',
          fragmentId: 'frag-999',
          quote: 'Калибровка датчиков давления на стенде',
          start: 0,
          end: 38,
          language: 'ru',
          kind: 'action',
          action: 'калибровка',
          object: 'датчики давления',
          conceptId: 'pressure-sensor-cal',
          canonicalLabel: 'Калибровка датчиков давления',
          employer_id: 'emp-custom',
          status: 'active',
          publisherRole: 'direct',
          decision: 'accepted'
        }
      ]
    })

    const res = parseUploadedSnapshot(payload, 'skill-evidence.json', DEMO_SNAPSHOT)
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.importedCount).toBe(1)
      expect(res.snapshot.profile.sourceMode).toBe('uploaded')
      expect(res.snapshot.profile.sourceLabel).toContain('skill-evidence.json')
      expect(res.snapshot.concepts.some((c) => c.conceptId === 'pressure-sensor-cal')).toBe(true)
    }
  })

  it('returns clear errors on malformed JSON or missing evidence array', () => {
    const badSyntax = parseUploadedSnapshot('{not json', 'broken.json', DEMO_SNAPSHOT)
    expect(badSyntax.ok).toBe(false)

    const missingEvidence = parseUploadedSnapshot(
      JSON.stringify({ hello: 'world' }),
      'empty.json',
      DEMO_SNAPSHOT
    )
    expect(missingEvidence.ok).toBe(false)
  })
})
