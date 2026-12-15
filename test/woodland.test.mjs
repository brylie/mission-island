import assert from 'node:assert/strict'
import test from 'node:test'
import { animalSides, clipPose, footPosition } from '../src/animals/animal-pose.ts'
import { muzzle, roeStance } from '../src/animals/roe-stance.ts'
import { roeDeerModel } from '../src/assets/geometry/roe-deer.ts'
import { gathering } from '../src/assets/geometry/green-life.ts'
import { cellAt, cellIndex } from '../src/habitat/habitat-grid.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { journalInteractions } from '../src/journal/sightings.ts'
import { createForestLife, woodlandPatch } from '../src/simulation/forest-life.ts'
import { nearestVisitor } from '../src/simulation/roe-trail.ts'
import { groundHeight } from '../src/terrain.ts'
import { distance, offset } from '../src/world.ts'
import { birdTrees, grip, listeningSites, weighWood } from '../src/woodland-sites.ts'
import { createMarsh } from '../src/simulation/alder-marsh.ts'
import { alderMarsh, listeningPlaces } from '../src/worlds/starter/layout/wildlife.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const [west, alder] = listeningPlaces
const day = { hour: 10, rain: 0 }
const step = (patch, weather = day, visitors = []) => patch.step(0.1, visitors, weather, false)
const find = (frame, species) => frame.animals.find((a) => a.species === species)

test('forests keep their authored sites, admit wild ones by landscape and never allocate a patch in town', () => {
  const wild = listeningSites()
  assert.deepEqual(wild, listeningSites())
  assert.deepEqual(listeningSites(12, 0), listeningPlaces)
  assert.ok(wild.length > 3 && wild.length < 20)
  for (const site of wild.slice(listeningPlaces.length)) assert.ok(weighWood(site).score > 0)
  assert.equal(weighWood({ x: 0, z: -111 }).score, 0)
  assert.equal(createForestLife()({ players: [player(0, { x: 35, z: 17 }, { connected: true })], weather: day, islandTime: 0 }), undefined)
})

test('an actual planted stem supports the toes and a low bough supports the jay', () => {
  const patch = woodlandPatch(west, 0)
  const [pine, rowan] = birdTrees(west)
  const first = step(patch)
  assert.equal(find(first, 'jay').y, rowan.perch.y)
  assert.ok(rowan.perch.y - groundHeight(rowan.perch) < 4)
  const bird = find(first, 'woodpecker')
  assert.equal(distance(bird, grip(pine, 1.4)), 0)
  assert.ok(Math.abs(bird.y - groundHeight(bird) - 1.4) < 0.1)
  let frame = first
  const activities = new Set(), occupied = new Set()
  for (let i = 0; i < 900; i++) {
    const next = step(patch)
    for (const species of ['woodpecker', 'jay', 'roe-deer']) {
      const current = find(next, species), before = find(frame, species)
      assert.ok(Math.hypot(distance(current, before), current.y - before.y) < 2.2, species)
      activities.add(current.activity)
      if (species === 'roe-deer') occupied.add(cellIndex(patch.grid, current))
    }
    frame = next
  }
  assert.ok(occupied.size > 2)
  for (const action of ['probing', 'climbing', 'flying', 'calling', 'grazing']) assert.ok(activities.has(action), action)
  assert.ok(frame.tracks.length > 0 && frame.tracks.length <= 24)
})

test('food, shelter, predation and a disturbance change what is visible', () => {
  const patch = woodlandPatch(alder, 0)
  const fallen = cellAt(patch.grid, gathering.blowdown)
  const start = fallen.cover
  patch.step(0.1, [], day, true)
  assert.ok(fallen.cover > start)
  const wet = step(patch, { hour: 11, rain: 1 })
  assert.equal(fallen.cover, start)
  assert.equal(find(wet, 'jay').activity, 'sheltering')
  assert.equal(find(wet, 'woodpecker').activity, 'sheltering')
  const night = { hour: 22, rain: 0 }
  let glide = false
  for (let i = 0; i < 2400; i++) {
    const owl = find(step(patch, night), 'tawny-owl')
    if (owl?.activity === 'gliding' && owl.y > groundHeight(owl) + 1) glide = true
  }
  assert.ok(glide)
  assert.ok(patch.state.tally.caught + patch.state.tally.escaped > 0)
  const still = { x: west.x + 10, z: west.z, noise: 0 }
  const moving = { ...still, x: west.x - 12, noise: 9 }
  assert.equal(nearestVisitor(west, [still, moving]).visitor, moving)
  const watch = woodlandPatch(west, 0)
  assert.equal(find(step(watch, day, [still]), 'roe-deer').activity, 'alert')
  assert.equal(find(step(watch, day, [still, moving]), 'roe-deer').activity, 'fleeing')
})

