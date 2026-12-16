import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import { test } from 'node:test'
import { Heightfield, RaycastVehicle, World } from 'cannon-es'
import { currentRoadLayouts, previewRoadLayouts, roadDelta } from '../src/roads.ts'
import { fireWatch } from '../src/fire-watch.ts'
import { fireWatchGeometry } from '../src/assets/geometry/fire-watch.ts'
import { highwoodHeightmap } from '../src/assets/geometry/highwood-heightmap.ts'
import { createCargoPhysics } from '../src/simulation/cargo.ts'
import { authoredGroundHeight, coastBounds, coastRadius, fireWatchBaseHeight, groundHeight, naturalGroundHeight, originalCoastRadius, walkingHeight, waterLevel } from '../src/terrain.ts'
import { authoredShare } from '../src/worlds/starter/generation/protection.ts'
import { highwoodGeneration, highwoodPlaces } from '../src/worlds/starter/layout/island-generation.ts'
import { coastlineDimension, shorelineStatistics, slopeShares } from '../src/worlds/starter/generation/island-metrics.ts'
import { bakedHeight } from '../src/worlds/starter/highwood-terrain.ts'
import { bakeSources } from '../src/worlds/starter/generation/bake-sources.ts'

const eyeHeight = 1.6

// The baked grid, read back through the runtime sampler.
function bakedGrid(step = 2) {
  const metres = (nodes) => (nodes - 1) * highwoodHeightmap.cell
  const columns = Math.floor(metres(highwoodHeightmap.columns) / step), rows = Math.floor(metres(highwoodHeightmap.rows) / step)
  const heights = new Float32Array(columns * rows)
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < columns; x++) {
      heights[z * columns + x] = groundHeight({ x: highwoodHeightmap.west + x * step, z: highwoodHeightmap.south + z * step })
    }
  }
  return { columns, rows, cell: step, heights }
}

test('the settled south keeps its authored ground exactly', () => {
  for (const point of [{ x: -40, z: -15 }, { x: 21, z: 36 }, { x: 39, z: 128 }, { x: 61, z: 102 }, { x: -50, z: 72 }, { x: 11, z: 86 }, { x: 31.5, z: -35.6 }]) {
    assert.equal(authoredShare(point, originalCoastRadius(point)), 1, JSON.stringify(point))
    assert.equal(groundHeight(point), authoredGroundHeight(point), JSON.stringify(point))
  }
})

test('the generated island reads like a real coast', () => {
  const grid = bakedGrid()
  const land = (i) => grid.heights[i] >= highwoodGeneration.seaLevel
  const { area, development } = shorelineStatistics(grid, land)
  // Highwood grew west and north (Westfell, Birch Flats and the northern block) so Alder Creek
  // could gather a basin of 10 to 20 ha.
  assert.ok(area > 0.45e6 && area < 0.65e6, `land ${area} m²`)
  assert.ok(development > 1.8, `shoreline development ${development}`)
  assert.ok(coastlineDimension(grid, land) > 1.03, 'a coast rougher than a smooth curve')
  const { steep } = slopeShares(grid, land)
  // Cairn is a mountain massif: an 80 m crag on a ridge with steep flanks adds steep ground (rising
  // more than 0.6 per metre) to the island's 28 %. About two-thirds of the land stays walkable.
  assert.ok(steep < 0.37, `most land is walkable, steep share ${steep}`)
  const bounds = coastBounds()
  assert.ok(bounds.east - bounds.west > 500 && bounds.north - bounds.south > 600, JSON.stringify(bounds))
})

test('low shoulders and an eastern saddle read from the bell at Ferry Green', () => {
  const green = { x: 48.5, z: 42 }
  const eye = groundHeight(green) + eyeHeight
  const degrees = 180 / Math.PI
  // Use the nearest visible skyline, including nearer ground that might
  // hide a cut. A summit-only height check missed the old conical profile.
  const skyline = (bearing) => {
    const theta = bearing / degrees
    let rise = 0
    for (let r = 5; r <= 460; r++) {
      const y = groundHeight({ x: green.x + r * Math.sin(theta), z: green.z + r * Math.cos(theta) })
      rise = Math.max(rise, (y - eye) / r)
    }
    return Math.atan(rise) * degrees
  }
  // A crest may move a degree during erosion. Find the high point and
  // low point in each small angular sector instead of sampling a pixel.
  const sector = (bearing) => [-1, 0, 1].map((step) => skyline(bearing + step))
  const crown = Math.max(...sector(-39))
  for (const rib of [-52, -28]) {
    const height = Math.max(...sector(rib))
    assert.ok(crown > height && crown - height < 2, `Cairn should rise above the shoulder at ${rib}°`)
  }
  assert.ok(crown < 11 && crown - Math.min(...sector(-31)) > 1)
})

