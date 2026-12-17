import { lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import type { Plugin, ViteDevServer } from 'vite'
import { readRoadLayouts, roadsSource } from '../src/road-layout-source.ts'
import { joinStoryFiles, serializeStoryDraft, splitStoryFiles, storyFilenames, validateStoryDraft } from '../src/storylines/authoring.ts'
import type { StoryDraft } from '../src/storylines/model.ts'
import { roadSavePath, storyFileBytes, storySavePath, workbenchSaveHeader } from '../src/workbench-save-contract.ts'

// Lets the Workbench save straight into the source tree while the
// dev server runs. Only known project files are writable and only for a
// request that passes three checks. The loopback check keeps other computers on
// the LAN out. The Workbench's own header makes a browser preflight the request,
// but Vite's dev CORS middleware grants preflights to any localhost page, so the
// header alone does not stop another local site. The same-origin check does: a
// browser sets `Origin` and `Sec-Fetch-Site` itself, and no page can change them,
// and the Host must be a loopback name, which keeps DNS-rebinding pages out.

const roadsFile = 'src/worlds/starter/layout/roads.ts'
const roadBodyBytes = 262_144
// Two compact drafts and the JSON object wrapping them.
const storyBodyBytes = storyFileBytes + storyFileBytes + Buffer.byteLength('{"baseline":,"draft":}')
const httpOk = 204
const httpBadRequest = 400
const httpForbidden = 403
const httpConflict = 409
const httpTooLarge = 413
const httpServerError = 500

// Writes a file whole or not at all: the text goes to a temporary file beside it, which is then
// renamed over it. Vite, the type check and the bakes never read a half-written roads.ts, and a
// failed write leaves the old one in place.
export function writeFileAtomically(path: string, text: string) {
  const temporary = `${path}.${process.pid}.tmp`
  try {
    writeFileSync(temporary, text)
    renameSync(temporary, path)
  }
  catch (error) {
    rmSync(temporary, { force: true })
    throw error
  }
}
// A browser names the page that sent a request in `Origin` and, in current browsers,
// says whether it is this site in `Sec-Fetch-Site`. Either must say it is this server,
// and the server must have been reached by a loopback name. A page on another domain
// that rebinds its DNS to 127.0.0.1 is "same-origin" with itself, so the Host check is
// what refuses it here; Vite's own host check refuses it too, but only while the config
// leaves `allowedHosts` and `https` unset.
const loopbackNames = new Set(['localhost', '127.0.0.1', '[::1]'])
// The name part of a Host header, without its port: `[::1]:5173` gives `[::1]`.
const hostName = (host: string) => host.startsWith('[') ? host.slice(0, host.indexOf(']') + 1) : host.split(':')[0]
export function fromThisSite({ headers }: Pick<IncomingMessage, 'headers'>) {
  const { origin, host } = headers
  if (!host || !loopbackNames.has(hostName(host))) return false
  if (headers['sec-fetch-site'] === 'same-origin') return true
  return origin === `http://${host}` || origin === `https://${host}`
}

export function fromThisComputer(request: Pick<IncomingMessage, 'socket'>) {
  const address = request.socket.remoteAddress ?? ''
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1'
}

function reply(response: ServerResponse, status: number, message = '') {
  response.statusCode = status
  response.setHeader('content-type', 'text/plain; charset=utf-8')
  response.end(message)
}

const stories = 'src/worlds/starter/storylines'

function readSource(directory: string, name: string) {
  const path = join(directory, name)
  if (!lstatSync(path).isFile()) throw new Error('Expected a regular file for ' + name)
  return readFileSync(path, 'utf8')
}

// Stage all writes and backups before the first rename. Roll back synchronous
// failures in reverse order. A process crash can leave the staging directory
// behind, in which case further saves stop until the author checks the files.
class RecoveryRequired extends Error {}

function publish(directory: string, stage: string, before: Record<string, string>, after: Record<string, string>, changed: string[]) {
  const installed: string[] = []
  const backup = (name: string) => join(stage, name + '.original')
  for (const name of changed) {
    writeFileSync(backup(name), before[name], { flag: 'wx' })
    writeFileSync(join(stage, name), after[name], { flag: 'wx' })
  }
  try {
    for (const name of changed) {
      if (readSource(directory, name) !== before[name]) throw new Error(name + ' changed during save.')
      renameSync(join(stage, name), join(directory, name))
      installed.push(name)
    }
  }
  catch (error) {
    let incomplete = false
    for (const name of installed.reverse()) {
      try {
        if (readSource(directory, name) === after[name]) renameSync(backup(name), join(directory, name))
        else incomplete = true
      }
      catch {
        incomplete = true
      }
    }
    if (incomplete) throw new RecoveryRequired('Check partially saved files. Backups retained in ' + stage)
    throw error
  }
}

function saveStories(root: string, body: string, response: ServerResponse, server: ViteDevServer) {
  let request: { baseline: StoryDraft, draft: StoryDraft }
  let baseline: Record<string, string>
  try {
    request = JSON.parse(body) as typeof request
    baseline = splitStoryFiles(request.baseline)
  }
  catch {
    return reply(response, httpBadRequest, 'Invalid story save or project baseline.')
  }
  const directory = join(realpathSync(root), stories)
  if (realpathSync(directory) !== directory) throw new Error('Refusing to save through a linked story directory.')
  const stage = join(directory, '.workbench-save')
  mkdirSync(stage)
  let keepBackups = false
  let paths: string[] = []
  try {
    const before = Object.fromEntries(storyFilenames.map((name) => [name, readSource(directory, name)]))
    const project = joinStoryFiles(before)
    const disk = splitStoryFiles(project)
    if (storyFilenames.some((name) => disk[name] !== baseline[name])) {
      return reply(response, httpConflict, 'Project changed. Export your draft and reload before merging your edits.')
    }
    const [error] = validateStoryDraft(request.draft, project)
    if (error) return reply(response, httpBadRequest, error.path + ' · ' + error.message)
    if (Buffer.byteLength(serializeStoryDraft(request.draft)) > storyFileBytes) {
      return reply(response, httpTooLarge, 'Reduce the story draft to 1 MiB before saving.')
    }
    const after = splitStoryFiles(request.draft)
    const changed = storyFilenames.filter((name) => disk[name] !== after[name])
    if (changed.some((name) => before[name] !== disk[name])) {
      return reply(response, httpConflict, 'Edited files have custom formatting. Export and merge manually.')
    }
    if (!changed.length) return reply(response, httpOk)
    // Each JSON import is a Vite config dependency. Restarting once per
    // file can interrupt the browser mid-reload. The new server watches
    // all files again. On a failed write keep the current watcher active.
    paths = changed.map((name) => join(directory, name))
    server.watcher.unwatch(paths)
    publish(directory, stage, before, after, changed)
  }
  catch (error) {
    keepBackups = error instanceof RecoveryRequired
    if (paths.length) server.watcher.add(paths)
    throw error
  }
  finally {
    if (!keepBackups) {
      try {
        rmSync(stage, { recursive: true, force: true })
      }
      catch (error) {
        // Cleanup cannot undo a publish or change a reply already sent.
        server.config.logger.error('Story saves blocked until you check and move ' + stage + '. ' + String(error))
      }
    }
  }
  reply(response, httpOk)
  void server.restart().catch((error: unknown) => {
    server.watcher.add(paths)
    server.config.logger.error('Story files saved. Restart the dev server to load them. ' + String(error))
  })
}

function saveRoads(root: string, body: string, response: ServerResponse) {
  const roads = readRoadLayouts(body)
  if (typeof roads === 'string') return reply(response, httpBadRequest, roads)
  writeFileAtomically(join(root, roadsFile), roadsSource(roads))
  reply(response, httpOk)
}

export function workbenchSave(root: string): Plugin {
  return {
    name: 'mission-island-workbench-save',
    apply: 'serve',
    configureServer(server) {
      function register(path: string, save: typeof saveStories, maxBodyBytes: number) {
        server.middlewares.use(path, (request, response) => {
          if (request.method !== 'POST' || request.headers[workbenchSaveHeader] !== 'save' || !fromThisComputer(request)) {
            reply(response, httpForbidden, 'Workbench saves are accepted only from this computer.')
            return
          }
          if (!fromThisSite(request)) {
            reply(response, httpForbidden, 'Workbench saves are accepted only from the Workbench on this dev server.')
            return
          }
          let body = ''
          let bytes = 0
          request.setEncoding('utf8')
          request.on('data', (chunk: string) => {
            bytes += Buffer.byteLength(chunk)
            if (bytes <= maxBodyBytes) body += chunk
          })
          request.on('end', () => {
            if (bytes > maxBodyBytes) return reply(response, httpTooLarge, 'The save is too large.')
            try {
              save(root, body, response, server)
            }
            catch (error) {
              reply(response, httpServerError, String(error))
            }
          })
        })
      }
      register(roadSavePath, saveRoads, roadBodyBytes)
      register(storySavePath, saveStories, storyBodyBytes)
    },
  }
}
