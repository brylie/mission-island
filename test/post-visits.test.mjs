import assert from 'node:assert/strict'
import test from 'node:test'
import { lensSubject } from '../src/reticle-target.ts'
import { binocularEyeHeightM, rangeFind } from '../src/spotting.ts'
import { validGreenLife } from '../server/green-life.ts'
import { firstGreen } from '../src/green-life.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { postSolids, postSeats, visitorLine } from '../src/post-perches.ts'
import { visitingBirds, maxFamiliarity } from '../src/simulation/post-life.ts'
import { previewDesk } from '../src/workbench/post-preview.ts'
import { stepS } from '../src/habitat/habitat-state.ts'
import { daySeconds } from '../src/weather.ts'
import { player, setup, tokens } from './support/game-harness.mjs'
import { publicBuildings } from '../src/worlds/starter/layout/places.ts'
import { coastalDetails } from '../src/assets/geometry/coastal-architecture.ts'
import { starterHouseModel, houseRoofRise } from '../src/assets/geometry/starter-house.ts'
import { starterResidentSites } from '../src/worlds/starter/layout/sites.ts'
import { approach } from '../src/simulation/post-flight.ts'
import { journalInteractions, sightingEntries } from '../src/journal/sightings.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { deskSounds } from '../src/audio/desk-sounds.ts'
import { renderBird } from '../src/audio/bird-recipes.ts'

const dry = { hour: 10, rain: 0 }
const morning = 80
const door = { x: 35, z: 18.8, noise: 0 }
const watch = { x: 32, z: 14.8, noise: 0 }
const close = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 0.001

function day({ people = [], weather = dry, staffed = true, now = morning, quiet = 0 } = {}) {
  const book = { quiet }
  const visit = visitingBirds(now, book)
  const street = { now, weather, people, staffed, book }
  const seen = new Set()
  let gap = Infinity
  const trail = []
  function play(seconds) {
    for (let i = 0; i < seconds / stepS; i++) {
      street.now += stepS
      const [a, b] = visit(street, stepS)
      const stop = Object.keys(postSeats).find((key) => close(a, postSeats[key]))
      if (stop && trail.at(-1) !== stop) trail.push(stop)
      if (stop) seen.add(stop)
      gap = Math.min(gap, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z))
      assert.ok(gap > 0.62, 'two birds using the same space at ' + street.now)
    }
    return book
  }
  return { street, seen, play, trail }
}

test('curiosity has a history, with or without a witness', () => {
  const silent = day({ staffed: false })
  const unobserved = silent.play(180)
  assert.ok(unobserved.returned)
  assert.equal(visitorLine(unobserved), undefined)
  const absent = day().play(180)
  assert.ok(absent.seen && absent.away && visitorLine(absent).includes('Inky'))
  const watched = day({ people: [watch] }).play(180)
  assert.ok(watched.seen && watched.away === false)
  assert.notEqual(visitorLine(absent), visitorLine(watched))
  const busy = day({ people: [watch, door] })
  assert.equal(busy.play(180).quiet, 0)
  assert.ok(!busy.seen.has('books'))
  busy.street.people.pop()
  assert.ok(busy.play(180).seen)
  assert.deepEqual(busy.trail.filter((place) => ['books', 'rail', 'desk'].includes(place)).slice(0, 4), ['books', 'books', 'rail', 'desk'])
})

test('the street changes by day, rain and light, with neither bird occupying the other’s landing', () => {
  const routes = new Set(), seats = new Set()
  for (let i = 0; i < 36; ++i) {
    const study = day({ now: i * daySeconds + morning })
    const record = study.play(190)
    assert.ok(record.quiet <= maxFamiliarity)
    routes.add(study.trail.slice(0, 7).join(','))
    for (const seat of study.seen) seats.add(seat)
  }
  assert.ok(routes.size >= 6)
  assert.deepEqual(seats, new Set(Object.keys(postSeats)))
  for (const weather of [{ hour: 10, rain: 0.91 }, { hour: 23, rain: 0 }]) {
    const study = day({ weather })
    assert.deepEqual(study.play(170), { quiet: 0 })
  }
})

