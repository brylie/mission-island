import assert from 'node:assert/strict'
import test from 'node:test'
import { actionHint, interactRequest } from '../src/actions.ts'
import { fieldInteractions } from '../src/field-interactions.ts'
import { juniperCenter } from '../src/juniper-habitat.ts'
import { standingPlants } from '../src/highwood-standing.ts'
import { journalCatalog, journalEntry, journalSubjects } from '../src/journal/catalog.ts'
import { fishAt, fishKinds } from '../src/journal/fish.ts'
import { journalLocation, emptyJournal, journalTally, noteConditions, fieldPlace, sightingDetail, placeName, placeNear, recordEntry } from '../src/journal/journal.ts'
import { journalInteractions, sightingEntries, sightingRange } from '../src/journal/sightings.ts'
import { calendarRate, daySeconds, weatherAt } from '../src/weather.ts'
import { beach, harbor } from '../src/world.ts'
import { mirrorPoolWillow } from '../src/worlds/starter/sites.ts'
import { createGame } from '../server/game.ts'
import { player } from './support/game-harness.mjs'

const day = 0, shower = 122, night = 300

// A quiet island with one hare, one fox and a calm school, so a test can place the watcher beside any of them.
function island(overrides = {}) {
  const state = JSON.parse(JSON.stringify(createGame().tick()))
  return {
    ...state,
    islandTime: day,
    weather: weatherAt(day),
    journal: emptyJournal(),
    juniper: { hares: [{ x: 0, z: 0, heading: 0, behavior: 'fleeing' }], foxes: [{ x: 4, z: 0, heading: 0, behavior: 'chasing' }], clover: [] },
    driftwood: { leader: -1, regrouping: false, fish: [{ x: 30, z: -52, heading: 0, startled: false }, { x: 32, z: -52, heading: 0, startled: false }] },
    ...overrides,
  }
}

test('the first record of an entry stands and the tally counts each page', () => {
  const journal = emptyJournal()
  assert.equal(recordEntry(journal, 'fish:sand-dab', { t: 4, by: 0 }), true)
  assert.equal(recordEntry(journal, 'fish:sand-dab', { t: 9, by: 1 }), false)
  assert.deepEqual(journal.entries, { 'fish:sand-dab': { first: { t: 4, by: 0 } } })
  recordEntry(journal, 'place:juniper', { t: 5, by: 1 })
  const tally = journalTally(journal)
  assert.equal(tally.total, journalCatalog.filter((e) => !e.parent).length)
  assert.equal(tally.recorded, 2)
  assert.deepEqual(tally.pages.fish, { recorded: 1, total: fishKinds.length })
  assert.equal(tally.pages.fish.total + tally.pages.places.total + tally.pages.nature.total, tally.total)
})

test('the first field pages offer one different clue per unchecked box', () => {
  const ordinary = journalCatalog.filter((e) => !e.parent)
  const clues = ordinary.map((e) => e.clue)
  assert.ok(clues.every((text) => text && text.trim()))
  assert.equal(new Set(clues).size, ordinary.length)
  for (const habitat of ordinary.filter((e) => e.id.startsWith('biome:'))) {
    assert.ok(!habitat.clue.toLowerCase().includes(habitat.name.toLowerCase()))
  }
})

