import {mkdir} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {json} from '../skill-evidence/cache.mjs'
import {save} from '../skill-evidence/export.mjs'
import {resultKey,schemaVersion} from './version.mjs'

export async function publish(report,dir='output/recommendation',replace=save){
  const key=report.meta.recommendationKey
  if(key!==resultKey(report) || report.meta.schemaVersion!==schemaVersion)
    throw Error('Недействительный ключ результата')
  const folder=join(dir,'history')
  await mkdir(folder,{recursive:true})
  const file=join(folder,key+'.json')
  if(!existsSync(file)) await save(file,report)
  const saved=json(file)
  if(saved.meta?.recommendationKey!==key || resultKey(saved)!==key)
    throw Error('Повреждена история '+key)
  await replace(join(dir,'report.json'),saved)
}
