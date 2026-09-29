import { createTerminalStream } from './terminalStream.js'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import process from 'node:process'

// Local command launcher for "Command" slides.
// Only exists while the deck is served by `npm run dev` / `npm run preview`
// on this machine — a static build has no way to run local commands.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])
const isLocalHost = (value) => LOCAL_HOSTS.has((value || '').replace(/:\d+$/, ''))
const isLoopbackAddress = (address) => address === '::1' || /^(::ffff:)?127\./.test(address || '')

// Host and Origin are client-supplied: with the dev server exposed via
// --host, a LAN client can simply send "Host: localhost". Only the TCP peer
// address proves the request comes from this machine. The Host check still
// blocks DNS-rebinding pages, and the Origin check blocks cross-site pages;
// same-origin GETs (e.g. EventSource) send no Origin header.
export const isLocalRequest = (req) => {
  if (!isLoopbackAddress(req.socket?.remoteAddress)) return false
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

const killSession = (session) => {
  if (session.done || !session.child.pid) return
  try {
    if (process.platform === 'win32') {
      // shell:true wraps the command in cmd.exe — taskkill /T reaches the real process.
      spawn('taskkill', ['/pid', String(session.child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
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

      const child = spawn(command, [], { shell: true, cwd: cwd || undefined, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] })
      const id = String(nextSessionId++)
      const session = { child, done: false, idleTimer: null, expiryTimer: null }
      const scheduleIdleStop = () => {
        clearTimeout(session.idleTimer)
        if (!session.done) {
          session.idleTimer = setTimeout(() => killSession(session), 15000)
          session.idleTimer.unref?.()
        }
      }
      session.stream = createTerminalStream(scheduleIdleStop)
      scheduleIdleStop()
      sessions.set(id, session)

      child.stdout.setEncoding('utf8')
      child.stderr.setEncoding('utf8')
      child.stdout.on('data', (data) => session.stream.broadcast({ type: 'out', data }))
      child.stderr.on('data', (data) => session.stream.broadcast({ type: 'out', data }))
      const finish = (code) => {
        if (session.done) return
        session.done = true
        clearTimeout(session.idleTimer)
        session.stream.broadcast({ type: 'exit', code })
        session.expiryTimer = setTimeout(() => { session.stream.close(); sessions.delete(id) }, 5 * 60 * 1000)
        session.expiryTimer.unref?.()
      }
      child.on('error', (err) => {
        session.stream.broadcast({ type: 'out', data: `\n[launcher] ${err.message}\n` })
        finish(-1)
      })
      // close follows the final stdout/stderr chunks; exit can arrive before them.
      child.on('close', finish)
      child.stdin.on('error', (err) => session.stream.broadcast({ type: 'out', data: `\n[input] ${err.message}\n` }))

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
    clearTimeout(session.idleTimer)
    session.stream.subscribe(res)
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

const dispose = () => {
  for (const session of sessions.values()) {
    killSession(session)
    session.done = true
    clearTimeout(session.idleTimer)
    clearTimeout(session.expiryTimer)
    session.stream.close()
  }
  sessions.clear()
}

export const commandRunner = () => ({
  name: 'command-runner',
  configureServer(server) {
    server.middlewares.use('/api/run', handleRunRequest)
    server.middlewares.use('/api/term', handleTermRequest)
    server.httpServer?.once('close', dispose)
  },
  configurePreviewServer(server) {
    server.middlewares.use('/api/run', handleRunRequest)
    server.middlewares.use('/api/term', handleTermRequest)
    server.httpServer?.once('close', dispose)
  },
})