test('one host supplies the same moving animals and a single permanent note to both clients', (t) => {
  const h = setup(t, {
    players: [player(0, { x: west.x + 19, z: west.z }), player(1, { x: west.x + 22, z: west.z })],
    arrange(save) { save.islandTime = 80 },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance(8)
  assert.ok(a.state.forest.animals.length)
  assert.deepEqual(a.state.forest, b.state.forest)
  const record = (client) => journalInteractions(client.state, client.player).find((o) => o.name.includes('Roe deer'))
  b.request('interact', { choice: interactionChoice(record(b)) })
  a.request('interact', { choice: interactionChoice(record(a)) })
  h.advance()
  assert.equal(a.state.journal.entries['sight:doe'].first.by, 1)
  assert.equal(record(a), undefined)
  const saved = h.game.snapshotForSave()
  assert.equal(saved.world.forest, undefined)
  const rejoined = setup(t, { saved }).join(tokens[0])
  assert.equal(rejoined.state.journal.entries['sight:doe'].first.by, 1)
})

test('planted hooves meet the actual sloping Westfell terrain during feeding, standing and travel', () => {
  for (const clip of ['walk', 'bound', 'graze', 'watch', 'alert']) {
    for (let i = 0; i < 150; i++) {
      const at = { x: west.x + Math.sin(i) * 5, z: west.z + Math.cos(i) * 5, heading: i * 0.13 }
      const sample = () => clipPose('roe-deer', clip, i * 0.041)
      const original = sample()
      if (clip === 'graze') assert.ok(muzzle(original).y < 0.11)
      const posed = roeStance(sample(), at, groundHeight, Number(clip !== 'walk' && clip !== 'bound'))
      if (clip === 'graze') {
        const nose = muzzle(posed)
        const air = nose.y + groundHeight(at) - groundHeight(offset(at, 0, nose.z))
        assert.ok(air > 0.02 && air < 0.1)
      }
      for (const [side, sign] of animalSides) {
        for (const leg of ['fore', 'hind']) {
          const foot = footPosition('roe-deer', leg, side, posed)
          const base = footPosition('roe-deer', leg, side, original)
          const mark = offset(at, sign * roeDeerModel.joints[leg + 'Upper'].pivot[0], foot.z)
          const miss = foot.y + groundHeight(at) - groundHeight(mark)
          assert.ok(miss >= -0.001 && (base.y > 0.013 || miss < 0.005), clip + ' ' + miss)
        }
      }
    }
  }
})

test('the owl has a separate roost and rain cannot trap the jay at an occupied tree', () => {
  const habitat = woodlandPatch(alder, 0)
  const weather = { hour: 10, rain: 1 }
  const first = step(habitat, weather)
  const jay = find(first, 'jay')
  assert.equal(jay.activity, 'sheltering')
  assert.ok(distance(jay, find(first, 'tawny-owl')) > 1)
  const walkers = [{ ...habitat.trees[1].plant, noise: 0 }]
  let fled = false
  for (let i = 0; i < 500; i++) {
    if (i === 30) weather.hour = 22
    const frame = step(habitat, weather, walkers)
    const singer = find(frame, 'jay'), owl = find(frame, 'tawny-owl')
    if (i < 25 && singer.activity === 'flying') fled = true
    if (owl && owl.activity !== 'gliding' && singer.activity !== 'flying') assert.ok(distance(singer, owl) > 0.1)
  }
  assert.ok(fled)
})

test('a crew can follow the same deer and its tracks across the wake boundary', () => {
  const visitor = player(1, west, { connected: true })
  const simulate = createForestLife([west])
  const world = { players: [visitor], weather: day, islandTime: 0 }
  let furthest = 0
  for (let i = 0; i < 320; i++) {
    const frame = simulate(world)
    assert.ok(frame && frame.tracks.length <= 24)
    const deer = find(frame, 'roe-deer')
    furthest = Math.max(furthest, distance(deer, west))
    Object.assign(visitor, { x: deer.x, z: deer.z - 1 })
  }
  assert.ok(furthest > 105)
})

test('a frog crouches at the lip and hops back when the nearer walker circles behind it', () => {
  const marsh = createMarsh()
  const home = alderMarsh.refuges[0]
  const world = { players: [player(0, home, { connected: true })], weather: { hour: 22, rain: 0 } }
  let frog
  for (let i = 0; i < 60; i++) {
    frog = marsh(world, 0.1)[0]
    assert.ok(distance(frog, home) <= 0.67)
    if (i > 30) assert.equal(frog.state, 'alert')
  }
  const beyond = { x: frog.x + (frog.x - home.x) * 0.1, z: frog.z + (frog.z - home.z) * 0.1 }
  world.players.push(player(1, beyond, { connected: true }))
  for (let i = 0; i < 7; i++) frog = marsh(world, 0.1)[0]
  assert.ok(distance(frog, home) < 0.52)
})
