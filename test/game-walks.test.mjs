import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { readJournal } from '../server/journal-save.ts'
import { islandSaveFile } from '../server/save.ts'
import { campArt } from '../src/assets/geometry/bivouac.ts'
import { platforms } from '../src/assets/geometry/curiosity.ts'
import { aimedInteraction } from '../src/reticle-target.ts'
import { atWalk, walkIds } from '../src/curiosity-sites.ts'
import { defaultInteraction, interactions } from '../src/interaction-options.ts'
import { emptyJournal, journalTally } from '../src/journal/journal.ts'
import { residentAt } from '../src/residents/schedule.ts'
import { walkingHeight } from '../src/terrain.ts'
import { daySeconds } from '../src/weather.ts'
import { starterResidents } from '../src/worlds/starter/residents.ts'
import { memories, returnHint, sharedReply, walkAnswer, walksOf } from '../src/worlds/starter/walk-stories.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const spots = {
  tree: [0, -1.6],
  house: [0.6, 0],
  landing: [0, -0.5],
  stones: [0, -0.64],
  garden: [0, -0.75],
  survey: [0, 0],
  arch: [0, 0.35],
  camp: [1.71, -0.44],
  birds: [0, -1.21],
}
const at = (id, offset = spots[id]) => atWalk(id, offset)
const near = (id, spot) => player(id, spot, { y: walkingHeight(spot) })
const press = (client, action, subject) => client.request('interact', { choice: { action, subject } })
const visit = (client, key) => press(client, 'visit-walk', walkIds.indexOf(key))
const has = (client, action) => interactions(client.state, client.player).some((o) => o.action === action)

function crew(t, spots, time = 80, book) {
  const h = setup(t, {
    players: spots.map((p, index) => near(index, p)),
    arrange(save) {
      save.islandTime = time
      if (book) save.world.journal = { ...emptyJournal(), walks: book }
    },
  })
  return { ...h, a: h.join(tokens[0]), b: h.join(tokens[1]) }
}

test('the first visit is open on every walk with a shift still active, with no referral or score required', (t) => {
  for (const id of walkIds) {
    const { a, b, advance } = crew(t, [at(id), at('tree')])
    const shift = a.state.mission, tally = journalTally(a.state.journal)
    assert.equal(defaultInteraction(a.state, a.player)?.action, 'visit-walk', id)
    visit(a, id === 'tree' ? 'house' : 'tree')
    advance()
    assert.equal(a.state.journal.walks, undefined)
    a.request('interact')
    advance()
    assert.deepEqual(b.state.journal.walks.visited, [id])
    assert.deepEqual(a.state.journal.walks.heard, [])
    assert.deepEqual(journalTally(a.state.journal), tally)
    assert.equal(a.state.mission, shift)
    const receipt = (m) => m.type === 'walk-found' && m.id === id
    assert.ok(a.messages.some(receipt))
    assert.ok(!b.messages.some(receipt))
    if (id === 'survey') {
      assert.ok(a.messages.some((m) => m.type === 'survey-sight'))
      assert.ok(!b.messages.some((m) => m.type === 'survey-sight'))
    }
    if (id === 'house') {
      assert.equal(has(a, 'visit-walk'), false)
      advance(95)
      assert.ok(has(a, 'visit-walk'))
    }
  }
})

test('talk, ask and visit in either order with separate crew roles and multiple clues', (t) => {
  for (const [subject, resident] of starterResidents.entries()) {
    const keys = walksOf(resident.id)
    assert.ok(keys.length)
    const p = residentAt(resident.schedule, { islandTime: 80, gateRepair: { stage: 'sagging' } })
    const { a, b, advance } = crew(t, [{ x: p.x + 0.5, z: p.z + 0.5 }, at(keys[0])])
    const coins = a.state.crewCoins
    press(b, 'ask-walk', subject)
    press(a, 'talk', subject)
    advance()
    assert.equal(a.state.journal.walks, undefined)
    assert.ok(has(a, 'ask-walk'), resident.id)
    if (subject % 2) visit(b, keys[0])
    press(a, 'ask-walk', subject)
    press(a, 'ask-walk', subject)
    if (!(subject % 2)) visit(b, keys[0])
    advance()
    assert.deepEqual(b.state.journal.walks.heard, keys)
    assert.deepEqual(a.state.journal.walks.visited, [keys[0]])
    if (!(subject % 2)) {
      assert.ok(has(a, 'ask-walk'))
      assert.equal(sharedReply(keys[0], b.state.journal.walks), undefined)
      press(a, 'ask-walk', subject)
      advance()
    }
    assert.ok(!has(a, 'ask-walk'))
    assert.equal(sharedReply(keys[0], b.state.journal.walks), memories[keys[0]].reply)
    assert.equal(b.state.crewCoins, coins)
  }
  assert.deepEqual(new Set(walkIds.map((id) => memories[id].owner)), new Set(starterResidents.map((r) => r.id)))
})

