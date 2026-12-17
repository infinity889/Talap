import { compare } from '../analysis-input.mjs'
export function rank(groups,complete=true) {
  const sorted=groups.map(g=>({...g,score:[g.activeEmployers.length,g.verifiedEmployers.length,g.eligibleGroups.length]}))
  sorted.sort((a,b)=>complete ? b.score[0]-a.score[0] || b.score[1]-a.score[1] ||
    b.score[2]-a.score[2] || compare(a.conceptId,b.conceptId) : compare(a.conceptId,b.conceptId))
  return sorted.map((g,i)=>({
    ...g,rank:complete && g.eligibleGroups.length ? i+1 : null,
    note:!complete?'Не все источники обработаны':!g.eligibleGroups.length?'Только приостановленные публикации':
      !g.verifiedEmployers.length?'Прямых нанимателей не подтверждено':
      !g.activeEmployers.length?'Прямые подтверждения только в архиве':null
  }))
}