test('both directions clear every roof, the librarian, the hood, the jambs and the brass clock', () => {
  const routes = { roof: ['market', 'school', 'tea', 'eave'], tea: ['market', 'school'], school: ['market', 'eave'], market: ['eave'], eave: ['books'], books: ['rail'], rail: ['desk'] }
  const { hatch } = starterResidentSites.tove
  for (const [a, links] of Object.entries(routes)) {
    for (const b of links) for (const [from, to] of [[a, b], [b, a]]) {
      const flight = approach(from, to, postSeats[from].heading, false)
      for (let i = 0; i <= 50; i++) {
        const p = flight.sample(i * flight.duration / 50)
        assert.ok(Math.hypot(p.x - hatch.x, p.z - hatch.z, Math.max(0, p.y - 2)) > 0.72)
        if (!i || i === 50) assert.ok(close(p, postSeats[i ? to : from]))
        if (p.z > 18.38 && p.z < 19.62 && Math.abs(p.x - 35) < 1.15 && p.y > 2.21) assert.ok(p.y > 6.87, 'Hall hood or clock')
        if (from === 'desk' || to === 'desk') {
          if (p.z > 19.21) assert.ok(Math.abs(p.x - 35) < 0.43)
          assert.ok(p.y >= postSeats.desk.y && p.y < 2)
          continue
        }
        for (const building of publicBuildings) {
          const { rise = houseRoofRise, eave = starterHouseModel.roof.depthOverhang } = coastalDetails.roofs[building.frontage] ?? {}
          const z = Math.abs(p.z - building.z)
          const half = building.d / 2 + eave
          if (Math.abs(building.x - p.x) > building.w / 2 + 0.34 || z > half) continue
          assert.ok(p.y >= building.h + rise * (1 - z / half) + 0.066, [from, to, building.frontage].join(' '))
        }
      }
    }
  }
})

test('a scrubbed Workbench replay preserves both choices and ribbon, switching street resets them', () => {
  const preview = previewDesk()
  const options = { postCover: 'empty', familiar: true }
  const first = globalThis.structuredClone(preview(159, options, dry))
  assert.ok(first.book.seen)
  assert.equal(preview(1, options, dry).book.seen, undefined)
  assert.deepEqual(preview(159, options, dry), first)
  assert.equal(preview(159, { ...options, postCover: 'busy' }, dry).book.seen, undefined)
})

