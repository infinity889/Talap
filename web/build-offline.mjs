import { build } from 'vite'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prepare } from './prepare-snapshot.mjs'

const POLICY =
  "default-src 'none'; script-src 'unsafe-inline'; font-src data:; img-src data: blob:; style-src 'unsafe-inline'; connect-src 'none'"

export function assembleOfflineHtml(template, jsCode, cssSource, snapshotKey) {
  if (/url\(\s*["']?(?!["']?data:)/i.test(cssSource)) {
    throw Error('Ожидается один стиль со встроенными ресурсами')
  }
  const safeCss = cssSource.replace(/<\/(style)/gi, '<\\/$1')
  const safeJs = jsCode.replace(/<\/(script)/gi, '<\\/$1')
  const page = template
    .replace('<head>', () => `<head><meta http-equiv="Content-Security-Policy" content="${POLICY}">`)
    .replace('</head>', () => `<style>${safeCss}</style></head>`)
    .replace(
      '<script type="module" src="/src/main.tsx"></script>',
      () => `<script type="module">${safeJs}</script>`
    )
  verifyOfflineHtml(page, snapshotKey)
  return page
}

export function verifyOfflineHtml(page, snapshotKey) {
  if (page.includes('src="/src/') || page.includes('id="talap-analysis"')) {
    throw Error('Проверьте шаблон страницы')
  }
  if (!page.includes("connect-src 'none'") || !page.includes("default-src 'none'")) {
    throw Error('Отсутствует политика автономности CSP')
  }
  if ((page.match(/<\/script/gi) ?? []).length !== 2) {
    throw Error('Обнаружен неэкранированный закрывающий тег script')
  }
  if (snapshotKey && page.split(snapshotKey).length !== 2) {
    throw Error('Снимок должен быть включён в страницу ровно один раз')
  }
}

export async function buildOffline({
  outputPath = 'output/skill-evidence/talap.html',
  prepareFn = prepare
} = {}) {
  const root = fileURLToPath(new URL('./', import.meta.url))
  const pack = await prepareFn()
  const { output } = await build({
    root,
    publicDir: false,
    logLevel: 'silent',
    build: {
      write: false,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
      cssCodeSplit: false,
      rollupOptions: { output: { inlineDynamicImports: true } }
    }
  })
  const js = output.filter((item) => item.type === 'chunk')
  const css = output.filter((item) => item.fileName.endsWith('.css'))
  if (js.length !== 1 || css.length !== 1) {
    throw Error('Ожидается один скрипт и один стиль со встроенными ресурсами')
  }
  const template = await readFile(root + 'index.html', 'utf8')
  const page = assembleOfflineHtml(template, js[0].code, css[0].source, pack.meta.snapshotKey)
  await mkdir(dirname(outputPath), { recursive: true })
  const tmpPath = outputPath + '.tmp'
  try {
    await writeFile(tmpPath, page, 'utf8')
    const written = await readFile(tmpPath, 'utf8')
    verifyOfflineHtml(written, pack.meta.snapshotKey)
    await rename(tmpPath, outputPath)
  } catch (error) {
    await rm(tmpPath, { force: true }).catch(() => {})
    throw error
  }
  return { outputPath, pack }
}

if (import.meta.main) {
  process.chdir(fileURLToPath(new URL('../', import.meta.url)))
  const { outputPath } = await buildOffline()
  console.log(outputPath)
}
