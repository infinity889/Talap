import test from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import {mkdtemp,rm,readdir,readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {run} from '../../src/recommendation/check.mjs'
import {hash} from '../../src/analysis-input.mjs'

test('REC-01,02,13,14 two identical runs without fetch or TCP, immutable inputs',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'talap-offline-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const files=['output/analysis.json','output/employer-demand/report.json','output/curriculum-match/report.json',
    'skill-evidence.json','data/atyrau/modules.json','data/recommendation/decisions.json']
  const digest=async()=>hash(await Promise.all(files.map(p=>readFile(p,'utf8'))))
  const before=await digest()
  const blocked=()=>assert.fail('Unexpected network')
  const calls=[t.mock.method(globalThis,'fetch',blocked),t.mock.method(net.Socket.prototype,'connect',blocked)]
  const report=await run({dir})
  assert.deepEqual(await run({dir}),report)
  assert.equal(report.selection.rank,2)
  assert.deepEqual(await readdir(join(dir,'history')),[report.meta.recommendationKey+'.json'])
  assert.equal(await digest(),before)
  assert.equal(calls.reduce((n,m)=>n+m.mock.callCount(),0),0)
})
