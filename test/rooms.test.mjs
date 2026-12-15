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
