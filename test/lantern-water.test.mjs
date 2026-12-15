import test from 'node:test'
import assert from 'node:assert/strict'
import { lanternWater as site } from '../src/assets/geometry/lantern-site.ts'
import { footContacts, pressure } from '../src/foot-contact.ts'
import { footGround } from '../src/audio/surface.ts'
import { waterActors } from '../src/island-render-pose.ts'
import { onCircle, walkLine, waterAt } from '../src/lantern-water.ts'
import { stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { walkingHeight, waterDepth } from '../src/terrain.ts'
import { distance } from '../src/world.ts'

function walker({ x, z }, id = 0) {
  return { player: { x, z, y: walkingHeight({ x, z }), id, connected: true, grounded: true, heading: 0 }, verticalSpeed: 0 }
}

function walk(motion, at, inspect = () => {}) {
  const { player } = motion
  let steps = 0
  while (distance(player, at) > 0.1 && steps++ < 620) {
    const gap = distance(player, at)
    const input = { x: (at.x - player.x) / gap, z: (at.z - player.z) / gap }
    stepPlayerOnTerrain(motion, [], input, false, 1 / 60, () => -Infinity)
    inspect(player)
  }
  assert.ok(distance(player, at) < 0.1, JSON.stringify({ player, at }))
}

test('the entire hillside line can be walked in both directions without climbing, jumping or branching', () => {
  const line = walkLine(), motion = walker(line[0])
  let length = 0, steepest = 0
  for (const [i, p] of line.entries()) {
    if (i) {
      const along = distance(p, line[i - 1])
      length += along
      steepest = Math.max(steepest, Math.abs(walkingHeight(p) - walkingHeight(line[i - 1])) / along)
    }
    assert.ok(onCircle(p))
    assert.ok(!line.slice(0, Math.max(0, i - 16)).some((q) => distance(p, q) < site.labyrinth.walk), 'the gravel stays separate at ' + i)
  }
  assert.ok(length > 250 && length < 256)
  assert.ok(steepest < 0.25)
  for (const p of line.concat([...line].reverse())) {
    walk(motion, p, (player) => {
      assert.ok(player.grounded && onCircle(player), JSON.stringify({ player, p }))
    })
  }
  assert.equal(footGround(motion.player, motion.player).surface, 'gravel')
})

test('a running start becomes a swim then a wade out of the pond, with a dry footbridge upstream', () => {
  const motion = walker({ ...site.deck, z: site.deck.z - 5 })
  const { player } = motion
  walk(motion, site.deck)
  assert.equal(footGround(player, player).surface, 'boards')
  assert.deepEqual(waterActors({ players: [player] }), [])
  walk(motion, { x: site.deck.x, z: site.z })
  assert.ok(player.swimming)
  assert.ok(player.y > site.level - 1 && player.y < site.level)
  assert.deepEqual(waterActors({ players: [player] }), [player])
  let waded = false
  walk(motion, { x: site.x + 11, z: site.z }, (p) => {
    if (p.swimming || waterDepth(p) < 0.2) return
    assert.deepEqual(waterActors({ players: [p] }), [p])
    assert.equal(waterAt(p), site.level)
    waded = true
  })
  assert.ok(waded && !player.swimming)
  const crossing = walker({ ...site.crossing, x: site.x + 6 })
  walk(crossing, { x: site.x - 6, z: site.crossing.z }, (p) => assert.ok(p.grounded && !p.swimming))
})

test('foot contacts follow separate boots, spring back, and stamp neither truck beds nor teleports', () => {
  const trail = footContacts()
  const a = walker(site.deck).player, b = walker({ x: site.x + 8.2, z: site.z }, 1).player
  trail.step(1, a, a, 5)
  // Babylon exposes coordinates through accessors on the prototype.
  const rendered = Object.create({
    get x() { return b.x },
    get z() { return b.z },
  })
  trail.step(1, b, rendered, 3)
  const [left, right] = trail.marks.map(([m]) => m)
  assert.equal(left.wet, undefined)
  assert.equal(right.wet, site.level)
  assert.ok(Number.isFinite(right.x) && Number.isFinite(right.z))
  assert.ok(pressure(left) > pressure(right))
  trail.advance(0.65)
  assert.ok(pressure(left) > 0 && pressure(left) < left.force)
  for (let i = 0; i < 10; i++) trail.step(1, b, b, 6)
  assert.equal(trail.marks[1].length, 3)
  assert.notEqual(trail.marks[1][0].x, trail.marks[1][1].x)
  trail.advance(1.2)
  trail.step(1, a, a, 40)
  trail.step(1, { ...b, truckSurface: 'bed' }, b, 1)
  assert.deepEqual(trail.marks, [[], []])
})

test('two observers see the same delayed dusk departure, with an open route over the pond at either pace', async () => {
  const { batFlight } = await import('../src/simulation/twilight.ts')
  const { roost } = await import('../src/assets/geometry/roost.ts')
  const clock = (hour, dayMinutes, rain = 0, day = 0) => ({
    weather: { hour, rain },
    islandTime: day * 480 + (hour - 6) * 20,
    dayMinutes,
  })
  assert.equal(batFlight(clock(17.94, 60)).length, 0)
  assert.equal(batFlight(clock(22, 8)).length, 0)
  const first = batFlight(clock(18.34, 60))
  assert.ok(first.some((b) => b?.behavior === 'emerging') && first.some((b) => !b))
  const later = batFlight(clock(19, 60))
  assert.equal(later.filter(Boolean).length, roost.count)
  assert.deepEqual(later, batFlight(clock(19, 60)))
  assert.notDeepEqual(later, batFlight(clock(19, 60, 0, 1)))
  assert.ok(batFlight(clock(19, 60, 1)).filter(Boolean).length < later.length)
  for (const pace of [8, 60]) {
    const start = clock(roost.departure, pace)
    for (let i = 0; i < 300; i++) {
      const t = start.islandTime * pace / 8 + i / 12
      const group = batFlight(start, t)
      for (const bat of group) {
        if (!bat) continue
        assert.ok(bat.y > Math.max(walkingHeight(bat), waterAt(bat)) + 0.6)
      }
    }
  }
})

test('old saves move out of the pond once and a current swimmer stays put', async () => {
  const { createGame } = await import('../server/game.ts')
  const { prepareJuniperSave } = await import('../server/juniper-save.ts')
  const save = createGame().snapshotForSave()
  delete save.mill
  Object.assign(save.world.truck, { x: site.x, z: site.z })
  const ready = prepareJuniperSave(save)
  assert.ok(ready.mill && !waterDepth(ready.world.truck))
  assert.equal(save.world.truck.x, site.x)
  assert.equal(prepareJuniperSave(ready), ready)
})

test('the entire curved bank blends continuously into Highwood and soil stays below the boards', async () => {
  const { groundHeight } = await import('../src/terrain.ts')
  for (const [x, z] of [[-451.089, 269], [-412.911, 258.8], [-425.05, 286.46]]) {
    for (const [dx, dz] of [[0.001, 0], [0, 0.001]]) {
      const jump = groundHeight({ x: x + dx, z: z + dz }) - groundHeight({ x: x - dx, z: z - dz })
      assert.ok(Math.abs(jump) < 0.01, JSON.stringify({ x, z, jump }))
    }
  }
  for (const d of [site.deck, site.crossing]) {
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 40; j++) {
      const p = { x: d.x + d.w * (i / 20 - 0.5), z: d.z + d.d * (j / 40 - 0.5) }
      assert.ok(groundHeight(p) <= d.y - 0.08, JSON.stringify({ p, y: groundHeight(p) }))
    }
  }
})

