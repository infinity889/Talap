function validDate(date) {
  const time=Date.parse(date)
  return Number.isFinite(time) && new Date(time).toISOString().slice(0,10)===date
}

export function roleOf(vacancy,roles){
  const found=roles.filter(r=>r.sourceId===vacancy.id)
  const role=found[0]
  const backed=found.length===1 && role.sourceUrl===vacancy.sourceUrl && validDate(role.checkedOn) &&
    role.basis?.trim()
  const direct=backed && role.publisherRole==='direct' && role.verifiedEmployerId===vacancy.employer_id
  const publisherRole=direct?'direct':backed && role.publisherRole==='agency'?'agency':'unknown'
  const sectorVerified=Boolean(backed && role.sectorVerified===true)
  const exclusion=publisherRole==='unknown'?'Нет однозначного подтверждения роли':
    publisherRole==='agency'?'Подбор через посредника':!sectorVerified?'Отрасль не подтверждена':
    vacancy.status==='suspended'?'Приостановленная публикация':null
  return {publisherRole,sectorVerified,verifiedEmployerId:direct?role.verifiedEmployerId:null,
    basis:backed?role.basis:null,checkedOn:backed?role.checkedOn:null,exclusion}
}

export function checkedEvidence(input) {
  const sources=new Map(input.report.vacancies.map(v=>[v.id,v]))
  const groups=new Map(input.groups.flatMap(g=>g.publicationIds.map(id=>[id,g])))
  const roles=new Map([...sources].map(([id,v])=>[id,roleOf(v,input.roles)]))
  const rows=input.market.map(e=>{
    const v=sources.get(e.sourceId), g=groups.get(e.sourceId)
    const f=v?.fragments.find(x=>x.id===e.fragmentId)
    if(!v || !f || !g || !Number.isInteger(e.start) || !Number.isInteger(e.end) ||
      e.start<f.start || e.end>f.end || e.end<=e.start || v.text.slice(e.start,e.end)!==e.quote ||
      e.primaryId!==g.primaryId || g.employer_id!==v.employer_id ||
      e.employer_id!==v.employer_id || e.sourceUrl!==v.sourceUrl || e.status!==v.status ||
      e.origin!=='published' || e.kind!=='action' || e.sourceType!=='vacancy' || e.decision!=='accepted')
      throw Error('Invalid evidence '+e.evidenceId)
    return {...e,...roles.get(v.id)}
  })
  return {rows,roles}
}