test('footing follows both visible triangles across the upper east flank', () => {
  for (let x = -88; x < -73; x++) for (let z = 215; z < 230; z++) {
    for (const [u, v] of [[0.72, 0.31], [0.31, 0.72]]) {
      const p = { x: x + u, z: z + v }
      const corner = groundHeight({ x: x + Number(u > v), z: z + Number(v > u) })
      const surface = groundHeight({ x, z }) * 0.28 + corner * 0.41 + groundHeight({ x: x + 1, z: z + 1 }) * 0.31
      assert.ok(Math.abs(walkingHeight(p) - surface) < 1e-6, JSON.stringify(p))
    }
  }
})

test('Cairn Summit tops Highwood and Fallow Ridge hides Pine Draw from the tower deck', () => {
  const summit = highwoodPlaces.cairnCrown
  const top = groundHeight(summit)
  assert.ok(top > 34 && top < 40, `summit ${top}`)
  // Changing the peak by a metre changes the packing of the whole
  // height field. Only a deliberate change to its range should do so.
  const ceiling = highwoodHeightmap.heightMin + highwoodHeightmap.heightStep * 65535
  assert.ok(Math.abs(ceiling - 79.889885) < 0.00001, `height scale drifted to ${ceiling}`)
  const eye = { ...fireWatch, y: fireWatchBaseHeight(fireWatch) + fireWatchGeometry.deck.top + eyeHeight }
  const draw = highwoodPlaces.pineDraw
  const floor = groundHeight(draw)
  const blocked = (targetY) => {
    for (let t = 0.05; t < 0.97; t += 0.005) {
      const point = { x: eye.x + (draw.x - eye.x) * t, z: eye.z + (draw.z - eye.z) * t }
      if (groundHeight(point) > eye.y + (targetY - eye.y) * t) return true
    }
    return false
  }
  assert.ok(floor > waterLevel, 'Pine Draw is dry ground')
  assert.equal(blocked(floor + 1), true, 'a ground fire in Pine Draw is out of sight')
  assert.equal(blocked(floor + 32), false, 'its smoke column shows above the ridge')
})

test('generated land meets the old shore without a step', () => {
  // Walk from Juniper Hollow out across the old north-west shore into Highwood.
  let previous = groundHeight({ x: -50, z: 72 })
  for (let t = 0; t <= 1; t += 0.01) {
    const point = { x: -50 - 120 * t, z: 72 + 60 * t }
    const height = groundHeight(point)
    assert.ok(Math.abs(height - previous) < 1.2, `step of ${(height - previous).toFixed(2)} m at ${JSON.stringify(point)}`)
    previous = height
  }
  assert.ok(coastRadius({ x: -170, z: 132 }) < 1, 'the old shore is now inland')
  assert.equal(bakedHeight({ x: 5000, z: 5000 }), highwoodGeneration.seabed)
})

test('cargo worlds share fixed heights, keep their own shapes and follow road previews', (t) => {
  const bodies = t.mock.method(World.prototype, 'addBody').mock
  const road = currentRoadLayouts()
  const at = road.flatMap((r) => r.points)
    .map(({ x, z }) => ({ x: Math.round(x), z: Math.round(z) }))
    .find((point) => Math.abs(roadDelta(point)) > 0.15)
  assert.ok(at, 'a one-metre grid point where the road changes the ground')

  function field() {
    bodies.resetCalls()
    createCargoPhysics()
    const ground = bodies.calls.map(({ arguments: [body] }) => body).find((body) => body.shapes[0] instanceof Heightfield)
    assert.ok(ground)
    const shape = ground.shapes[0]
    const height = () => shape.data[at.x - ground.position.x][ground.position.z - at.z]
    assert.equal(height(), groundHeight(at))
    return { shape, height }
  }

  const first = field(), next = field()
  assert.ok(first.shape !== next.shape, 'each world owns its shape and triangle cache')
  assert.ok(first.shape.data === next.shape.data, 'an unchanged island reuses the samples')
  const original = first.height()
  try {
    previewRoadLayouts([])
    const draft = field()
    assert.notEqual(draft.height(), original)
    assert.equal(first.height(), original, 'a new layout leaves previous worlds alone')
  }
  finally {
    previewRoadLayouts(road)
  }
  assert.equal(field().height(), original)
})

test('wheel raycasts reach the far north of the physics heightfield', () => {
  // Record each vehicle's wheel contact by where its chassis stands.
  const contact = new Map()
  const update = RaycastVehicle.prototype.updateVehicle
  RaycastVehicle.prototype.updateVehicle = function (...args) {
    const result = update.apply(this, args)
    contact.set(this.chassisBody.id, { wheels: this.numWheelsOnGround, at: { x: this.chassisBody.position.x, z: this.chassisBody.position.z } })
    return result
  }
  try {
    const physics = createCargoPhysics()
    const at = highwoodPlaces.pineDraw
    let truck = physics.parkTruck({ ...at, heading: 0 })
    for (let i = 0; i < 30; i++) truck = physics.step([], truck, { x: 0, z: 0 }, 1 / 30)
    // Only the truck parked at Pine Draw counts: the learner vehicles stand far to the south.
    const truckWheels = [...contact.values()].find(({ at: point }) => Math.hypot(point.x - at.x, point.z - at.z) < 5)
    // With the clamp bug no wheel touches; on Pine Draw's eroded floor one may hang over a gully.
    assert.ok(truckWheels && truckWheels.wheels >= 3, `wheels down: ${truckWheels?.wheels}`)
  }
  finally {
    RaycastVehicle.prototype.updateVehicle = update
  }
})

