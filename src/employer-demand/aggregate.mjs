import { summarize } from '../skill-evidence/report.mjs'
import { distinct } from '../analysis-input.mjs'

const statuses=['active','archived','suspended']
const roles=['direct','agency','unknown']
function filter(value,allowed) {
  if(value===undefined) return distinct(allowed)
  if(!Array.isArray(value) || value.some(x=>!allowed.includes(x))) throw Error('Invalid filter '+value)
  return distinct(value)
}

export function select(options={}) {
  return {statuses:filter(options.statuses,statuses),roles:filter(options.roles,roles)}
}
export function matches(row,filters) {
  return filters.statuses.includes(row.status) && filters.roles.includes(row.publisherRole)
}
export function aggregate(evidence,options={}) {
  const filters=select(options)
  const selected=evidence.filter(r=>matches(r,filters) && r.origin==='published' &&
    r.decision==='accepted' && r.kind==='action' && r.sourceType==='vacancy')
  return summarize(selected).map(group=>{
    const activeEmployers=group.verifiedByStatus.active
    const eligibleGroups=distinct([...group.byStatus.active,...group.byStatus.archived])
    const lists={publications:group.publications,groups:group.groups,publishers:group.publishers,
      verifiedEmployers:group.verifiedEmployers,activeEmployers}
    const counts=Object.fromEntries(Object.entries(lists).map(([key,list])=>[key,list.length]))
    return {...group,activeEmployers,eligibleGroups,counts}
  })
}
