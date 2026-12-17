import { build } from 'vite'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('./', import.meta.url))
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
for (const args of [['src/skill-evidence/check.mjs', '--offline', '--strict'], ['scripts/evaluate.mjs']]) {
  execFileSync(process.execPath, args, { stdio: 'inherit' })
}
const json = (await readFile('skill-evidence.json', 'utf8')).replaceAll('<', '\\u003c')
const { output } = await build({ root, publicDir: false, build: {
  write: false, assetsInlineLimit: Number.MAX_SAFE_INTEGER, cssCodeSplit: false,
  rollupOptions: { output: { inlineDynamicImports: true } }
} })
const js = output.filter(item => item.type === 'chunk')
const css = output.filter(item => item.fileName.endsWith('.css'))
if (js.length !== 1 || css.length !== 1 || /url\(\s*["']?(?!["']?data:)/i.test(css[0].source)) {
  throw Error('Ожидается один скрипт и один стиль со встроенными ресурсами')
}
const template = await readFile(root + 'index.html', 'utf8')
const policy = "default-src 'none'; script-src 'unsafe-inline'; font-src data:; img-src data: blob:; style-src 'unsafe-inline'; connect-src 'none'"
const page = template
  .replace('<head>', () => '<head><meta http-equiv="Content-Security-Policy" content="' + policy + '">')
  .replace('</head>', () => '<style>' + css[0].source + '</style></head>')
  .replace('<script type="module" src="/src/main.tsx"></script>', () =>
    '<script type="application/json" id="talap-analysis">' + json + '</script>' +
    '<script type="module">' + js[0].code.replace(/<\/script/gi, '<\\/script') + '</script>')
if (!page.includes('id="talap-analysis"') || page.includes('src="/src/')) throw Error('Проверьте шаблон страницы')
const path = 'output/skill-evidence/talap.html'
await writeFile(path + '.tmp', page)
await rename(path + '.tmp', path)
console.log(path)
