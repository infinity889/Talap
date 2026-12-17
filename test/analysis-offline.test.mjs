import test from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join as pathJoin, sep } from 'node:path'
import { loadInput } from '../src/analysis-input.mjs'
import { demand, publish as publishDemand } from '../src/employer-demand/check.mjs'
import { match, publish as publishMatch } from '../src/curriculum-match/check.mjs'
import { simulated } from './analysis-fixtures.mjs'
import { join } from '../src/check-analysis.mjs'

test('S3. Сбой и смена фильтра не затирают предыдущие полные отчёты',async t=>{
  const folder=await mkdtemp(pathJoin(tmpdir(),'talap-offline-'))
  t.after(()=>rm(folder,{recursive:true,force:true}))
  const data=await loadInput()
  const ed=folder+sep+'ed'+sep, cm=folder+sep+'cm'+sep
  const before=demand(data)
  const saved=match(data,simulated(data))
  await publishDemand(before,ed)
  await publishMatch(saved,cm)
  const oldED=await readFile(ed+'report.json'), oldCM=await readFile(cm+'report.json')
  await publishDemand(demand({...data,meta:{...data.meta,complete:false,pending:['new']}}),ed)
  await publishDemand(demand(data,{roles:['agency']}),ed)
  await publishMatch(match(data,null),cm)
  assert.deepEqual(await readFile(ed+'report.json'),oldED)
  assert.deepEqual(await readFile(cm+'report.json'),oldCM)
  assert.equal(JSON.parse(await readFile(cm+'preview.json')).complete,false)
})

test('S3. Два воспроизведения без сети и независимость от порядка входов',async t=>{
  const disabled=()=>assert.fail('Unexpected network access')
  const calls=[t.mock.method(globalThis,'fetch',disabled), t.mock.method(net.Socket.prototype,'connect',disabled)]
  const data=await loadInput()
  const raw=simulated(data)
  const first=join(data,demand(data),match(data,raw))
  data.modules.reverse()
  data.market.reverse()
  raw.results.reverse()
  const again=join(data,demand(data),match(data,raw))
  assert.deepEqual(first,again)
  assert.equal(calls.reduce((n,m)=>n+m.mock.callCount(),0),0)
})