test('Bram recognises the names only when the crew can connect the three objects', () => {
  const page = { heard: ['house', 'tree'], visited: ['tree', 'house'], ribbons: [] }
  assert.equal(walkAnswer('landing', page), memories.landing.clue)
  page.visited.unshift('landing')
  assert.equal(walkAnswer('landing', page), memories.landing.reply)
  assert.equal(returnHint('landing', page), '')
  page.heard.push('landing')
  assert.match(walkAnswer('landing', page), /Seven was the school boat.*Wren and Kit/)
  assert.match(returnHint('landing', page), /Bram/)
  page.replies = ['landing']
  assert.equal(sharedReply('landing', page), memories.landing.reply)
  page.schoolBoat = true
  assert.match(sharedReply('landing', page), /Wren and Kit/)
  assert.equal(returnHint('landing', page), '')
  assert.ok(readJournal({ ...emptyJournal(), walks: page }, 0))
  page.visited.pop()
  assert.equal(readJournal({ ...emptyJournal(), walks: page }, 0), undefined)
  assert.equal(walkAnswer('landing', page), memories.landing.reply)
})

test('both crew ribbons, clues and places survive a real save, a reload and seat reversal', (t) => {
  const { a, b, advance, game } = crew(t, [at('tree'), at('tree', [1, -1.64])], 80, { heard: ['camp', 'tree'], visited: [], ribbons: [] })
  const subject = walkIds.indexOf('tree')
  press(b, 'tie-wish', subject)
  visit(b, 'tree')
  press(a, 'tie-wish', subject)
  press(a, 'tie-wish', subject)
  press(b, 'tie-wish', subject)
  advance()
  const page = b.state.journal.walks
  assert.deepEqual(page.ribbons, [0, 1])
  assert.match(returnHint('tree', page), /two ribbons/)
  const dir = mkdtempSync(join(tmpdir(), 'juniper-walks-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = islandSaveFile(dir, 1)
  file.write(game.snapshotForSave())
  const rejoin = setup(t, { saved: file.load() })
  const other = rejoin.join(tokens[1]), first = rejoin.join(tokens[0])
  assert.deepEqual(other.state.journal.walks, page)
  assert.deepEqual(first.state.journal.walks, page)
  assert.equal(has(other, 'tie-wish'), false)
})

test('arrive at the wrong hour, learn a return hint and come back together', (t) => {
  const early = crew(t, [at('arch'), at('garden')], 620)
  visit(early.a, 'arch')
  visit(early.b, 'garden')
  early.advance()
  const page = early.a.state.journal.walks
  assert.match(returnHint('arch', page), /falls/)
  assert.match(returnHint('garden', page), /sunset/)
  assert.ok(!has(early.a, 'visit-walk') && !has(early.b, 'visit-walk'))
  const late = crew(t, [at('arch'), at('garden')], 1240, page)
  visit(late.a, 'arch')
  visit(late.b, 'garden')
  late.advance()
  const result = late.b.state.journal.walks
  assert.ok(result.star && result.bloom)
  assert.deepEqual(result.visited, ['arch', 'garden'])
  assert.match(returnHint('arch', result), /sea star/)
  assert.match(returnHint('garden', result), /unfolded/)
  assert.ok(!has(late.a, 'visit-walk') && !has(late.b, 'visit-walk'))
})

test('an aim at the actual book beats the nearby blankets, which still offer a rest', (t) => {
  const { a, b } = crew(t, [at('camp', [1.11, -0.65]), at('camp', [0.72, 0.88])])
  const [x, y, z] = campArt.book
  const mark = { ...at('camp', [x, z]), y: platforms.camp.level + y }
  for (const person of [a, b]) {
    const origin = { ...person.player, y: person.player.y + 1.53 }
    const gap = Math.hypot(mark.x - origin.x, mark.y - origin.y, mark.z - origin.z)
    const direction = { x: (mark.x - origin.x) / gap, y: (mark.y - origin.y) / gap, z: (mark.z - origin.z) / gap }
    const choices = interactions(person.state, person.player)
    const aim = aimedInteraction(choices, { origin, direction, reach: 10 })
    assert.deepEqual(aim?.at, mark)
    assert.equal(aim.action, 'visit-walk')
    assert.ok(has(person, 'wait-for-dusk'))
  }
})

test('Mountain Camp waits for both players at dusk and again at dawn', (t) => {
  const { a, b, advance } = crew(t, [at('camp', [0, 0.28]), at('camp', [0, -0.28])])
  for (const action of ['wait-for-dusk', 'sleep']) {
    assert.equal(defaultInteraction(a.state, a.player)?.action, action)
    press(a, action)
    advance()
    assert.ok(a.player.sleeping && !b.player.sleeping)
    press(b, action)
    advance()
    assert.ok(!a.player.sleeping && !b.player.sleeping)
    assert.equal(a.messages.filter((m) => m.type === 'rested').length, action === 'sleep' ? 2 : 1)
  }
  assert.ok(a.state.islandTime >= daySeconds && a.state.islandTime < daySeconds + 1)
})

test('old journals still load, invalid or unbounded walk data does not', () => {
  const bare = emptyJournal()
  assert.deepEqual(readJournal(bare, 0), bare)
  const book = { heard: ['house'], visited: ['tree', 'house', 'garden', 'arch'], ribbons: [0], swingAt: 2, star: true, bloom: true }
  assert.deepEqual(readJournal({ ...bare, walks: book }, 2)?.walks, book)
  for (const patch of [{ heard: ['__proto__'] }, { heard: ['tree', 'tree'] }, { heard: 2 }, { visited: [] }, { visited: ['x'] }, { ribbons: [2] }, { ribbons: [1, 1] }, { swingAt: 3 }, { star: false }, { bloom: 1 }, { replies: ['landing'] }, { replies: ['house', 'house'] }, { schoolBoat: true }, { extra: 'none' }]) {
    assert.equal(readJournal({ ...bare, walks: { ...book, ...patch } }, 2), undefined)
  }
})
