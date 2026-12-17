import { spawnSync } from 'node:child_process'
import { renameSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

process.chdir(fileURLToPath(new URL('../../../../', import.meta.url)))
const base = '/teamspace/studios/this_studio'
const folder = base + '/talap-batch'
const python = base + '/.talap-cpu/venv/bin/python'
const flags = ['-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
  '-o', 'ConnectTimeout=20', '-o', 'ServerAliveInterval=15', '-o', 'ServerAliveCountMax=3']
const local = 'data/skill-evidence/'

function exec(bin, args, input) {
  const r = spawnSync(bin, args, { input, encoding: 'utf8', windowsHide: true, timeout: 120000 })
  if (r.stderr) process.stderr.write(r.stderr)
  if (r.error || r.status !== 0) throw r.error ?? new Error(bin + ' failed ' + r.status + ' ' + r.stdout)
  return r.stdout.trim()
}

const ssh = command => exec('ssh', [...flags, 'lightning', command])
const sftp = lines => exec('sftp', [...flags, '-b', '-', 'lightning'], lines.join('\n') + '\n')
const node = (file,...args) => console.log(exec(process.execPath, [file,...args]))
const inDir = command => ssh('cd ' + folder + ' || exit 1; ' + command)

function status() {
  const info = inDir('if test -e ../talap-match/match.lock && ! flock -n ../talap-match/match.lock true; then echo MATCH; elif flock -n batch.lock true; then echo IDLE; else echo RUNNING; fi; tail -n 4 batch.log 2>/dev/null || true')
  if (info.startsWith('MATCH')) throw Error('Curriculum match owns the CPU. Use match --status.')
  console.log(info)
  return info.split(/\r?\n/).includes('RUNNING')
}

function probe() {
  console.log(ssh('cd ' + base + ' && pwd && nproc && free -h && test -s .talap-cpu/Qwen3-4B-Instruct-2507-Q4_K_M.gguf && ' +
    python + " -c 'import llama_cpp; print(llama_cpp.__version__)' && command -v flock"))
  console.log(sftp(['pwd']))
}

function sync() {
  node('src/skill-evidence/export.mjs')
  ssh('mkdir -p ' + folder)
  if (status()) throw Error('Batch in progress. Use run to attach.')
  const files = ['scripts/talap_batch.py', 'scripts/inference.json', 'fragments.json', local + 'control-inputs.json']
  const puts = files.map(path => 'put ' + path + ' ' + path.split('/').at(-1) + '.upload')
  sftp(['cd ' + folder, ...puts])
  const swaps = files.map(path => path.split('/').at(-1)).map(name => 'mv ' + name + '.upload ' + name)
  inDir("flock -n batch.lock sh -c '" + swaps.join(' && ') + "'")
}

function start() {
  if (status()) return
  console.log(inDir('nohup ' + python + ' -u talap_batch.py >>batch.log 2>&1 </dev/null & echo $!'))
}

function pull(includeControl = false) {
  const files = [['skill-evidence.json', 'partial.json'], ['batch.log', 'batch.log']]
  if (includeControl) files.push(['control-results.json', 'partial-control.json'])
  sftp(['cd ' + folder, ...files.map(([name, dest]) => 'get ' + name + ' ' + local + dest + '.download')])
  for (const [, dest] of files) {
    const path = local + dest
    if (dest.endsWith('.json')) {
      const snapshot = JSON.parse(readFileSync(path + '.download', 'utf8'))
      console.log(dest, snapshot.results.length, '/', snapshot.total)
    }
    renameSync(path + '.download', path)
  }
}

function integrate() {
  node('src/skill-evidence/import.mjs')
  node('scripts/evaluate.mjs')
}

async function run() {
  probe()
  ssh('mkdir -p ' + folder)
  if (!status()) {
    sync()
    start()
  }
  let errors = 0
  for (;;) {
    await delay(45000)
    let busy
    try {
      busy = status()
      pull(!busy || inDir('test -s control-results.json && echo yes || echo no') === 'yes')
      errors = 0
    } catch (error) {
      console.error(error.message)
      if (++errors >= 3) throw Error('Check Studio and logs, then resume')
      continue
    }
    if (!busy) {
      const last = readFileSync(local + 'batch.log', 'utf8').trimEnd().split(/\r?\n/).at(-1)
      if (last !== 'COMPLETE') throw Error('Batch stopped before COMPLETE. Check logs and resume.')
      integrate()
      break
    }
  }
}

async function match() {
  const { runMatch } = await import('./match.mjs')
  await runMatch({ssh,sftp,base,python,node},process.argv.slice(3))
}

const commands = { probe, status, match, logs: () => console.log(inDir('tail -n 35 batch.log')),
  sync, start, pull: () => pull(inDir('test -s control-results.json && echo yes || echo no') === 'yes'),
  import: integrate, run, resume: run }
const cmd = process.argv[2]
try {
  if (!Object.hasOwn(commands, cmd)) throw Error('Choose: ' + Object.keys(commands).join(', '))
  await commands[cmd]()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
