import type { Census } from '../src/wildlife-frame.ts'
import { maxSocketPayloadBytes } from '../src/protocol.ts'
import { hostPace } from './island-clock.ts'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Duplex } from 'node:stream'
import type { Plugin, ViteDevServer } from 'vite'
import { WebSocketServer } from 'ws'
import type { WebSocket } from 'ws'
import { isHaulStep, maxHaulSteps } from '../src/simulation/ore-truck.ts'
import type { FreightAction } from '../src/ore-contracts.ts'
import type { TrialRun } from '../src/live-checkpoints.ts'
import { checkpointSettings, scenarioCatalog } from './scenarios/catalog.ts'
import { createGame, tickSeconds } from './game.ts'
import { islandSaveFile } from './save.ts'
import { createPlaytestMetrics } from './playtest-metrics.ts'
import { createSocketSessions } from './socket-sessions.ts'
import { millisecondsPerSecond } from './host-time.ts'
import { readPlaytestEvent } from '../src/playtest-events.ts'
import { playtestMarkPath } from '../src/playtest-mark.ts'
import { playtestMarkHandler } from './playtest-marks.ts'

const loopback = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const forbidden = 403
const cacheMs = 180

function observatory(read: () => Census | null) {
  let sampled = -Infinity, body = ''
  return (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'GET' || !loopback.has(req.socket.remoteAddress ?? '')
      || !['127.0.0.1', 'localhost', '[::1]'].includes((req.headers.host ?? '').replace(/:[0-9]+$/u, ''))
      || req.headers['sec-fetch-site'] !== 'same-origin' || req.headers['x-island-view'] !== 'wildlife') {
      res.writeHead(forbidden).end()
      return
    }
    const now = performance.now()
    if (now - sampled >= cacheMs) {
      body = JSON.stringify(read())
      sampled = now
    }
    res.setHeader('Content-Type', 'application/json')
    res.end(body)
  }
}

const httpOk = 200
const httpBadRequest = 400
const httpUnauthorized = 401
const httpForbidden = 403
const httpMethodNotAllowed = 405
const httpConflict = 409
const httpContentTooLarge = 413

const maxFreightChoiceLength = 40
const maxFreightBodyLength = 4096
const saveIntervalMs = 2000
const heartbeatIntervalMs = 10_000
export const defaultIslandPort = 5173

function isCommand(value: unknown): value is FreightAction {
  if (!value || typeof value !== 'object') return false
  if (!('revision' in value) || !Number.isSafeInteger(value.revision) || !('action' in value)) return false
  switch (value.action) {
    case 'board': case 'leave': case 'deliver': return true
    case 'accept': case 'load': return 'choice' in value && typeof value.choice === 'string' && value.choice.length <= maxFreightChoiceLength
    case 'drive': return 'steps' in value && Array.isArray(value.steps) && value.steps.length > 0
      && value.steps.length <= maxHaulSteps && value.steps.every(isHaulStep)
    default: return false
  }
}

function freightHandler(freight: ReturnType<typeof createGame>['freight']) {
  return async (request: IncomingMessage, response: ServerResponse) => {
    response.setHeader('Cache-Control', 'no-store')
    response.setHeader('Content-Type', 'application/json')
    const token = /^Bearer ([a-f0-9]{32})$/.exec(request.headers.authorization ?? '')?.[1] ?? ''
    const send = (code: number, error?: string) =>
      response.writeHead(code).end(JSON.stringify({ ...freight.status(token), error }))
    if (request.method === 'GET') {
      send(httpOk)
      return
    }
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'GET, POST')
      send(httpMethodNotAllowed)
      return
    }
    if (!token) {
      send(httpUnauthorized, 'Join Juniper Island to register as a driver.')
      return
    }
    try {
      let body = ''
      for await (const chunk of request) {
        body += chunk
        if (body.length > maxFreightBodyLength) {
          send(httpContentTooLarge)
          return
        }
      }
      const command: unknown = JSON.parse(body)
      if (!isCommand(command)) {
        send(httpBadRequest)
        return
      }
      const error = freight.act(token, command)
      send(error ? httpConflict : httpOk, error)
    }
    catch { send(httpBadRequest) }
  }
}