test('a real host keeps one visit and a shared Jay sighting across a reload', (t) => {
  const h = setup(t, {
    players: [player(0, watch), player(1, { x: 36.2, z: 14.1 })],
    arrange(save) { save.islandTime = morning },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance(8)
  assert.deepEqual(a.state.forest.animals, b.state.forest.animals)
  const option = (c) => journalInteractions(c.state, c.player).find((o) => o.name.includes('Jay'))
  for (const c of [b, a]) c.request('interact', { choice: interactionChoice(option(c)) })
  h.advance()
  assert.equal(a.state.journal.entries['sight:jay'].first.by, 1)
  for (let i = 0; i < 150 && !a.state.greenLife.guests?.seen; i++) h.advance(30)
  const visit = globalThis.structuredClone(a.state.greenLife.guests)
  assert.ok(visit.seen)
  assert.deepEqual(b.state.greenLife.guests, visit)
  const saved = h.game.snapshotForSave()
  const rejoined = setup(t, { saved }).join(tokens[0])
  assert.deepEqual(rejoined.state.greenLife.guests, visit)
  assert.equal(rejoined.state.journal.entries['sight:jay'].first.by, 1)
  assert.equal(option(rejoined), undefined)
})

test('earlier households and partial habits load, time travel and impossible memories do not', () => {
  const valid = (guests) => validGreenLife({ ...firstGreen(), guests }, 36)
  assert.ok(valid(undefined) && valid({ quiet: 1 }))
  assert.ok(valid({ quiet: 2, returned: 33, seen: 25, away: false }))
  for (const record of [{ quiet: Infinity }, { quiet: 2, returned: 37 }, { quiet: 2, seen: 3, away: true }, { quiet: 2, seen: 5, returned: 3, away: false }, { quiet: 2, returned: 5, seen: 3 }]) assert.ok(!valid(record))
})

test('the first arrival stays quiet on reconnect, wood and paper play only once at the bird’s feet', () => {
  const events = []
  const hear = deskSounds({ play: ({ job }, options) => events.push([job.traits.call, options.bus, options.position.y]) })
  const place = postSeats.desk
  function pose(activity, phrase, distance = 0) {
    const forest = { animals: [{ id: 'post/inky', activity, phrase, ...place }] }
    hear({ x: place.x + distance, y: place.y, z: place.z }, { islandTime: 80, forest })
  }
  pose('reading', 1)
  pose('hopping')
  pose('reading', 0)
  pose('reading', 2.6)
  pose('reading', 2.7)
  pose('reading', 2.8)
  pose('hopping')
  pose('reading', 0, 40)
  assert.deepEqual(events, [['ledge', 'ambience', place.y], ['paper', 'ambience', place.y]])
  for (const call of ['slate', 'ledge', 'paper']) {
    const tone = renderBird({ call }, 2)
    assert.ok(tone.some((v) => v > 0.1))
    assert.ok(tone.every((v) => Math.abs(v) <= 1))
    assert.deepEqual(tone, renderBird({ call }, 2))
  }
})

test('the projecting return and rail stop walkers and free old arrivals exactly once', (t) => {
  const snapshot = setup(t, { players: [player(0, watch)] }).game.snapshotForSave()
  assert.equal(snapshot.counter, true)
  for (const { x, z } of postSolids) {
    const old = globalThis.structuredClone(snapshot)
    delete old.counter
    old.crew = [{ token: tokens[0], player: player(0, { x, z }), reserved: true }]
    assert.ok(!canOccupyGround({ x, z }, 0.4, 0))
    const safe = prepareJuniperSave(old)
    assert.ok(safe.counter && canOccupyGround(safe.crew[0].player, 0.4, 0))
    assert.equal(prepareJuniperSave(safe), safe)
    assert.deepEqual([old.crew[0].player.x, old.crew[0].player.z], [x, z])
  }
})

test('the lenses clear pitched roofs from the street but cannot see through the ridge', () => {
  for (const [site, front] of [[postSeats.roof, 12], [postSeats.tea, 11.4]]) {
    for (const height of [0.09, 0.24]) {
      const eye = { x: site.x, y: binocularEyeHeightM, z: front }
      const ray = { x: 0, y: site.y + height - eye.y, z: site.z - front }
      const hit = rangeFind(eye, ray)
      assert.ok(!hit || hit.metres >= Math.hypot(ray.y, ray.z), JSON.stringify(hit))
      const length = Math.hypot(ray.y, ray.z)
      const direction = { x: 0, y: ray.y / length, z: ray.z / length }
      const aim = { origin: eye, direction, reach: (hit?.metres ?? 200) + 1 }
      const target = { action: 'record', at: { ...site, y: site.y + height } }
      assert.equal(lensSubject([target], [], aim).note, target)
      const rear = rangeFind(eye, { ...ray, z: ray.z + 3 })
      assert.ok(rear?.surface === 'building' && rear.metres < Math.hypot(ray.y, ray.z))
    }
  }
})

test('only a view through the open counter reveals the desk visitor, even for an old sighting', (t) => {
  const h = setup(t, { players: [player(0, watch)] })
  const a = h.join(tokens[0])
  h.advance()
  const state = { ...a.state, forest: { animals: [{ ...postSeats.desk, id: 'post/inky', species: 'jay' }] } }
  const option = (x, z, known = false) => journalInteractions(state, { ...a.player, x, y: 0, z }, known ? 'recorded' : 'new').find((o) => o.name === 'Jay')
  const sight = option(35.09, 15.21)
  assert.ok(sight && option(32.74, 14.41))
  assert.ok(!option(40, 16.9) && !option(31, 16.9) && !option(35, 26))
  assert.deepEqual(sightingEntries(state, { x: 40, z: 16.9 }, sight.subject).ids, [])
  state.journal = { entries: { 'sight:jay': { first: { by: 1 } } } }
  assert.ok(option(35, 15, true) && !option(40, 16.9, true))
})

test('the gull calls from a shared perch even across a lost frame and a calendar tick', () => {
  const events = []
  function listener() {
    const hear = deskSounds({ play: ({ job }) => events.push(job.traits.call) })
    return (activity, phrase, islandTime) => {
      const gull = { ...postSeats.roof, id: 'post/smudge', activity, phrase }
      const jay = { ...postSeats.desk, id: 'post/inky', activity: 'reading', phrase: phrase * 5 }
      hear(watch, { forest: { animals: [gull, jay] }, islandTime })
    }
  }
  for (const dropped of [true, false]) {
    const hear = listener()
    hear('watching', 0.1, 83.8)
    hear('watching', 1.4, 83.975)
    if (!dropped) hear('mewing', 0.09, 83.98833)
    hear('mewing', 0.19, 84.00166)
    hear('mewing', 0.29, 84.015)
  }
  assert.deepEqual(events, ['mew', 'mew'])
})
