import assert from 'node:assert/strict'
import fs, { rmSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { joinStoryFiles, newStoryOffer, splitStoryFiles, storyDraft, storyFilenames, storyResidents } from '../src/storylines/authoring.ts'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fromThisComputer, fromThisSite, workbenchSave, writeFileAtomically } from '../server/workbench-save.ts'
import { readRoadLayouts, roadsSource } from '../src/road-layout-source.ts'
import { gradedRoadKinds } from '../src/assets/geometry/road-kinds.ts'
import { roadSavePath, storySavePath, workbenchSaveHeader } from '../src/workbench-save-contract.ts'

const road = { id: 'fire-road', name: 'Highwood fire road', kind: 'fire-road', points: [{ x: 12, z: 20 }, { x: -40.123, z: 150 }], bends: [3.456] }

test('road layouts are validated before anything is written', () => {
  assert.deepEqual(readRoadLayouts(JSON.stringify([road])), [{ ...road, points: [{ x: 12, z: 20 }, { x: -40.12, z: 150 }], bends: [3.46] }])
  for (const [body, reason] of [
    ['not json', 'JSON'],
    [JSON.stringify({}), 'list'],
    [JSON.stringify([{ ...road, id: '../escape' }]), 'id'],
    [JSON.stringify([{ ...road, kind: 'motorway' }]), 'kind'],
    // Inherited names and the village's paved kind are not kinds the designer lays.
    [JSON.stringify([{ ...road, kind: 'toString' }]), 'Highwood fire road has an unknown kind'],
    [JSON.stringify([{ ...road, kind: 'paved' }]), 'Highwood fire road has an unknown kind'],
    [JSON.stringify([{ ...road, name: '' }]), 'road 1 needs a name'],
    [JSON.stringify([{ ...road, points: [road.points[0], { x: 1e6, z: 0 }] }]), 'Highwood fire road has dot 2 off the island'],
    // Dots that round to one spot leave no length to sample.
    [JSON.stringify([{ ...road, points: [{ x: 0, z: 0 }, { x: 0.004, z: 0.004 }] }]), 'Highwood fire road has no length: its dots are all in one place'],
    [JSON.stringify([{ ...road, points: [{ x: 0, z: 0 }] }]), 'dots'],
    [JSON.stringify([{ ...road, points: [{ x: 0, z: 0 }, { x: 1e9, z: 0 }] }]), 'off the island'],
    [JSON.stringify([{ ...road, bends: [] }]), 'bend'],
    [JSON.stringify([{ ...road, maxGrade: [0.9] }]), 'grade'],
    [JSON.stringify([road, road]), 'unique: Highwood fire road and Highwood fire road'],
  ]) {
    const result = readRoadLayouts(body)
    assert.equal(typeof result, 'string')
    assert.match(result, new RegExp(reason))
  }
})

test('the saved source is the layout module the game reads', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'roads-'))
  const file = join(dir, 'roads.ts')
  writeFileSync(file, roadsSource([{ ...road, name: 'Bob\'s "road"', maxGrade: [0.18] }]))
  const { starterRoads } = await import(file)
  assert.equal(starterRoads[0].name, 'Bob\'s "road"')
  assert.deepEqual(starterRoads[0].maxGrade, [0.18])
  assert.match(roadsSource([]), /starterRoads: readonly StarterRoadLayout\[\] = \[\]/)
  assert.match(roadsSource([]), new RegExp(`kind: ${gradedRoadKinds.map((kind) => `'${kind}'`).join(' \\| ')}\n`), 'the kind type is written from the graded road kinds')
})

test('the checked-in road layout matches what a save would write', () => {
  const source = readFileSync(join(import.meta.dirname, '../src/worlds/starter/layout/roads.ts'), 'utf8')
  const header = roadsSource([]).split('export const starterRoads')[0]
  assert.ok(source.startsWith(header), 'roads.ts starts with the generated header')
})

function middleware(root, route = roadSavePath, events = [], failRestart = false) {
  let handler
  const use = (path, fn) => {
    if (path === route) handler = fn
  }
  workbenchSave(root).configureServer({
    middlewares: { use },
    watcher: {
      unwatch: (paths) => events.push(['pause', paths.length]),
      add: (paths) => events.push(['resume', paths.length]),
    },
    restart: async () => {
      events.push(['restart'])
      if (failRestart) throw new Error('test failure')
    },
    config: { logger: { error: (message) => events.push(['log', message]) } },
  })
  return handler
}

const host = 'localhost:5173'
function call(handler, { method = 'POST', address = '127.0.0.1', header = 'save', body = '[]', origin = `http://${host}`, site } = {}) {
  return new Promise((resolve) => {
    const listeners = {}
    const on = (event, fn) => {
      listeners[event] = fn
    }
    const headers = { host, ...(origin && { origin }), ...(site && { 'sec-fetch-site': site }), ...(header && { [workbenchSaveHeader]: header }) }
    const request = { method, headers, socket: { remoteAddress: address }, setEncoding() {}, on, destroy() {} }
    const replies = []
    const response = { statusCode: 0, setHeader() {}, end: (message) => replies.push({ status: response.statusCode, message }) }
    handler(request, response)
    listeners.data?.(body)
    listeners.end?.()
    assert.equal(replies.length, 1)
    resolve(replies[0])
  })
}

