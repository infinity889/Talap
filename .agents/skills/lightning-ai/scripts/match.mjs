import { renameSync, readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { batch, work } from '../../../../src/curriculum-match/export.mjs'
import { save } from '../../../../src/skill-evidence/export.mjs'
import { mkdir } from 'node:fs/promises'
export const uploads = ['scripts/match_batch.py','scripts/match-inference.json',work+'match-inputs.json']

export function completed(log,id) {
  return log.trim().split(/\r?\n/).at(-1)==='COMPLETE '+id
}

export function checkOwner(state,id){
  const [owner,current]=state.split(/\r?\n/)
  if(owner==='OTHER') throw Error('Model in use by another batch')
  if(owner==='MATCH' && current!==id) throw Error('Different match job running')
  if(!['MATCH','IDLE'].includes(owner)) throw Error('Unexpected lock status')
  return owner
}

export async function runMatch({ssh,sftp,base,python,node},args) {
  const folder=base+'/talap-match'
  const state=()=>ssh('cd '+folder+' || exit 1; if ! flock -n match.lock true; then echo MATCH; elif ! flock -n ../talap-batch/batch.lock true; then echo OTHER; else echo IDLE; fi; cat current.id 2>/dev/null || true; tail -n 3 match.log 2>/dev/null || true')
  if(args.includes('--status')) return console.log(state())
  const mode=args.includes('--pilot')?'pilot':'full'
  const data=await batch(mode)
  const id=data.batchId
  const pull=()=>{
    sftp(['cd '+folder,...['match-results.json','match.log'].map(name=>'get '+name+' '+work+name+'.download')])
    const result=JSON.parse(readFileSync(work+'match-results.json.download','utf8'))
    if(result.batchId!==id || result.total!==data.items.length) throw Error('Wrong match checkpoint')
    for(const name of ['match-results.json','match.log']) renameSync(work+name+'.download',work+name)
    console.log(result.results.length,'/',result.total)
  }
  ssh('mkdir -p '+folder)
  const before=state()
  console.log(before)
  checkOwner(before,id)
  await mkdir(work,{recursive:true})
  await save(work+'match-inputs.json',data)
  if(before.startsWith('IDLE') && !args.includes('--pull')){
    const names=uploads.map(p=>p.split('/').at(-1))
    const suffix='.'+process.pid+'.upload'
    sftp(['cd '+folder,...uploads.map((p,i)=>'put '+p+' '+names[i]+suffix)])
    const moves=names.map(name=>'mv '+name+suffix+' '+name).join(' && ')
    console.log(ssh('cd '+folder+" && flock -n match.lock sh -c '"+moves+' && echo '+id+" >current.id' || exit 1; nohup "+python+' -u match_batch.py >>match.log 2>&1 </dev/null & echo $!'))
  }
  if(args.includes('--start')) return
  let retries=0, cycle=0
  for(;;){
    if(!args.includes('--pull')) await delay(cycle++===0?12000:45000)
    let current
    try {
      current=state()
      console.log(current)
      checkOwner(current,id)
      if(current.startsWith('MATCH') && cycle%3!==0) continue
      pull()
      retries=0
    } catch(err) {
      if(++retries>=3 || args.includes('--pull')) throw err
      console.error(err.message)
      continue
    }
    if(current.startsWith('MATCH')){
      if(args.includes('--pull')) return
      continue
    }
    if(!completed(readFileSync(work+'match.log','utf8'),id)) throw Error('No matching COMPLETE marker')
    node('src/curriculum-match/import.mjs')
    if(mode==='full'){
      node('scripts/evaluate-match.mjs')
      node('src/curriculum-match/check.mjs','--offline','--strict')
    }
    return
  }
}
