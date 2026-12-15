import test from 'node:test'
import assert from 'node:assert/strict'
import { waitingRoom as office } from '../src/assets/geometry/packet-office.ts'
import { visibleArm } from '../src/camera-clearance.ts'
import { landingMarks, markCount } from '../src/ferry-marks.ts'
import { ferryStages, initialFerryRepair } from '../src/ferry-repair.ts'
import { routeContactHeight } from '../src/route-contact.ts'
import { moor } from '../src/assets/geometry/quay.ts'
import { ferryLandingModel } from '../src/assets/geometry/ferry-terminal-model.ts'
import { groundHeight, waterLevel } from '../src/terrain.ts'
import { ferryTerminal } from '../src/world.ts'
import { canOccupyGround, stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { ferryYard, rampDeck, tallyBoard, yardDrop } from '../src/worlds/starter/ferry-terminal.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { setup, player, tokens } from './support/game-harness.mjs'

const { site } = office
const front = site.z + site.d / 2

test('the six marks stay at the landing across stage changes, including old hauls', () => {
  const { ferryRepair: repair } = initialFerryRepair()
  assert.deepEqual(landingMarks(repair), [])
  repair.ledger[0].crates = [1, 0]
  repair.ledger[0].fitted = [{ slot: 0, material: 'stone' }]
  assert.deepEqual(landingMarks(repair), ['stone'])
  repair.ledger[0].crates[1]++
  repair.stage++
  repair.ledger.push({ coins: [0, 0], crates: [0, 1], fitted: [{ slot: 1, material: 'timber' }] })
  assert.deepEqual(landingMarks(repair), ['stone', 'freight', 'timber'])
  repair.stage = ferryStages.length
  repair.ledger = ferryStages.map(({ coins, crates }) => ({ coins: [coins, 0], crates: [0, crates] }))
  assert.deepEqual(landingMarks(repair), Array(markCount).fill('freight'))
})

test('the ticket hatch faces two walkable approaches and clears the freight yard', () => {
  assert.ok(front + office.roof.canopy < ferryYard.minZ)
  assert.equal(routeContactHeight(yardDrop), 0.06)
  assert.ok(!canOccupyGround(site, 0.4, -1))
  assert.ok(canOccupyGround(yardDrop, 2.8, 0))
  const z = front + 1.2
  for (let x = tallyBoard.x; x < site.x + office.door.x; x += 0.1) {
    assert.ok(canOccupyGround({ x, z }, 0.4, 0))
  }
  // The host stopped a walker at z -29.8233 on the ordinary approach.
  const eye = { x: site.x + 0.22, y: 1.65, z: -29.8233 }
  assert.ok(canOccupyGround(eye, 0.36, 0))
  assert.equal(routeContactHeight(eye), 0.06)
  assert.equal(visibleArm(eye, { ...eye, z: eye.z + 4 }), 1)
  assert.ok(visibleArm(eye, { ...eye, z: eye.z - 4 }) < 0.03)
  for (const y of [1.32, office.roof.base + 0.4]) {
    const stop = visibleArm({ x: site.x, y, z }, { ...site, y })
    assert.ok(stop > 0 && stop < 1)
  }
})

test('an old save in the ticket room moves visitors and parcels once with no change of ownership', (t) => {
  const before = setup(t, { players: [player(0)] }).game.snapshotForSave()
  const at = { x: site.x, z: front - 0.5 }
  Object.assign(before.crew[0].player, { ...at, y: 0, grounded: true })
  const parcel = before.world.items.find((item) => item.kind === 'crate' && !item.onBed && !item.delivered)
  Object.assign(parcel, { ...at, x: at.x - 1 })
  delete before.packetOffice
  const run = setup(t, { saved: before })
  const guest = run.join(tokens[0]).player
  const save = run.game.snapshotForSave()
  const moved = save.world.items.find(({ id }) => id === parcel.id)
  assert.ok(canOccupyGround(guest, 0.4, 0))
  assert.ok(canOccupyGround(moved, 0.65, 0))
  assert.ok(Math.hypot(moved.x - guest.x, moved.z - guest.z) > 1)
  assert.equal(moved.holder, parcel.holder)
  assert.equal(before.crew[0].player.z, at.z)
  assert.equal(prepareJuniperSave(save), save)
})

test('a truck moved clear of the counter takes its cargo with it', (t) => {
  const save = setup(t, { players: [player(0)] }).game.snapshotForSave()
  const { truck, items } = save.world
  const box = items.find((item) => item.kind === 'crate' && !item.delivered)
  Object.assign(truck, { x: site.x, z: front - 0.1 })
  Object.assign(box, { x: truck.x, z: truck.z + 0.65, onBed: true })
  delete save.packetOffice
  const after = prepareJuniperSave(save)
  const moved = after.world.truck
  assert.ok(canOccupyGround(moved, 3.3, 0))
  const parcel = after.world.items.find(({ id }) => id === box.id)
  assert.equal(parcel.x, moved.x)
  assert.ok(Math.abs(parcel.z - moved.z - 0.65) < 1e-6)
  assert.equal(prepareJuniperSave(after), after)
})

test('the sill, press and lamp fit the aperture, the table is deep enough and the eave shelters them', () => {
  const { ticket, shelf, glow, roof } = office
  const sill = office.sill + office.jamb / 2
  const lever = sill + ticket.press[1] + ticket.lever + ticket.knob / 2
  assert.ok(lever < glow.at - glow.glass / 2)
  assert.ok(glow.at + glow.glass / 2 < office.lintel - office.jamb / 2)
  assert.ok(Math.abs(ticket.penX - office.opening) + ticket.press[0] / 2 < office.hole / 2)
  assert.ok(roof.canopy > shelf.depth / 2)
  assert.ok(ticket.shelf[2] + shelf.depth / 2 > site.d / 2)
  assert.ok(roof.base + roof.fall + roof.edge + roof.trim / 2 < site.h)
})

test('both workers stop at the board and cannot fall through its panel or the old save clearance', (t) => {
  for (const z of [-28.19, -31.89]) {
    const start = { ...tallyBoard, z }
    const walker = { player: { ...start, y: 0, grounded: true, swimming: false }, verticalSpeed: 0 }
    const sign = Math.sign(tallyBoard.z - z)
    for (let i = 0; i < 16; i++) stepPlayerOnTerrain(walker, [], { x: 0, z: sign }, false, 1 / 30, () => -Infinity)
    const gap = sign * (tallyBoard.z - walker.player.z)
    assert.ok(gap > 0.21 && gap < 1)
    const eye = { ...walker.player, y: 1.65 }
    assert.equal(visibleArm(eye, { ...start, y: eye.y }), 1)
    assert.ok(visibleArm(eye, { ...eye, z: eye.z + sign * 2 }) < 0.5)
  }
  const save = setup(t, { players: [player(0)] }).game.snapshotForSave()
  delete save.packetOffice
  Object.assign(save.crew[0].player, tallyBoard)
  const moved = prepareJuniperSave(save)
  assert.ok(canOccupyGround(moved.crew[0].player, 0.36, 0))
  assert.equal(prepareJuniperSave(moved), moved)
})

test('old fenders hang clear of dry sand and both wet rows land in water, with pile toes below the bed', () => {
  const { near, far } = rampDeck
  const { posts, rail } = ferryLandingModel.deck
  for (const sign of [-1, 1]) {
    const x = ferryTerminal.x + sign * (ferryTerminal.width / 2 + moor.tire.hang)
    const old = near + ferryLandingModel.braced.pileOffsetsZ[moor.flotsam.mooring]
    for (const z of [old, near - posts.endInset - 2 * posts.spacing, near - posts.endInset - 3 * posts.spacing]) {
      const bottom = moor.tire.lift - moor.tire.radius - moor.tire.width / 2
      assert.ok(bottom < waterLevel)
      assert.ok(groundHeight({ x, z }) < bottom)
    }
    const line = ferryTerminal.x + sign * (ferryTerminal.width / 2 - rail.sideInset)
    for (let z = far; z < near; z += 0.15) assert.ok(groundHeight({ x: line, z }) > -moor.foot)
  }
})