test('the same-origin check reads the headers the browser sets', () => {
  assert.ok(fromThisSite({ headers: { host, origin: `https://${host}` } }))
  assert.ok(!fromThisSite({ headers: { host, origin: 'http://evil.localhost:5173' } }))
  assert.ok(!fromThisSite({ headers: { origin: `http://${host}` } }))
  assert.ok(fromThisSite({ headers: { 'host': '127.0.0.1:5173', 'sec-fetch-site': 'same-origin' } }))
  // A page whose own domain was rebound to 127.0.0.1 is same-origin with itself.
  assert.ok(!fromThisSite({ headers: { 'host': 'evil.test:5173', 'origin': 'http://evil.test:5173', 'sec-fetch-site': 'same-origin' } }), 'a rebound domain is refused')
})

test('only this computer, from the Workbench page, with the Workbench header, can save, and only the road layout file', async () => {
  assert.ok(fromThisComputer({ socket: { remoteAddress: '::1' } }))
  assert.ok(!fromThisComputer({ socket: { remoteAddress: '192.168.0.7' } }))
  const root = mkdtempSync(join(tmpdir(), 'island-'))
  mkdirSync(join(root, 'src/worlds/starter/layout'), { recursive: true })
  const handler = middleware(root)
  assert.equal((await call(handler, { address: '192.168.0.7' })).status, 403)
  assert.equal((await call(handler, { header: '' })).status, 403)
  assert.equal((await call(handler, { method: 'GET' })).status, 403)
  assert.equal((await call(handler, { origin: 'http://localhost:4000' })).status, 403, 'another local site is refused')
  assert.equal((await call(handler, { origin: 'http://localhost:4000', site: 'same-site' })).status, 403)
  assert.equal((await call(handler, { origin: '' })).status, 403, 'a request that names no page is refused')
  assert.equal((await call(handler, { origin: '', site: 'same-origin', body: JSON.stringify([road]) })).status, 204)
  assert.equal((await call(handler, { body: '[{"id":"x"}]' })).status, 400)
  assert.equal((await call(handler, { body: JSON.stringify([road]) })).status, 204)
  assert.match(readFileSync(join(root, 'src/worlds/starter/layout/roads.ts'), 'utf8'), /id: 'fire-road'/)
  assert.deepEqual(readdirSync(join(root, 'src/worlds/starter/layout')), ['roads.ts'], 'the save leaves no temporary file behind')
})

test('roads.ts is written whole or not at all', () => {
  const dir = mkdtempSync(join(tmpdir(), 'atomic-'))
  const file = join(dir, 'roads.ts')
  writeFileSync(file, 'old')
  writeFileAtomically(file, 'new')
  assert.equal(readFileSync(file, 'utf8'), 'new')
  assert.deepEqual(readdirSync(dir), ['roads.ts'])
  // A write that fails leaves the old file and no temporary file.
  assert.throws(() => writeFileAtomically(join(dir, 'missing-folder', 'roads.ts'), 'lost'))
  assert.equal(readFileSync(file, 'utf8'), 'new')
  assert.deepEqual(readdirSync(dir), ['roads.ts'])
})

function storyProject(t, failRestart = false) {
  const root = mkdtempSync(join(tmpdir(), 'story-save-'))
  t.after(() => rmSync(root, { force: true, recursive: true }))
  const dir = join(root, 'src/worlds/starter/storylines')
  mkdirSync(dir, { recursive: true })
  const baseline = storyDraft()
  const draft = storyDraft()
  const events = []
  const handler = middleware(root, storySavePath, events, failRestart)
  const write = (name, value) => writeFileSync(join(dir, name), value)
  const files = () => Object.fromEntries(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name), 'utf8')]))
  const save = (options = {}) => call(handler, { body: JSON.stringify({ draft, baseline }), ...options })
  for (const [name, value] of Object.entries(splitStoryFiles(baseline))) write(name, value)
  return { dir, draft, files, save, write, events }
}

