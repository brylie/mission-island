import { groundSurface } from '../src/audio/surface.ts'
import { civic } from '../src/assets/geometry/civic.ts'
import { walkingHeight } from '../src/terrain.ts'
import { itemGroundClearance, restingHeight } from '../server/items.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { clinicRamp, schoolPaving } from '../src/school-paving.ts'
import { netShedHouse } from '../src/assets/geometry/net-shed.ts'
import { flatbedRunning } from '../src/vehicles/flatbed.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { canGrow } from '../src/assets/floor-community.ts'
import { routeContactHeight } from '../src/route-contact.ts'
import { atticWindows, openings } from '../src/assets/window-seats.ts'
import { householdPaper, sashSection, paintShop } from '../src/assets/geometry/rooms.ts'
import { starterHouseModel, joinery } from '../src/assets/geometry/starter-house.ts'
import { coastalDetails } from '../src/assets/geometry/coastal-architecture.ts'
import { interactiveWorldLook } from '../src/assets/recipes/interactive-world-effects.ts'
import { crewHomes, wrenCottage, greenHomes, publicBuildings, starterShaderSites } from '../src/worlds/starter/layout/places.ts'
import { cottageWalk, doorstep } from '../src/assets/geometry/cottage-threshold.ts'
import { wardrobeModel } from '../src/assets/geometry/starter-furniture.ts'
import { starterDecorationOffsets } from '../src/worlds/starter/layout/sites.ts'

const { windows } = starterHouseModel
const homes = [...crewHomes.map((home) => home.building), wrenCottage, ...greenHomes, ...publicBuildings]

test('casements clear the entry on narrow walls and fit below the eaves on the return walk', () => {
  const panelCount = householdPaper.valance.widths.length
  assert.equal(panelCount * householdPaper.panels, householdPaper.columns ** 2)
  assert.equal(openings(netShedHouse, false).filter((s) => s.nx).length, 0)
  for (const home of [...homes, netShedHouse]) {
    // The schoolroom has real windows in its shell and no painted ones.
    if (home.frontage === 'school') {
      assert.equal(openings(home, true).length, 0)
      continue
    }
    const seats = openings(home, true)
    assert.equal(new Set(seats.filter((s) => s.nz < 0).map((s) => s.motif)).size, 2)
    for (const seat of seats) {
      const width = seat.large ? coastalDetails.sideLights.width : windows.frame.size[0] * seat.scale
      const half = width / 2
      const height = seat.large ? coastalDetails.sideLights.height : windows.frame.size[1]
      assert.ok(seat.motif >= 0 && seat.motif < panelCount, home.frontage)
      assert.ok(seat.y + height / 2 < home.h, home.frontage)
      if (seat.nz) {
        assert.ok(Math.abs(seat.x) - half >= joinery.jamb.dx + joinery.jamb.size[0] / 2 - 1e-6, home.frontage)
        assert.ok(Math.abs(seat.x) + half <= home.w / 2, home.frontage)
      }
      else {
        assert.ok(Math.abs(seat.z) + half <= home.d / 2, home.frontage)
      }
    }
  }
})

test('the parallax study in Blue still sits between the wall and the hanging textile', () => {
  const cottage = crewHomes[1].building
  const bay = openings(cottage, false).find((s) => s.nz < 0 && s.x > 0)
  const point = starterShaderSites.blueCottageWindow
  assert.ok(Math.abs(cottage.x + bay.x - point.x) < 1e-5)
  assert.ok(Math.abs(bay.y - interactiveWorldLook.placementHeight.window) < 1e-5)
  const offset = cottage.z + bay.z - point.z
  assert.ok(sashSection.backing < offset && offset < sashSection.linen)
  assert.ok(sashSection.linen < sashSection.stile - sashSection.depth / 2)
})

test('both oilskin lockers fit outside the stone base and under the sill', () => {
  for (const home of crewHomes) {
    const rear = home.wardrobe.z + starterDecorationOffsets.wardrobeZ - doorstep.locker.clearance
    const front = home.building.z - home.building.d / 2
    assert.ok(rear + wardrobeModel.cornice.size[2] / 2 < front)
    assert.ok(rear + wardrobeModel.body.size[2] / 2 < front - joinery.plinth.proud / 2)
    const sill = home.building.h * windows.heightRatio - windows.frame.size[1] / 2 - sashSection.ledge
    assert.ok(wardrobeModel.cornice.y + wardrobeModel.cornice.size[1] / 2 < sill)
  }
  assert.ok(paintShop.apron.top - paintShop.apron.strip / 2 <= joinery.stair.size[1])
})

