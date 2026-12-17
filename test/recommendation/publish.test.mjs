import test from 'node:test'
import assert from 'node:assert/strict'

import {mkdtemp,readdir,readFile,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {publish} from '../../src/recommendation/publish.mjs'
import {run} from '../../src/recommendation/check.mjs'
import {readSnapshot} from '../../src/recommendation/input.mjs'
import {resultKey} from '../../src/recommendation/version.mjs'

async function folder(t){
  const dir=await mkdtemp(join(tmpdir(),'talap-recommendation-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  return dir
}

test('REC-13 publish once per version, preserve report after failed writes and invalid input',async t=>{
  const dir=await folder(t),path=join(dir,'report.json')
  const r=await run({dir})
  const original=await readFile(path,'utf8')
  const previous=JSON.parse(original)
  assert.equal(resultKey(previous),r.meta.recommendationKey)
  assert.equal(previous.card.status,'ready')
  assert.equal(previous.defense.card.status,'ready')
  await run({dir})
  assert.equal((await readdir(join(dir,'history'))).length,1)
  const bad=await readSnapshot()
  bad.analysis.skills.shift()
  await assert.rejects(run({dir,snapshot:bad}),/analysis/)
  const next=structuredClone(previous)
  next.meta.rulesVersion='test'
  await assert.rejects(publish(next,dir),/ключ/)
  next.meta.recommendationKey=resultKey(next)
  await assert.rejects(publish(next,dir,async()=>{throw Error('disk full')}),/disk full/)
  assert.equal(await readFile(path,'utf8'),original)
  const file=join(dir,'history',r.meta.recommendationKey+'.json')
  await writeFile(file,'{}')
  await assert.rejects(run({dir}),/истор/i)
  assert.equal(await readFile(path,'utf8'),original)
})
test('REC-14 inspect never writes and refuses unknown IDs',async t=>{
  const dir=await folder(t)
  const r=await run({dir,inspect:'diagnose/plc'})
  assert.equal(r.card.mode,'example')
  await assert.rejects(run({dir,inspect:'unknown'}),/unknown/)
  assert.deepEqual(await readdir(dir),[])
})