test('project saves reload a revised favor and new errand, touching only their owners', async (t) => {
  const { draft, files, save, write, events } = storyProject(t)
  write('kit.json', files()['kit.json'] + '\n')
  write('notes.md', 'Manual notes')
  const before = files()
  draft.offers.find((entry) => entry.id === 'mara-supper').title = 'Dinner is served'
  draft.offers.push(newStoryOffer('bram', 'bram-visit'))
  assert.equal((await save()).status, 204)
  assert.deepEqual(events, [['pause', 2], ['restart']])
  const after = files()
  for (const name of Object.keys(before)) {
    if (!['bram.json', 'mara.json'].includes(name)) assert.equal(after[name], before[name])
  }
  delete after['notes.md']
  const project = joinStoryFiles(after)
  assert.deepEqual(Object.keys(after).sort(), [...storyFilenames].sort())
  const favors = storyResidents(project).flatMap((resident) => resident.favors)
  assert.equal(favors.find((row) => row.id === 'mara-supper').title, 'Dinner is served')
  assert.deepEqual(favors.find((row) => row.id === 'bram-visit').kind, { goods: 'fish', quantity: 1 })
  assert.equal((await save()).status, 409)
  const changed = joinStoryFiles(after)
  changed.offers.find((row) => row.id === 'bram-visit').quantity = 2
  assert.equal((await save({ body: JSON.stringify({ baseline: project, draft: changed }) })).status, 400)
  assert.deepEqual(files(), { ...after, 'notes.md': 'Manual notes' })
})

test('story saves require local Workbench access, valid data and the current project', async (t) => {
  const { draft, files, save, write, events } = storyProject(t)
  const before = files()
  assert.equal((await save()).status, 204)
  for (const options of [{ method: 'GET' }, { header: '' }, { address: '192.168.0.7' }, { origin: 'https://other.example' }]) {
    assert.equal((await save(options)).status, 403)
  }
  assert.equal((await save({ body: 'é'.repeat(1100000) })).status, 413)
  assert.equal((await save({ body: '{}' })).status, 400)
  draft.offers[0].coins = -1
  assert.equal((await save()).status, 400)
  assert.deepEqual(files(), before)
  draft.offers[0].coins = 42
  const external = storyDraft()
  external.offers.at(-1).title = 'A manual revision'
  write('kit.json', splitStoryFiles(external)['kit.json'])
  const edited = files()
  assert.equal((await save()).status, 409)
  assert.deepEqual(files(), edited)
  assert.deepEqual(events, [], 'unchanged, rejected and stale saves leave watchers alone')
})

test('if the second rename fails the first resident is restored', async (t) => {
  const { draft, files, save, events } = storyProject(t)
  const before = files()
  draft.offers[0].title = 'Opening'
  draft.offers.at(-1).title = 'Closing'
  const rename = fs.renameSync
  let count = 0
  const mocked = t.mock.method(fs, 'renameSync', (...args) => {
    if (++count === 2) throw new Error('Second rename failed')
    rename(...args)
  })
  syncBuiltinESMExports()
  try {
    assert.equal((await save()).status, 500)
    assert.equal(count, 3)
    assert.deepEqual(events, [['pause', 2], ['resume', 2]])
    assert.deepEqual(files(), before)
  }
  finally {
    mocked.mock.restore()
    syncBuiltinESMExports()
  }
})

test('failed staging cleanup preserves the save result and restart', async (t) => {
  const { dir, draft, save, events } = storyProject(t)
  const stage = join(fs.realpathSync(dir), '.workbench-save')
  const remove = fs.rmSync
  const mocked = t.mock.method(fs, 'rmSync', (path, options) => {
    if (path === stage) throw new Error('Cleanup failed')
    remove(path, options)
  })
  syncBuiltinESMExports()
  try {
    assert.equal((await save()).status, 204, 'unchanged')
    assert.deepEqual(events.map(([action]) => action), ['log'])
    remove(stage, { recursive: true })
    events.length = 0

    draft.offers.push(newStoryOffer('bram', 'bram-visit'))
    assert.equal((await save()).status, 204)
    assert.equal(readFileSync(join(dir, 'bram.json'), 'utf8'), splitStoryFiles(draft)['bram.json'])
    assert.deepEqual(events.map(([action]) => action), ['pause', 'log', 'restart'])
    assert.match(events[1][1], /[.]workbench-save.*Cleanup failed/)
    remove(stage, { recursive: true })
    events.length = 0

    assert.equal((await save()).status, 409, 'stale baseline')
    assert.deepEqual(events.map(([action]) => action), ['log'])
  }
  finally {
    mocked.mock.restore()
    syncBuiltinESMExports()
  }
})

test('if Vite cannot restart, keep the saved changes and resume watching', async (t) => {
  const { draft, files, save, events } = storyProject(t, true)
  draft.offers[0].title = 'New opening'
  assert.equal((await save()).status, 204)
  assert.equal(joinStoryFiles(files()).offers[0].title, 'New opening')
  assert.deepEqual(events.slice(0, 3), [['pause', 1], ['restart'], ['resume', 1]])
  assert.match(events[3][1], /Restart the dev server/)
})

test('saving the West track editor changes just the episode file and reloads its timing', async (t) => {
  const { draft, files, save } = storyProject(t)
  const before = files()
  Object.assign(draft.scenes['west-track'], { dawns: 4, call: 'Can you see the pine?' })
  assert.equal((await save()).status, 204)
  const after = files()
  assert.deepEqual(Object.keys(after).filter((file) => before[file] !== after[file]), ['west-track.json'])
  assert.deepEqual(joinStoryFiles(after).scenes, draft.scenes)
})
