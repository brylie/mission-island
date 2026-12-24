import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { islandSaveFile } from '../server/save.ts'
import { igniteFire } from '../server/wildfire.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { distance, extinguisherStations } from '../src/world.ts'
import { fireSite } from '../src/wildfire.ts'
import { meadow } from '../src/assets/geometry/pasture.ts'
import { firstPasture } from '../src/simulation/pasture.ts'
import { learnerVehicleLayout } from '../src/worlds/starter/layout/places.ts'
import { farmyard } from '../src/worlds/starter/layout/sites.ts'
import { player, setup } from './support/game-harness.mjs'

const station = extinguisherStations.find(({ id }) => id === 'farm')
const former = { x: 24, z: -7, heading: 0 }
const bay = learnerVehicleLayout.tractor.park
const extinguisher = (save) => save.world.items.find((item) => item.kind === 'extinguisher' && distance(item, station) < 0.01)

function oldSave(t) {
  const h = setup(t, { players: [player(0)] })
  const save = h.game.snapshotForSave()
  delete save.farmCourt
  delete save.world.farmstead
  Object.assign(extinguisher(save), { x: 26.4, z: -8.6 })
  Object.assign(save.world.vehicles.tractor, former)
  save.world.farm.fill('grass')
  save.world.farm[0] = 'watered'
  save.growth[0] = 9
  const p = firstPasture(save.islandTime)
  save.world.greenLife.pasture = p
  for (const sheep of p.sheep) {
    sheep.x += 5 - meadow.x
    sheep.z += -6.5 - meadow.z
  }
  p.sheep[0].x += 0.13
  p.side = 1
  p.lastBell = 1
  p.rang = save.islandTime
  return save
}

test('the forest farm inherits the old crop, grazing positions, bell, parked equipment and a fire already in progress', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'juniper-move-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = islandSaveFile(dir, 5173)
  const save = oldSave(t)
  const fire = igniteFire(save.world.events, save.islandTime, { site: 'farm-hedge', size: 'blaze' })
  const hedge = fireSite(fire.site)
  for (const s of fire.hotspots) {
    s.x += 20.5 - hedge.x
    s.z += -17.5 - hedge.z
  }
  fire.bearings = { cairn: 300 }
  file.write(save)
  const old = file.load()
  const next = prepareJuniperSave(old)
  assert.ok(next.farmCourt && !old.farmCourt)
  assert.equal(prepareJuniperSave(next), next)
  assert.equal(next.world.farm[0], 'watered')
  assert.equal(next.growth[0], 9)
  const flock = next.world.greenLife.pasture
  assert.ok(Math.abs(flock.sheep[0].x - meadow.flock[0].x - 0.13) < 1e-8)
  assert.equal(flock.side, 1)
  assert.equal(flock.grass, save.world.greenLife.pasture.grass)
  assert.ok(distance(next.world.vehicles.tractor, bay) < 0.01)
  assert.equal(next.world.vehicles.tractor.heading, bay.heading)
  assert.ok(extinguisher(next), 'a stored extinguisher moves onto its new plinth')
  const moved = next.world.events.fire
  assert.equal(moved.bearings, undefined)
  assert.equal(moved.hotspots[0].heat, fire.hotspots[0].heat)
  assert.ok(distance(moved.hotspots[0], hedge) < 0.01)
  file.write(next)
  assert.deepEqual(file.load().world.greenLife.pasture, flock)
  save.world.greenLife.pasture.sheep[0].z = 999
  file.write(save)
  assert.throws(() => file.load(), /Could not load/)
})

test('relocation respects a tractor in use, a blocked berth and an extinguisher moved by a player', (t) => {
  for (const why of ['rider', 'parked', 'blocked']) {
    const save = oldSave(t)
    const tractor = save.world.vehicles.tractor
    const worker = save.crew[0].player
    if (why === 'rider') Object.assign(worker, former, { seat: 'driver', vehicle: 'tractor' })
    if (why === 'parked') tractor.x += 2
    if (why === 'blocked') Object.assign(worker, bay)
    const item = save.world.items.find((item) => item.kind === 'extinguisher' && item.x === 26.4)
    Object.assign(item, { x: farmyard.beds.x, z: farmyard.beds.z - 5 })
    const restored = prepareJuniperSave(save)
    assert.deepEqual(restored.world.vehicles.tractor, tractor)
    assert.deepEqual(restored.world.items[item.id], item)
  }
})