const privateDirectoryMode = 0o700
const privateFileMode = 0o600

export function openPlaytestMetrics(root: string, port: number) {
  const directory = join(root, '.mission-island', 'metrics')
  const path = join(directory, `host-${port}-${Date.now()}-${process.pid}.jsonl`)
  try {
    mkdirSync(directory, { recursive: true, mode: privateDirectoryMode })
    writeFileSync(path, '', { flag: 'wx', mode: privateFileMode })
  }
  catch (error) {
    console.warn('Could not start Mission Island playtest metrics:', error)
    return
  }
  console.info(`Mission Island playtest metrics: ${path}`)
  let writable = true
  return createPlaytestMetrics((metric) => {
    if (!writable) return
    try {
      appendFileSync(path, JSON.stringify(metric) + '\n', { mode: privateFileMode })
    }
    catch (error) {
      writable = false
      console.warn('Stopped writing Mission Island playtest metrics:', error)
    }
  })
}

function initialTrial(): TrialRun {
  const settings = checkpointSettings(process.env.MISSION_ISLAND_CHECKPOINT ?? scenarioCatalog[0].id, process.env.MISSION_ISLAND_CREW_SIZE ?? '2')
  if (!settings) throw new Error('Unknown MISSION_ISLAND_CHECKPOINT or MISSION_ISLAND_CREW_SIZE. See the live playtest presets in CONTRIBUTING.md.')
  return { ...settings, revision: 1 }
}

