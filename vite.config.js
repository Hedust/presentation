import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import process from 'node:process'

// Local command launcher for "Command" slides.
// Only exists while the deck is served by `npm run dev` / `npm run preview`
// on this machine — a static build has no way to run local commands.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
const isLocalHost = (value) => LOCAL_HOSTS.has((value || '').replace(/:\d+$/, ''))

// Same-origin GETs (e.g. EventSource) send no Origin header, so a missing
// Origin alone can't be trusted — the Host check is what blocks LAN clients
// and DNS-rebinding pages when the dev server is exposed via --host.
const isLocalRequest = (req) => {
  if (!isLocalHost(req.headers.host)) return false
  const origin = req.headers.origin
  if (!origin) return true
  try { return isLocalHost(new URL(origin).host) } catch { return false }
}

const readJsonBody = (req) => new Promise((resolve, reject) => {
  let body = ''
  req.on('data', (chunk) => { body += chunk })
  req.on('end', () => {
    try { resolve(JSON.parse(body || '{}')) } catch (err) { reject(err) }
  })
})

const sendJson = (res, status, payload) => {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(payload))
}

/* ── Fire-and-forget launcher (detached, e.g. `start cmd /k ...`) ── */
const handleRunRequest = async (req, res) => {
  if (req.method !== 'POST') { res.statusCode = 405; return res.end() }
  if (!isLocalRequest(req)) return sendJson(res, 403, { error: 'Local requests only' })

  try {
    const { command, cwd } = await readJsonBody(req)
    if (typeof command !== 'string' || !command.trim()) return sendJson(res, 400, { error: 'No command provided' })
    if (cwd && !existsSync(cwd)) return sendJson(res, 400, { error: `Working directory not found: ${cwd}` })

    const child = spawn(command, [], { shell: true, cwd: cwd || undefined, detached: true, stdio: 'ignore' })
    child.on('error', (err) => console.error('[command-runner] spawn failed:', err.message))
    child.unref()

    console.log(`[command-runner] launched: ${command}${cwd ? ` (in ${cwd})` : ''}`)
    sendJson(res, 200, { ok: true })
  } catch (err) {
    sendJson(res, 400, { error: err.message })
  }
}

/* ── Embedded terminal sessions (piped stdio, streamed via SSE) ──── */
const sessions = new Map() // id -> { child, subscribers: Set<res>, buffer: [], done }
let nextSessionId = 1

const broadcast = (session, payload) => {
  const frame = `data: ${JSON.stringify(payload)}\n\n`
  session.buffer.push(frame)
  // Cap replay buffer so long-running programs don't hoard memory.
  if (session.buffer.length > 500) session.buffer.splice(0, session.buffer.length - 500)
  for (const sub of session.subscribers) sub.write(frame)
}

const killSession = (session) => {
  if (session.done) return
  try {
    if (process.platform === 'win32') {
      // shell:true wraps the command in cmd.exe — taskkill /T reaches the real process.
      spawn('taskkill', ['/pid', String(session.child.pid), '/T', '/F'], { shell: true, stdio: 'ignore' })
    } else {
      session.child.kill('SIGTERM')
    }
  } catch { /* already gone */ }
}

const handleTermRequest = async (req, res) => {
  if (!isLocalRequest(req)) return sendJson(res, 403, { error: 'Local requests only' })
  const url = new URL(req.url, 'http://localhost')

  if (url.pathname === '/start' && req.method === 'POST') {
    try {
      const { command, cwd } = await readJsonBody(req)
      if (typeof command !== 'string' || !command.trim()) return sendJson(res, 400, { error: 'No command provided' })
      if (cwd && !existsSync(cwd)) return sendJson(res, 400, { error: `Working directory not found: ${cwd}` })

      const child = spawn(command, [], { shell: true, cwd: cwd || undefined, stdio: ['pipe', 'pipe', 'pipe'] })
      const id = String(nextSessionId++)
      const session = { child, subscribers: new Set(), buffer: [], done: false }
      sessions.set(id, session)

      child.stdout.on('data', (chunk) => broadcast(session, { type: 'out', data: chunk.toString() }))
      child.stderr.on('data', (chunk) => broadcast(session, { type: 'out', data: chunk.toString() }))
      child.on('error', (err) => broadcast(session, { type: 'out', data: `\n[launcher] ${err.message}\n` }))
      child.on('exit', (code) => {
        session.done = true
        broadcast(session, { type: 'exit', code })
        setTimeout(() => sessions.delete(id), 5 * 60 * 1000)
      })

      console.log(`[command-runner] terminal session ${id}: ${command}${cwd ? ` (in ${cwd})` : ''}`)
      return sendJson(res, 200, { ok: true, id })
    } catch (err) {
      return sendJson(res, 400, { error: err.message })
    }
  }

  if (url.pathname === '/stream' && req.method === 'GET') {
    const session = sessions.get(url.searchParams.get('id'))
    if (!session) return sendJson(res, 404, { error: 'Unknown session' })
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    })
    for (const frame of session.buffer) res.write(frame)
    session.subscribers.add(res)
    req.on('close', () => session.subscribers.delete(res))
    return undefined
  }

  if (url.pathname === '/input' && req.method === 'POST') {
    try {
      const { id, data } = await readJsonBody(req)
      const session = sessions.get(id)
      if (!session || session.done) return sendJson(res, 404, { error: 'Session is not running' })
      session.child.stdin.write(`${data ?? ''}\n`)
      return sendJson(res, 200, { ok: true })
    } catch (err) {
      return sendJson(res, 400, { error: err.message })
    }
  }

  if (url.pathname === '/kill' && req.method === 'POST') {
    try {
      const { id } = await readJsonBody(req)
      const session = sessions.get(id)
      if (session) killSession(session)
      return sendJson(res, 200, { ok: true })
    } catch (err) {
      return sendJson(res, 400, { error: err.message })
    }
  }

  res.statusCode = 404
  res.end()
}

const commandRunner = () => ({
  name: 'command-runner',
  configureServer(server) {
    server.middlewares.use('/api/run', handleRunRequest)
    server.middlewares.use('/api/term', handleTermRequest)
  },
  configurePreviewServer(server) {
    server.middlewares.use('/api/run', handleRunRequest)
    server.middlewares.use('/api/term', handleTermRequest)
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), commandRunner()],
})