test('journal ids are unique and keep their saved spelling', () => {
  const ids = journalCatalog.map(({ id }) => id)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(ids, [
    'fish:lantern-eel',
    'fish:rain-smelt',
    'fish:channel-mackerel',
    'fish:sand-dab',
    'fish:shore-perch',
    'place:juniper',
    'place:fernfall',
    'place:pool',
    'place:ridge',
    'place:shellglass',
    'place:splitstone',
    'biome:juniper',
    'biome:fernfall',
    'biome:pool',
    'biome:ridge',
    'sight:school',
    'sight:school/regrouping',
    'sight:hare',
    'sight:hare/grazing',
    'sight:hare/fleeing',
    'sight:hare/sheltering',
    'sight:fox',
    'sight:fox/patrolling',
    'sight:fox/watching',
    'sight:gull',
    'sight:gull/resting',
    'sight:gull/gliding',
    'sight:willow',
    'sight:clover',
    'sight:lookout',
    'sight:ferry',
    'sight:kelp',
    'sight:reed',
    'sight:frog',
    'sight:frog/fleeing',
    'sight:frog/alert',
    'sight:doe',
    'sight:doe/grazing',
    'sight:doe/alert',
    'sight:doe/resting',
    'sight:pecker',
    'sight:pecker/probing',
    'sight:pecker/climbing',
    'sight:jay',
    'sight:jay/calling',
    'sight:jay/flying',
    'sight:owl',
    'sight:owl/gliding',
    'sight:owl/peering',
    'sight:bat',
    'sight:bat/emerging',
    'sight:bat/hunting',
    'sight:fritillary',
    'sight:pine',
    'sight:crest',
    'sight:oystercatcher',
    'biome:driftwood-edge',
    'sight:foxglove',
    'sight:limpet',
  ])
  // Interactions name a subject by its place in this list, so the order is part of the wire contract.
  assert.deepEqual(journalSubjects.map(({ id }) => id), ['sight:school', 'sight:hare', 'sight:fox', 'sight:gull', 'sight:willow', 'sight:clover', 'sight:lookout', 'sight:ferry', 'sight:kelp', 'sight:reed', 'sight:frog', 'sight:doe', 'sight:pecker', 'sight:jay', 'sight:owl', 'sight:bat', 'sight:fritillary', 'sight:pine', 'sight:crest', 'sight:oystercatcher'])
  assert.equal(journalEntry('sight:hare/grazing').parent, 'sight:hare')
  assert.equal(journalEntry('sight:unicorn'), undefined)
})

test('the fish that bites follows the hour, the weather and the water', () => {
  const dock = { x: -44, z: -45 }
  assert.equal(fishAt(dock, day, false), 'fish:shore-perch')
  assert.equal(fishAt(beach, day, false), 'fish:sand-dab')
  assert.equal(fishAt(dock, day, true), 'fish:channel-mackerel')
  assert.equal(fishAt(beach, shower, true), 'fish:rain-smelt')
  assert.equal(fishAt(beach, night, true), 'fish:lantern-eel')
  // The same cast on a later day lands the same fish.
  assert.equal(fishAt(dock, day + 3 * daySeconds, false), 'fish:shore-perch')
})

test('a note names the nearest place and the conditions it was written in', () => {
  assert.equal(placeName(placeNear(harbor)), 'Harbor Depot')
  assert.equal(placeName(placeNear({ x: -44, z: -36 })), 'Harbor dock')
  assert.equal(placeName(placeNear(mirrorPoolWillow)), 'Mirror Pool')
  assert.equal(placeNear({ x: 400, z: 400 }), undefined)
  assert.equal(placeName(undefined), undefined)
  assert.equal(noteConditions({ t: day, by: 0 }), 'Day 1 · morning')
  assert.equal(noteConditions({ t: shower, by: 0 }), 'Day 1 · midday · rain')
  assert.equal(noteConditions({ t: 200, by: 0 }), 'Day 1 · afternoon')
  assert.equal(noteConditions({ t: night + daySeconds, by: 0 }), 'Day 2 · night')
})