test('the baked terrain is up to date with its generator and the authored island', () => {
  const hash = createHash('sha256')
  for (const path of bakeSources) hash.update(path).update(readFileSync(new URL(`../${path}`, import.meta.url)))
  assert.equal(highwoodHeightmap.sourceHash, hash.digest('hex'), 'run npm run island:generate and commit the new bake')
})

test('beyond the seam, the ground is the baked terrain', () => {
  const { west, south, cell, columns, rows } = highwoodHeightmap
  let checked = 0
  for (let z = 0; z < rows; z += 7) {
    for (let x = 0; x < columns; x += 7) {
      const point = { x: west + x * cell, z: south + z * cell }
      const keep = authoredShare(point, originalCoastRadius(point))
      if (keep <= 0 || keep >= 0.9) continue
      checked++
      assert.ok(Math.abs(naturalGroundHeight(point) - Math.max(bakedHeight(point), highwoodGeneration.seabed)) < 0.01, JSON.stringify(point))
    }
  }
  assert.ok(checked > 20, `checked ${checked} join-band nodes`)
})

test('the shipped terrain drains: no closed hollow holds water inland', () => {
  // Steepest descent from a grid of Highwood land points must reach the sea or a flat spill.
  // Each step goes to a stored node, whose edges are the ground's own folds, so it never stops
  // short in a crease. This checks the baked land; graded roads have sags that real roads drain with culverts.
  const { west, south, cell, columns, rows } = highwoodHeightmap
  let stuck = 0, traced = 0
  for (let z = 4; z < rows - 4; z += 9) {
    for (let x = 4; x < columns - 4; x += 9) {
      let point = { x: west + x * cell, z: south + z * cell }
      if (naturalGroundHeight(point) < waterLevel + 0.5 || authoredShare(point, originalCoastRadius(point)) > 0) continue
      traced++
      for (let step = 0; step < 600; step++) {
        const here = naturalGroundHeight(point)
        let best = point, lowest = here
        for (let a = 0; a < 8; a++) {
          const next = { x: point.x + Math.round(Math.cos(a * Math.PI / 4)) * cell, z: point.z + Math.round(Math.sin(a * Math.PI / 4)) * cell }
          const h = naturalGroundHeight(next)
          if (h < lowest) [best, lowest] = [next, h]
        }
        if (lowest < waterLevel) break
        // A pit deeper than a few centimetres would hold a pond the ocean plane can't fill.
        if (best === point) {
          if (here - waterLevel > 0.3) stuck++
          break
        }
        point = best
      }
    }
  }
  assert.ok(traced > 100, `traced ${traced}`)
  assert.equal(stuck, 0, `${stuck} of ${traced} traces stopped in a hollow`)
})

test('Highwood\'s drawn ground follows the ground players stand on, so feet never sink into it', async () => {
  const { walkingHeight } = await import('../src/terrain.ts')
  const { underGradedRoad, roadEarthworks } = await import('../src/roads.ts')
  const { terrainTile } = await import('../src/assets/geometry/starter-landscape.ts')
  // The terrain mesh's grid starts at the bake's origin and splits each cell along the diagonal
  // from its lower corner to its upper one, as `tileMesh` does.
  const { cellM } = terrainTile, stepM = 3.7, aboveFeetM = 0.2, bankAboveFeetM = 0.35
  const { west, south, cell, columns, rows } = highwoodHeightmap
  const east = west + (columns - 1) * cell, north = south + (rows - 1) * cell
  const found = []
  for (let z = south + 1.3; z < north - 1; z += stepM) {
    for (let x = west + 0.6; x < east - 1; x += stepM) {
      const point = { x, z }
      if (groundHeight(point) < waterLevel || underGradedRoad(point)) continue
      // A road's cut and fill banks bend sharply where they meet the hillside, and a bend that
      // falls between the mesh's 1 m vertices can't be drawn exactly, so a bank may stand prouder.
      const limitM = roadEarthworks(point) > 0 ? bankAboveFeetM : aboveFeetM
      const x0 = west + Math.floor((x - west) / cellM) * cellM, z0 = south + Math.floor((z - south) / cellM) * cellM
      const fx = x - x0, fz = z - z0
      const a = groundHeight({ x: x0, z: z0 }), b = groundHeight({ x: x0 + cellM, z: z0 })
      const c = groundHeight({ x: x0, z: z0 + cellM }), d = groundHeight({ x: x0 + cellM, z: z0 + cellM })
      const drawn = fx >= fz ? a + (b - a) * fx + (d - b) * fz : a + (d - c) * fx + (c - a) * fz
      if (drawn - walkingHeight(point) > limitM) found.push(`${(drawn - walkingHeight(point)).toFixed(2)} m at (${x.toFixed(1)}, ${z.toFixed(1)})`)
    }
  }
  assert.deepEqual(found.slice(0, 5), [])
})
