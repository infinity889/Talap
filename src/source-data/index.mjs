import { loadCore } from './core.mjs'
import { checkDemo } from './demo-plc.mjs'

export async function loadSourceData(directory) {
  const data = await loadCore(directory)
  checkDemo(data)
  return data
}

export function loadAnalysisSources(directory, supplements = []) {
  return loadCore(directory, { analysis: true, supplements })
}