test('the reticle offers each subject in range once, including if its behaviour changes', () => {
  const hare = { x: juniperCenter.x + 2, z: juniperCenter.z }
  const watcher = player(0, hare)
  const state = island()
  const options = journalInteractions(state, watcher)
  assert.deepEqual(options.slice(0, 2).map(({ name, label, subject }) => [name, label, subject]), [
    ['Brown hare', 'Jot a note', 16],
    ['Juniper fox', 'Jot a note', 32],
  ])
  assert.ok(options.slice(2).some(({ name, subject }) =>
    name === 'White clover' && sightingEntries(state, watcher, subject).ids.includes('sight:clover')))
  assert.deepEqual(sightingEntries(state, watcher, 16).ids, ['sight:hare'])
  // A fox that is chasing shows nothing the journal lists, so only the fox itself is new.
  assert.deepEqual(sightingEntries(state, watcher, 32).ids, ['sight:fox'])

  recordEntry(state.journal, 'sight:hare', { t: 0, by: 1 })
  recordEntry(state.journal, 'sight:fox', { t: 0, by: 1 })
  assert.deepEqual(journalInteractions(state, watcher).filter(({ subject }) => subject < 48).map(({ label }) => label), [])
  recordEntry(state.journal, 'sight:hare/fleeing', { t: 0, by: 1 })
  assert.deepEqual(journalInteractions(state, watcher).filter(({ subject }) => subject < 48), [])
  assert.deepEqual(sightingEntries(state, watcher, 16).ids, [])

  // Out of range, an unknown subject and a missing animal all record nothing.
  const far = player(0, { x: hare.x + sightingRange + 3, z: hare.z })
  assert.deepEqual(sightingEntries(island(), far, 16), { ids: [], at: undefined })
  assert.deepEqual(sightingEntries(island(), watcher, 17).ids, [])
  assert.deepEqual(sightingEntries(island(), watcher, 16 * 40).ids, [])
})

test('the fallen trunk hides a sheltering hare until the observer moves sideways', () => {
  const state = island()
  Object.assign(state.juniper.hares[0], { x: 1.969, z: 5.694, behavior: 'sheltering' })
  const watcher = player(0, { x: -55, z: 75.8 })
  assert.deepEqual(sightingEntries(state, watcher, 16).ids, [])
  assert.equal(journalInteractions(state, watcher).some(({ subject }) => subject === 16), false)
  assert.deepEqual(sightingEntries(state, { ...watcher, y: watcher.y + 0.9 }, 16).ids, ['sight:hare'])
  watcher.x -= 2
  assert.deepEqual(sightingEntries(state, watcher, 16).ids, ['sight:hare'])
  const fresh = journalInteractions(state, watcher).find(({ subject }) => subject === 16)
  assert.ok(fresh)
  recordEntry(state.journal, 'sight:hare', { t: 4, by: 1 })
  assert.equal(journalInteractions(state, watcher).some(({ subject }) => subject === 16), false)
  const known = () => journalInteractions(state, watcher, 'recorded').find(({ subject }) => subject === 16)
  assert.deepEqual(known().at, fresh.at)
  watcher.x += 2
  assert.equal(known(), undefined)
})

test('general hare records include grazing and sheltering in dry weather', () => {
  const state = island()
  const watcher = player(0, juniperCenter)
  for (const behavior of ['grazing', 'sheltering']) {
    state.juniper.hares[0].behavior = behavior
    assert.deepEqual(sightingEntries(state, watcher, 16).ids, ['sight:hare'])
  }
  assert.ok(!fieldInteractions(state, watcher).some(({ record }) => record === 'sight:hare/sheltering'))
})

test('the school has one identification regardless of the response to a scare', () => {
  const shore = player(0, { x: 31, z: -46 })
  const calm = island()
  assert.deepEqual(sightingEntries(calm, shore, 0).ids, ['sight:school'])
  assert.equal(sightingEntries(calm, shore, 0).at.x, 31)
  const scared = island()
  scared.driftwood.fish[0].startled = true
  assert.deepEqual(sightingEntries(scared, shore, 0).ids, ['sight:school'])
  const regrouping = island()
  Object.assign(regrouping.driftwood, { leader: 1, regrouping: true })
  assert.deepEqual(sightingEntries(regrouping, shore, 0).ids, ['sight:school'])
  assert.deepEqual(sightingEntries(regrouping, shore, 0).at, sightingEntries(scared, shore, 0).at)
  assert.deepEqual(sightingEntries(island({ driftwood: { leader: -1, regrouping: false, fish: [] } }), shore, 0).ids, [])
})

