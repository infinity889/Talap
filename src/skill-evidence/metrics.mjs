export function score(rows) {
  let tp = 0, fp = 0, fn = 0
  for (const row of rows) {
    const expected = new Set(row.expected)
    const predicted = new Set(row.predicted)
    const misplaced = new Set(row.wrongContext)
    for (const id of predicted) expected.has(id) && !misplaced.has(id) ? tp++ : fp++
    for (const id of expected) if (!predicted.has(id) || misplaced.has(id)) fn++
  }
  const ratio = (n,d) => d ? n/d : null
  const precision = ratio(tp,tp+fp)
  const recall = ratio(tp,tp+fn)
  return { documents: rows.length, tp, fp, fn, precision, recall, f1: ratio(2*tp,2*tp+fp+fn),
    pass: precision >= 0.9 && recall >= 0.8 }
}