test('the parked truck frees a light slot until either seat is taken or the wheels move', () => {
  const passenger = { connected: true, seat: 'passenger' }
  const state = { truck: { speed: 0.001 }, players: [passenger] }
  assert.equal(flatbedRunning(state), true)
  assert.equal(flatbedRunning({ ...state, players: [{ ...passenger, connected: false }] }), false)
  assert.equal(flatbedRunning({ ...state, players: [{ ...passenger, vehicle: 'pickup' }] }), false)
  assert.equal(flatbedRunning({ ...state, players: [], truck: { speed: -1 } }), true)
  assert.equal(flatbedRunning(), false)
})

test('the first walk leaves two sightlines into the loft and eight different lower room views', () => {
  for (const { building } of crewHomes) {
    const seats = openings(building, true)
    const bays = seats.filter((s) => s.nz || s.large)
    assert.equal(new Set(bays.map((s) => s.motif)).size, bays.length)
    const panes = atticWindows(building)
    assert.equal(panes.length, building.frontage === 'blue' ? 2 : 0)
    for (const pane of panes) {
      assert.ok(pane.y - coastalDetails.loft.glazing / 2 > building.h)
      assert.ok(Math.abs(pane.x) + coastalDetails.loft.span / 4 <= building.w / 2)
      assert.ok(!seats.some((s) => s.nz < 0 && s.motif === pane.motif))
    }
  }
})

test('the boots, chests and both arrivals stand on one flush apron and the flower walk stays open', () => {
  const { paving, wear } = cottageWalk
  assert.ok(Math.abs(paving.rows.reduce((a, b) => a + b, 0) + paving.kerb - paving.back) < 1e-6)
  for (const { wardrobe, chest } of crewHomes) {
    for (const point of [chest, { ...wardrobe, z: wardrobe.z - 0.18 }, { x: chest.x, z: -8.86 }]) {
      assert.equal(routeContactHeight(point), paving.height)
      assert.equal(canGrow(point), false)
    }
  }
  for (const [x, z] of wear.points) assert.equal(canGrow({ x, z }), false)
})

test('looking left from the courtyard pulls the lens out of the birch with room to see the player', async () => {
  const { visibleArm } = await import('../src/camera-clearance.ts')
  const pivot = { x: -48.37, y: 2.05, z: 4.04 }
  const lens = { x: -43.14, y: 3.91, z: 2.01 }
  const fraction = visibleArm(pivot, lens)
  assert.ok(fraction > 0.5 && fraction < 0.8, String(fraction))
  assert.equal(visibleArm(pivot, { ...lens, y: 2.1 }), 1)
})

test('jumping beneath the cottage birch leaves the outward view clear and the trunk side protected', async () => {
  const { visibleArm } = await import('../src/camera-clearance.ts')
  for (const y of [2.05, 2.37, 2.47, 2.71, 3.15]) {
    const eye = { x: -43.9, z: 1.5, y }
    assert.equal(visibleArm(eye, { ...eye, x: eye.x - 5, y: y + 1.86 }), 1)
    assert.ok(visibleArm(eye, { ...eye, x: eye.x + 5, y: y + 1.86 }) < 1)
  }
})

test('beams release the light slot separately for the partner still at home', async () => {
  const { localBeam } = await import('../src/local-beam.ts')
  const { flashlightModel } = await import('../src/assets/geometry/rescue-gear.ts')
  const { flatbedLights } = await import('../src/assets/geometry/flatbed.ts')
  for (const { beam } of [flashlightModel, ...Object.values(flatbedLights)]) {
    const hall = { x: 35, z: 19 }
    assert.equal(localBeam(hall, crewHomes[0].chest, beam.range), 0)
    assert.equal(localBeam(hall, { ...hall, z: 16 }, beam.range), 1)
    const dusk = localBeam(hall, { ...hall, x: hall.x - beam.range - 3 }, beam.range)
    assert.ok(dusk > 0 && dusk < 1)
  }
})