test('a subject within arm’s reach can be recorded without an aim, unless another key has a use there', () => {
  const state = island()
  const beside = player(0, { x: mirrorPoolWillow.x + 2, z: mirrorPoolWillow.z })
  state.players = [beside]
  assert.deepEqual(actionHint(state, beside), ['E', 'Jot a note · Fallen willow'])
  assert.deepEqual(interactRequest(state, beside), { type: 'interact', choice: { action: 'record', subject: 64 } })
  // From across the bank it takes the reticle.
  const across = player(0, { x: mirrorPoolWillow.x + 8, z: mirrorPoolWillow.z })
  assert.deepEqual(actionHint(state, across), ['', ''])
  assert.deepEqual(interactRequest(state, across), { type: 'interact' })
  const focus = journalInteractions(state, across)[0]
  assert.deepEqual(actionHint(state, across, focus), ['E', 'Jot a note · Fallen willow'])
  // With a rod in hand the cast prompt keeps the prompt line, and E is left alone.
  const angler = { ...beside, equipped: 'fishing-rod' }
  assert.equal(actionHint(state, angler)[1], 'Hold and release to cast')
  assert.deepEqual(interactRequest(state, angler), { type: 'interact' })
})

test('the first field note has the same island minute at both paces and the place belongs to the subject', () => {
  for (const pace of [8, 60]) {
    const t = daySeconds + 91.78 / calendarRate(pace) * calendarRate(pace)
    const at = fieldPlace({ x: -434.3, z: 210.9 })
    assert.equal(sightingDetail({ t, at }), 'Alder tidal shelf · Day 2 · 10:35')
  }
  assert.equal(placeName(fieldPlace({ x: -424, z: 227.5 })), 'Alder Marsh')
  assert.equal(placeName(fieldPlace({ x: -441, z: 262 })), 'Lantern Water')
  assert.equal(placeName(fieldPlace({ x: -789, z: 416 })), 'Westfell')
  assert.ok(placeName(fieldPlace({ x: -500, z: 500 })))
  assert.equal(sightingDetail({ t: 0 }), 'Day 1 · 06:00')
})

test('a pine is a real standing tree and a fritillary is available only in the live population', () => {
  const pine = standingPlants().find((p) => p.species === 'scots-pine' && p.age === 'mature')
  const watcher = player(0, pine)
  const state = island({ forest: { animals: [], tracks: [] } })
  const note = (kind) => journalInteractions(state, watcher).find(({ name }) => name === kind)
  assert.ok(note('Scots pine'))
  assert.equal(note('Pearl-bordered fritillary'), undefined)
  state.forest.animals.push({ ...pine, y: 1, species: 'pearl-bordered-fritillary' })
  const insect = note('Pearl-bordered fritillary')
  assert.deepEqual(sightingEntries(state, watcher, insect.subject).ids, ['sight:fritillary'])
  state.forest.animals = []
  assert.deepEqual(sightingEntries(state, watcher, insect.subject).ids, [])
  recordEntry(state.journal, 'sight:school', { t: 4 })
  recordEntry(state.journal, 'sight:school/regrouping', { t: 6 })
  assert.equal(journalTally(state.journal).pages.nature.recorded, 1)
})

test('stepping past a pine cannot transfer its choice to another trunk', () => {
  const state = island(), watcher = player(0, { x: -628.87, z: 174.96 })
  const before = journalInteractions(state, watcher).find(({ at }) => Math.abs(at.x + 642.82) < 0.01)
  assert.ok(before)
  watcher.x += 0.1
  assert.ok(journalInteractions(state, watcher).some(({ name }) => name === 'Scots pine'))
  assert.deepEqual(sightingEntries(state, watcher, before.subject).ids, [])
})

test('checked lines keep the visit site or tide without repeating a place or exposing the clock', () => {
  const note = { at: 'westfell', t: 99, by: 0 }
  assert.equal(journalLocation('Jay', note), 'Westfell')
  assert.equal(journalLocation('Westfell', note), '')
  assert.equal(journalLocation('Jay', { ...note, at: 'unmapped' }), '')
  assert.equal(journalLocation('Jay'), '')
  assert.equal(journalLocation('Shellglass Tide Pool', { ...note, at: 'shellglass' }, 'Rising'), 'Rising')
  assert.deepEqual(note, { at: 'westfell', t: 99, by: 0 })
})
