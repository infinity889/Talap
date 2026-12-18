import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assembleOfflineHtml, buildOffline } from '../build-offline.mjs'

process.chdir(fileURLToPath(new URL('../../', import.meta.url)))

test('W13 offline build embeds prepared release once without changing upstream reports', async () => {
  const upstream = [
    'skill-evidence.json',
    'output/analysis.json',
    'output/recommendation/report.json',
    'output/curriculum-match/report.json',
    'output/employer-demand/report.json'
  ]
  const snapshotBefore = upstream.map((path) => readFileSync(path, 'utf8'))

  const { outputPath, pack } = await buildOffline()
  const html = readFileSync(outputPath, 'utf8')

  assert.deepEqual(
    upstream.map((path) => readFileSync(path, 'utf8')),
    snapshotBefore
  )
  assert.ok(html.includes("connect-src 'none'"))
  assert.ok(html.includes("default-src 'none'"))
  assert.ok(html.includes('talap-web-1'))
  assert.ok(html.includes(pack.meta.recommendationKey))
  assert.equal(html.split(pack.meta.snapshotKey).length, 2)
  assert.equal(html.includes('id="talap-analysis"'), false)
  assert.equal(html.includes('src="/src/'), false)
  assert.equal(/<script[^>]+src=["']https?:/i.test(html), false)
  assert.equal(/<link[^>]+href=["']https?:/i.test(html), false)
  assert.equal((html.match(/<\/script/gi) ?? []).length, 2)
})

test('W13 offline build escapes closing script tags and preserves previous HTML on error', async () => {
  const template = readFileSync('web/index.html', 'utf8')
  const key = 'test-key-123'
  const payload = JSON.stringify({
    meta: { snapshotKey: key },
    text: '</script><img src=x onerror=alert(1)></SCRIPT>'
  })
  const page = assembleOfflineHtml(
    template,
    `const initial=${JSON.stringify(payload)};console.log(initial);`,
    'body{color:black}',
    key
  )
  assert.equal((page.match(/<\/script/gi) ?? []).length, 2)
  assert.ok(page.includes('<\\/script><img src=x onerror=alert(1)><\\/SCRIPT>'))

  const dir = mkdtempSync(join(tmpdir(), 'talap-offline-'))
  try {
    const out = join(dir, 'talap.html')
    writeFileSync(out, 'KEEP_PREVIOUS_HTML', 'utf8')
    await assert.rejects(
      () =>
        buildOffline({
          outputPath: out,
          prepareFn: async () => {
            throw Error('broken release')
          }
        }),
      /broken release/
    )
    assert.equal(readFileSync(out, 'utf8'), 'KEEP_PREVIOUS_HTML')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
