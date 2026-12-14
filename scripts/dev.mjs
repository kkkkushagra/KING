import { spawn } from 'node:child_process'
import { watch } from 'node:fs'
import path from 'node:path'
import { library, syncLibrary } from './sync-library.mjs'

await syncLibrary()
let pending
let running = Promise.resolve()

function scheduleSync() {
  clearTimeout(pending)
  pending = setTimeout(() => {
    running = running.then(() => syncLibrary({ quiet: true })).catch(console.error)
  }, 250)
}

const watchers = []
for (const directory of [library, 'content']) {
  try {
    const watcher = watch(directory, { recursive: true }, scheduleSync)
    watcher.on('error', console.error)
    watchers.push(watcher)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

const server = spawn(process.execPath, [path.resolve('node_modules/next/dist/bin/next'), 'dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
})

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.kill(signal))
server.on('exit', (code) => {
  clearTimeout(pending)
  for (const watcher of watchers) watcher.close()
  process.exitCode = code ?? 0
})