test('the bridge and jetty support cargo and the local waterline stops a flatbed on the wading shelf', async () => {
  const { createCargoPhysics } = await import('../src/simulation/cargo.ts')
  const { crateSize } = await import('../src/world.ts')
  const physics = createCargoPhysics()
  const planks = [{ ...site.deck, z: 255.1 }, site.crossing]
  const crates = planks.map((p, id) => {
    const item = { id, kind: 'crate', holder: null, heading: 0, delivered: false }
    physics.release(item, p, p.y + 1)
    return item
  })
  let truck = physics.parkTruck({ x: -422, z: 264, heading: -Math.PI / 2 })
  for (let i = 0; i < 120; i++) truck = physics.step(crates, truck, { x: 0, z: 1 }, 1 / 30)
  assert.ok(truck.x > -425 && truck.y > site.level, JSON.stringify(truck))
  for (const item of crates) assert.ok(Math.abs(item.y - planks[item.id].y - crateSize / 2) < 0.02, JSON.stringify(item))
})

test('a cast, ring buoy and range reading agree on the water surface clear of either plank landing', async () => {
  const { castPoint } = await import('../src/simulation/fishing.ts')
  const { restingHeight } = await import('../server/items.ts')
  const { rangeFind } = await import('../src/spotting.ts')
  const cast = castPoint({ ...site.deck, z: 254, heading: 0 }, 0.8)
  assert.ok(cast)
  assert.equal(restingHeight({ ...cast, kind: 'ring-buoy' }), site.level)
  assert.equal(castPoint({ ...site.deck, heading: 0 }, 0), undefined)
  for (const point of [cast, site.deck, site.crossing]) {
    const hit = rangeFind({ ...point, y: 12 }, { x: 0, z: 0, y: -1 })
    assert.equal(hit.surface, point === cast ? 'water' : 'ground')
    assert.ok(Math.abs(hit.y - (point.y ?? site.level)) < 0.05, JSON.stringify(hit))
  }
})

