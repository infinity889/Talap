import test from 'node:test'
import assert from 'node:assert/strict'
import { summarize, analyze } from '../../src/skill-evidence/report.mjs'
import { fixture } from '../fixtures.mjs'

test('Без единственного основания нет подтверждённого нанимателя', () => {
  const db = fixture()
  db.vacancyGroups = db.vacancies.map(v => ({ primaryId: v.id, publicationIds: [v.id] }))
  const source = db.vacancies[0]
  const role = { sourceId: source.id, publisherRole: 'direct', verifiedEmployerId: source.employer_id,
    sectorVerified: true, basis: 'Карточка', sourceUrl: source.sourceUrl, checkedOn: '2026-12-17' }
  const publisher = roles => analyze(db, [], roles, []).vacancies[0].publisherRole
  assert.equal(publisher([role]), 'direct')
  assert.equal(publisher([{ ...role, basis: '' }]), 'unknown')
  assert.equal(publisher([role, { ...role, publisherRole: 'agency' }]), 'unknown')
})

test('Уникальные группы, разные роли, статусы и отзывы', () => {
  const ev = { sourceType: 'vacancy', origin: 'published', sourceId: '1', primaryId: '1', employer_id: 'a',
    status: 'archived', publisherRole: 'direct', verifiedEmployerId: 'a', sectorVerified: true,
    kind: 'action', conceptId: 'read/drawing', decision: 'accepted' }
  const group = summarize([ev, { ...ev, sourceId: 'copy' }, { ...ev, sourceId: '2', primaryId: '2' },
    { ...ev, sourceId: '3', primaryId: '3', employer_id: 'b', publisherRole: 'agency', verifiedEmployerId: null },
    { ...ev, sourceId: '4', primaryId: '4', employer_id: 'c', status: 'suspended' },
    { ...ev, sourceId: '5', primaryId: '5', sourceType: 'review', origin: 'example', status: 'active' },
    { ...ev, sourceId: '6', primaryId: '6', kind: 'mention', status: 'active' }])[0]
  assert.equal(group.groups.length, 4)
  assert.deepEqual(group.verifiedEmployers, ['a'])
  assert.equal(group.byStatus.archived.length, 3)
  assert.equal(group.byStatus.active.length, 0)
  assert.equal(group.byStatus.suspended.length, 1)
  assert.deepEqual(group.byRole.agency, ['b'])
})

test('Решение привязано к версии и цитате, не к позиции в списке', () => {
  const data = fixture()
  data.vacancyGroups = data.vacancies.map(r => ({ primaryId: r.id, publicationIds: [r.id] }))
  const doc = data.vacancies[0]
  const skill = { ...doc.fragments[0], a: 'изучить', o: 'ПЛК' }
  const input = [{ id: doc.id, key: 'a', skills: [skill], seconds: 1 }]
  const record = analyze(data, input, [], []).evidence[0]
  assert.equal(record.decision, 'review')
  const decision = { reviewKey: record.reviewKey, decision: 'reject', reviewer: 'test', reason: 'иной смысл', reviewedAt: '2026-12-17' }
  assert.equal(analyze(data, input, [], [decision]).evidence[0].decision, 'rejected')
  input[0].key = 'b'
  assert.equal(analyze(data, input, [], [decision]).evidence[0].decision, 'review')
})
