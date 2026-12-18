import {it,expect} from 'vitest'
import raw from '../../.generated/talap-snapshot.json?raw'
import {decode} from '../lib/validate-snapshot'
import {digest} from '../lib/snapshot-key'

it('INT-01,19 accepts the same full release and isolated evidence', async()=>{
  expect((await decode(raw)).pack?.analysis.skills).toHaveLength(40)
  expect((await decode(JSON.stringify(JSON.parse(raw).evidence))).pack).toBeNull()
})
it('INT-20 rejects incomplete and mixed editions, altered quotes and broken IDs even with a fresh envelope',async()=>{
  for(const change of [
    (p: ReturnType<typeof example>)=>p.analysis.skills[0].pairIds[0]='none',
    (p: ReturnType<typeof example>)=>p.curriculum.pairs[0].status='pending',
    (p: ReturnType<typeof example>)=>p.evidence.evidence[0].start++,
    (p: ReturnType<typeof example>)=>p.demand.factsKey='changed',
    (p: ReturnType<typeof example>)=>p.recommendation.card.label='changed',
    (p: ReturnType<typeof example>)=>p.evidence.vacancies[0].sourceUrl='javascript:alert(1)'
  ]){
    const p=example()
    change(p)
    delete p.meta.snapshotKey
    p.meta.snapshotKey=await digest(p)
    await expect(decode(JSON.stringify(p))).rejects.toThrow()
  }
  await expect(decode('{"evidence":[]}')).rejects.toThrow()
})
function example(){return JSON.parse(raw)}