test('both bank refuges stay dry across the whole frog run and are visible from journal range', async () => {
  const { frogBanks, createMarsh } = await import('../src/simulation/alder-marsh.ts')
  const { sightingRange } = await import('../src/journal/sightings.ts')
  const { marshBands } = await import('../src/assets/geometry/water-gardens.ts')
  assert.ok(marshBands.frogRange >= sightingRange + 5.9)
  const banks = frogBanks.slice(-2)
  const use = createMarsh()
  for (let i = 0; i < 6000; i++) {
    const players = banks.map((at) => ({ connected: true, x: at.x + Math.cos(i / 90), z: at.z + Math.sin(i / 90) }))
    const frogs = use({ players, weather: { rain: 0.4, hour: 21, wind: 0.5 } }, 0.1)
    for (const frog of frogs.slice(-2)) assert.equal(waterDepth(frog), 0)
  }
})

test('broken shelves close into the real banks, carry weight and leave both approaches open', async () => {
  const { exposedBanks } = await import('../src/assets/mill-ledges.ts')
  const { lensFloor } = await import('../src/camera-clearance.ts')
  const { ledgeTop } = await import('../src/ledge-top.ts')
  const { bankSprays } = await import('../src/bank-sprays.ts')
  const { groundHeight } = await import('../src/terrain.ts')
  const { propTop } = await import('../src/scenery.ts')
  const point = ([x,, z]) => ({ x, z })
  for (const { sections } of exposedBanks()) {
    let count = 0
    for (const [i, row] of sections.entries()) {
      for (const [j, corner] of row.entries()) {
        const p = point(corner)
        const above = corner[1] - groundHeight(p)
        if (!i || !j || i === sections.length - 1 || j === row.length - 1) assert.ok(above < -0.39)
        if (above <= 0.06 || !i || !j) continue
        const a = sections[i - 1][j - 1], b = sections[i - 1][j]
        // A point strictly inside a triangle, clear of the shared edge.
        const centre = corner.map((v, k) => (v + a[k] + b[k]) / 3)
        const hit = point(centre)
        if (centre[1] <= groundHeight(hit)) continue
        assert.ok(ledgeTop(hit) >= centre[1] - 1e-6, 'falling through stone at ' + JSON.stringify(hit))
        assert.ok(propTop(hit, 0) >= centre[1] - 1e-6)
        assert.ok(lensFloor(hit) >= centre[1] - 1e-6)
        count++
      }
    }
    assert.ok(count > 0)
  }
  assert.equal(lensFloor(site.deck), site.deck.y)
  assert.equal(lensFloor({ ...site.deck, z: 259 }), site.level)
  assert.ok(lensFloor(site.crossing) < site.crossing.y, 'players can look through the arches')
  const plants = bankSprays()
  assert.deepEqual(plants, bankSprays())
  for (const p of plants) {
    assert.ok(groundHeight(p) > site.level + 1.2)
    assert.ok(Math.abs(site.x - p.x) > site.crossing.w / 2)
  }
  for (const p of [site.grate, site.inlet, site.deck, site.crossing, site.workingBank]) assert.equal(ledgeTop(p), -Infinity)
})

test('previewing a track through the west bank cuts its ledges and undo restores the same surface', async () => {
  const { ledgeTop } = await import('../src/ledge-top.ts')
  const { previewRoadLayouts } = await import('../src/roads.ts')
  const { starterRoads } = await import('../src/worlds/starter/layout/roads.ts')
  const draft = { id: 'shelf-study', name: 'Shelf study', kind: 'track', points: [{ x: -446, z: 231 }, { x: -446, z: 296 }], bends: [0] }
  const point = { x: -447, z: 259.1 }
  const { groundHeight } = await import('../src/terrain.ts')
  const surface = () => Math.max(groundHeight(point), ledgeTop(point))
  const first = surface()
  const lip = { x: -444.5, z: 255.7 }
  const exposed = ledgeTop(lip)
  try {
    previewRoadLayouts([...starterRoads, draft])
    assert.ok(Number.isFinite(ledgeTop(lip)) && ledgeTop(lip) < exposed - 2)
    assert.ok(surface() < first - 2)
    assert.equal(surface(), groundHeight(point), 'a buried ledge should not be left standing across the track')
  }
  finally {
    previewRoadLayouts(starterRoads)
  }
  assert.equal(surface(), first)
  assert.equal(ledgeTop(lip), exposed)
})
