import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../src/source-data/check.mjs', import.meta.url))

export function runCheck(dir) {
  return spawnSync(process.execPath, [cli, dir], { encoding: 'utf8' })
}

// Только тесты. Адреса .invalid и названия не представляют реальные публикации.
export function fixture(size = 20, count = 3) {
  const employers = ['А', 'Б', 'В'].map(letter => ({
    employer_id: 'org-' + letter, name: 'ТОО «Тест ' + letter + '»', aliases: []
  }))
  const vacancies = Array.from({ length: size }, (_, i) => {
    const org = employers[i % 3]
    const quote = i < 2 ? 'Диагностика ПЛК' : 'Настройка датчика'
    const prefix = 'Өлшеу 🔧\r\n'
    return {
      id: 'v' + i, origin: 'published', employer: org.name, employer_id: org.employer_id,
      sourceUrl: 'https://test.invalid/jobs?id=' + i, publishedOn: null, capturedOn: '2026-12-17',
      status: 'archived', region: 'Атырауская область', location: 'Тест', title: 'Техник',
      relevance: 'Тест', text: prefix + quote + ' ' + i,
      fragments: [{ id: 'f' + i, start: prefix.length, end: prefix.length + quote.length,
        quote, plcDiagnosisConfirmed: i < 2 }]
    }
  })
  const modules = Array.from({ length: count }, (_, i) => ({
    id: 'm' + i, origin: 'example', title: 'Измерения', specialtyCode: '07140100',
    qualificationCode: '4S07140102', outcomes: [{ id: 'o' + i, text: 'Измерить ток',
      action: 'измерить', object: 'ток', criterion: 'в пределах допуска' }]
  }))
  const reviews = [1, 2, 3].map(i => ({
    id: 'r' + i, origin: 'example', text: 'Тест',
    fragments: [{ id: 'rf' + i, quote: 'Тест', start: 0, end: 4 }]
  }))
  return { employers, vacancies, modules, reviews }
}

export async function writeFixture(t, data = fixture()) {
  const dir = await mkdtemp(join(tmpdir(), 'talap-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  for (const [key, records] of Object.entries(data)) {
    await writeFile(join(dir, key + '.json'), JSON.stringify(records))
  }
  return dir
}