test('the chalk flags under both boots stop before the asphalt', () => {
  const b = publicBuildings.find(({ frontage }) => frontage === 'school')
  const { forecourt: deck } = civic.school
  const front = b.z - b.d / 2
  for (const [x, d] of deck.hop) {
    const p = { x: b.x + x, z: front - d }
    assert.ok(schoolPaving(p))
    assert.ok(canOccupyGround(p, 0.4, 0))
    assert.ok(d + deck.size / 2 + deck.lip / 2 < deck.depth)
    assert.equal(routeContactHeight(p), deck.y)
    assert.equal(canGrow(p), false)
    assert.equal(groundSurface(p), 'pavement')
  }
  assert.equal(schoolPaving({ x: b.x, z: 15 }), false)
})

test('absent civic steps leave a dropped whistle on the shore or seabed below zero', () => {
  for (const z of [-35, -40]) {
    const point = { x: 44, z }
    const ground = walkingHeight(point)
    assert.ok(ground < 0)
    assert.equal(routeContactHeight(point), ground)
    assert.equal(restingHeight({ ...point, kind: 'whistle' }), ground + itemGroundClearance)
  }
})

test('the clinic step supports boots and loose equipment, and the school door is level with its flags', () => {
  const { steps } = coastalDetails
  const { stair } = joinery
  const school = publicBuildings.find((b) => b.frontage === 'school')
  const edge = school.z - school.d / 2
  for (let z = edge - civic.school.forecourt.depth + 0.05; z < edge + 1; z += 0.1) {
    assert.equal(routeContactHeight({ x: school.x, z }), civic.school.forecourt.y)
  }
  for (const [frontage, direction] of [['clinic', 1]]) {
    const lot = publicBuildings.find((b) => b.frontage === frontage)
    for (const [reach, top] of [[steps.offset, steps.rise + steps.edge / 2], [0.46, stair.y + stair.size[1] / 2]]) {
      const p = { x: lot.x, z: lot.z + direction * (lot.d / 2 + reach) }
      assert.ok(canOccupyGround(p, 0.4, 0))
      assert.equal(routeContactHeight(p), top)
      assert.ok(restingHeight({ ...p, kind: 'whistle' }) > top)
    }
  }
})

test('the clinic drawing clears the step, plinth and apron and sits below the projecting shelf', () => {
  const { slate: board, apron } = civic.clinic
  const { lip, rack } = civic.school.slate
  assert.ok(board.y - board.height / 2 - lip / 2 > joinery.stair.y + joinery.stair.size[1] / 2)
  assert.ok(board.y + board.height / 2 + lip / 2 < apron.y - apron.edge - apron.edge / 2)
  assert.ok(rack - board.inset > joinery.plinth.cap / 2)
  assert.ok(rack - board.inset > joinery.plinth.proud / 2)
  assert.ok(rack - board.inset < apron.lip)
})

test('the side door meets Sailmakers’ walk between the two side windows', () => {
  const clinic = publicBuildings.find((b) => b.frontage === 'clinic')
  const d = civic.clinic.entrance
  const windows = openings(clinic, false).filter(({ nx }) => nx === 1)
  assert.equal(windows.length, 2)
  for (const window of windows) assert.ok(Math.abs(window.z) - coastalDetails.sideLights.width / 2 > d.path / 2)
  const edge = clinic.x - clinic.w / 2
  for (let i = 0; i <= 20; i++) {
    const run = 0.41 + i * (d.run - 0.42) / 20
    const point = { x: edge - run, z: clinic.z }
    const contact = clinicRamp(point)
    assert.ok(canOccupyGround(point, 0.4, 0))
    assert.ok(Math.abs(contact - (d.top - (d.top - d.foot) * run / d.run)) < 1e-8)
    assert.equal(routeContactHeight(point), contact)
    assert.equal(groundSurface(point), 'pavement')
    assert.equal(canGrow(point), false)
  }
})

test('handles and rolled rims on the clinic counter have space for fingers', () => {
  const { cups, wire, curve, tin, rim, lip } = civic.clinic.crockery
  const clearance = 0.016
  const handle = Math.max(...curve.map(([x]) => x)) + wire
  const radius = (lip + rim) / 2
  const span = cups.map(([x, , sign]) => [x - (sign < 0 ? handle : radius), x + (sign > 0 ? handle : radius)])
  for (const [i, [x, z]] of cups.entries()) {
    assert.ok(span[i][0] > tin[0] + tin[2] / 2 + rim / 2 + clearance)
    for (const [j, [otherX, otherZ]] of cups.entries()) {
      if (j === i) continue
      assert.ok(Math.hypot(x - otherX, z - otherZ) > handle * 2 + clearance)
    }
  }
})