// `marks` is set only for the dev server, so `vite preview` never writes playtest marks.
function attachGame(server: NonNullable<ViteDevServer['httpServer']>, middlewares: ViteDevServer['middlewares'], root: string, port: number, trialMode: boolean, marks = false) {
  const archive = trialMode ? undefined : islandSaveFile(root, port, process.env.MISSION_ISLAND_SAVE)
  const metrics = process.env.MISSION_ISLAND_PLAYTEST_METRICS === '1' ? openPlaytestMetrics(root, port) : undefined
  let saveFailed = false
  function checkpoint() {
    if (!archive) return
    try {
      archive.write(game.snapshotForSave())
      saveFailed = false
    }
    catch (error) {
      if (!saveFailed) console.error('Could not save Mission Island:', error)
      saveFailed = true
    }
  }
  let playtest = trialMode ? initialTrial() : undefined
  const saved = archive?.load()
  const dayMinutes = hostPace(process.env.MISSION_ISLAND_DAY_MINUTES, Boolean(saved || trialMode))
  let game = createGame({ save: saved, dayMinutes, checkpoint, playtest, metrics: metrics?.(playtest) })
  middlewares.use('/api/island-wildlife', observatory(() => game.observeWildlife()))
  // Saltwind's survey can read the same bank without reserving a Juniper Island crew slot.
  middlewares.use('/api/crew-bank', (request, response) => {
    response.setHeader('Cache-Control', 'no-store')
    if (request.method !== 'GET') {
      response.writeHead(httpMethodNotAllowed, { Allow: 'GET' }).end()
      return
    }
    response.writeHead(httpOk, { 'Content-Type': 'application/json' }).end(JSON.stringify({ crewCoins: game.crewCoins }))
  })
  middlewares.use('/api/slatecliff-freight', (request, response) => {
    void freightHandler(game.freight)(request, response)
  })
  let sessions = createSocketSessions(game, trialMode ? scenarioCatalog : undefined)
  const sockets = new WebSocketServer({ noServer: true, maxPayload: maxSocketPayloadBytes })
  const live = new Set<WebSocket>()
  // Playtest controls answer only a crewmate who has joined this host.
  function crewRequest(req: IncomingMessage, res: ServerResponse) {
    res.setHeader('Cache-Control', 'no-store')
    const stop = (code: number, text: string) => {
      res.writeHead(code).end(text)
    }
    if (req.method !== 'POST') return stop(httpMethodNotAllowed, 'Use POST.')
    const seats = sessions.seats()
    if (!seats.some((seat) => req.headers.authorization === 'Bearer ' + seat.token)) return stop(httpForbidden, 'Join the crew first.')
    const token = seats.find((seat) => req.headers.authorization === 'Bearer ' + seat.token)?.token
    return { stop, seats, token, args: new URL(req.url ?? '/', 'http://localhost').searchParams }
  }
  if (marks) middlewares.use(playtestMarkPath, playtestMarkHandler(root, (authorization) => sessions.seats().some((seat) => authorization === 'Bearer ' + seat.token)))
  if (trialMode) middlewares.use('/api/playtest-event', (req, res) => {
    const request = crewRequest(req, res)
    if (!request) return
    const event = readPlaytestEvent(request.args)
    if (!event) return request.stop(httpBadRequest, 'Unknown event or choice.')
    const result = game.playtestEvent(event, request.token)
    request.stop(result.ok ? httpOk : httpConflict, result.text)
  })
  if (trialMode) middlewares.use('/api/live-checkpoint', (req, res) => {
    const request = crewRequest(req, res)
    if (!request) return
    const { stop, seats, args } = request
    const settings = checkpointSettings(args.get('checkpoint'), args.get('seats'))
    if (!settings) return stop(httpBadRequest, 'Unknown checkpoint or crew size.')
    if (String(playtest!.revision) !== args.get('revision')) return stop(httpConflict, 'Another player already restarted the checkpoint.')
    if (settings.seats === 1 && seats.length > 1) return stop(httpConflict, 'Both seats are occupied. Leave one game before starting solo.')
    playtest = { ...settings, revision: playtest!.revision + 1 }
    game = createGame({ playtest, dayMinutes, metrics: metrics?.(playtest) })
    // Reserve the connected players’ roles in their existing order while both browsers reconnect.
    for (const seat of seats) {
      const reserved = game.join(seat.token, () => {})
      if (reserved.type === 'joined') reserved.disconnect()
    }
    sessions = createSocketSessions(game, scenarioCatalog)
    for (const socket of sockets.clients) socket.terminate()
    stop(httpOk, 'Checkpoint restarted for the crew.')
  })
  const timer = setInterval(() => sessions.tick(), tickSeconds * millisecondsPerSecond)
  const saving = archive && setInterval(checkpoint, saveIntervalMs)
  const heartbeat = setInterval(() => {
    for (const socket of sockets.clients) {
      if (!live.delete(socket)) socket.terminate()
      else socket.ping()
    }
  }, heartbeatIntervalMs)
  sockets.on('connection', (socket) => {
    live.add(socket)
    socket.on('pong', () => live.add(socket))
    socket.on('close', () => live.delete(socket))
    sessions.connect(socket)
  })
  server.on('upgrade', (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    if (request.url !== '/play') return
    const origin = request.headers.origin
    if (origin !== undefined && origin !== `http://${request.headers.host}`
      && origin !== `https://${request.headers.host}`) {
      socket.destroy()
      return
    }
    sockets.handleUpgrade(request, socket, head, (ws) => sockets.emit('connection', ws))
  })
  server.on('close', () => {
    clearInterval(timer)
    clearInterval(heartbeat)
    clearInterval(saving)
    checkpoint()
    for (const socket of sockets.clients) socket.terminate()
    sockets.close()
  })
}

function serveLanInvites(server: Pick<ViteDevServer, 'middlewares' | 'resolvedUrls'>) {
  server.middlewares.use('/api/lan-invite', (_request, response) => {
    response.writeHead(httpOk, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    response.end(JSON.stringify(server.resolvedUrls?.network ?? []))
  })
}

export function multiplayer(): Plugin {
  return {
    name: 'mission-island-multiplayer',
    configureServer(server) {
      serveLanInvites(server)
      if (server.httpServer) attachGame(server.httpServer, server.middlewares, server.config.root, server.config.server.port ?? defaultIslandPort, server.config.mode === 'playtest', true)
    },
    configurePreviewServer(server) {
      serveLanInvites(server)
      attachGame(server.httpServer, server.middlewares, server.config.root, server.config.preview.port ?? defaultIslandPort, server.config.mode === 'playtest')
    },
  }
}
