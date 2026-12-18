import { fileURLToPath } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { isDeepStrictEqual } from 'node:util'
import { readSnapshot, verify } from '../src/recommendation/input.mjs'
import { build, readBundle } from '../src/recommendation/check.mjs'
import { resultKey } from '../src/recommendation/version.mjs'
import { json } from '../src/skill-evidence/cache.mjs'
import { hash } from '../src/analysis-input.mjs'
import { save } from '../src/skill-evidence/export.mjs'

export function collect(snapshot, recommendation) {
  const ctx = verify(snapshot)
  const { analysis, market: demand, program: curriculum } = ctx
  const evidence = json('skill-evidence.json')
  if (!isDeepStrictEqual(evidence.modules, ctx.input.modules))
    throw Error('Несовместимая программа ' + ctx.input.modules.map(m=>m.id).join(', '))
  if (resultKey(recommendation) !== recommendation.meta.recommendationKey ||
      !isDeepStrictEqual(build(ctx,readBundle()),recommendation))
    throw Error('Обновите output/recommendation/report.json')
  const { profile, capturedOn, analysisKey, factsKey, demandKey, curriculumKey, resultKey: matrixKey } = analysis
  const meta = { profile, capturedOn, analysisKey, factsKey, demandKey, curriculumKey,
    resultKey:matrixKey, recommendationKey:recommendation.meta.recommendationKey }
  const pack = { schemaVersion:'talap-web-1', meta, evidence, demand, curriculum, analysis, recommendation }
  meta.snapshotKey = hash(pack)
  return pack
}

export async function prepare() {
  const pack = collect(await readSnapshot(),json('output/recommendation/report.json'))
  await mkdir('web/.generated',{recursive:true})
  await save('web/.generated/talap-snapshot.json',pack)
  return pack
}

if(import.meta.main){
  process.chdir(fileURLToPath(new URL('../',import.meta.url)))
  console.log('Talap', (await prepare()).meta.snapshotKey)
}
