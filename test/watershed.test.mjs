import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { URL } from 'node:url'
import { highwoodStreams } from '../src/assets/geometry/highwood-streams.ts'
import { streamSources } from '../src/worlds/starter/generation/bake-sources.ts'
import { outletOf, routeDrainage, streamReaches } from '../src/worlds/starter/generation/watershed.ts'
import { streamReaches as bakedReaches, watershedAt, watersheds } from '../src/worlds/starter/highwood-streams.ts'
import { highwoodHeightGrid } from '../src/worlds/starter/highwood-terrain.ts'
import { highwoodGeneration } from '../src/worlds/starter/layout/island-generation.ts'
import { highwoodWatershed } from '../src/worlds/starter/layout/watershed.ts'

const spill = highwoodGeneration.drainage.spill

// A 2 m grid: two slopes falling into a valley that runs south to the sea along row 0, with a
// closed hollow in the valley floor that would trap water without the routing fill.
function valley(columns = 21, rows = 30, cell = 2) {
  const heights = new Float32Array(columns * rows)
  const centre = (columns - 1) / 2
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < columns; x++) heights[z * columns + x] = z === 0 ? -1 : z * 0.5 + Math.abs(x - centre) * 0.8 + Math.sin(x * 1.7 + z) * 0.05
  }
  heights[15 * columns + centre] -= 3
  return { columns, rows, cell, heights }
}

function inflowSums(grid, drainage) {
  const sums = new Float64Array(drainage.down.length).fill(grid.cell * grid.cell)
  drainage.down.forEach((to, from) => {
    if (to >= 0) sums[to] += drainage.areaM2[from]
  })
  return sums
}

test('every land cell drains to the sea, even from a closed hollow', () => {
  const grid = valley()
  const sea = (i) => grid.heights[i] < 0
  const { down } = routeDrainage(grid, sea, spill)
  const outlet = outletOf({ down }, sea)
  for (let i = 0; i < down.length; i++) if (!sea(i)) assert.ok(outlet[i] >= 0 && sea(outlet[i]), `cell ${i} drains to the sea`)
})

test('a cell gathers its own ground plus everything draining into it', () => {
  const grid = valley()
  const sea = (i) => grid.heights[i] < 0
  const drainage = routeDrainage(grid, sea, spill)
  const sums = inflowSums(grid, drainage)
  drainage.areaM2.forEach((area, i) => {
    assert.ok(Math.abs(area - sums[i]) < 1e-6, `cell ${i}: ${area} m² against ${sums[i]} m² in`)
  })
})

test('catchment never shrinks downstream, and the land all reaches the coast', () => {
  const grid = valley()
  const sea = (i) => grid.heights[i] < 0
  const drainage = routeDrainage(grid, sea, spill)
  let land = 0, atSea = 0
  drainage.down.forEach((to, from) => {
    if (sea(from)) return
    land += grid.cell * grid.cell
    assert.ok(drainage.areaM2[to] > drainage.areaM2[from], 'area grows downstream')
    if (sea(to)) atSea += drainage.areaM2[from]
  })
  assert.equal(atSea, land)
})

test('a reach below a confluence drains exactly its tributaries plus the ground between', () => {
  const grid = valley()
  const sea = (i) => grid.heights[i] < 0
  const drainage = routeDrainage(grid, sea, spill)
  const reaches = streamReaches(drainage, 40, sea)
  assert.ok(reaches.some((_, index) => reaches.filter((other) => other.down === index).length >= 2), 'the valley has a confluence')
  const sums = inflowSums(grid, drainage)
  reaches.forEach((reach, index) => {
    const tributaries = reaches.filter((other) => other.down === index)
    const head = reach.cells[0]
    const fromTributaries = tributaries.reduce((sum, other) => sum + drainage.areaM2[other.cells.at(-1)], 0)
    assert.ok(Math.abs(drainage.areaM2[head] - sums[head]) < 1e-6)
    assert.ok(drainage.areaM2[head] >= fromTributaries + grid.cell * grid.cell, `reach ${index} holds its tributaries`)
    for (const other of tributaries) assert.equal(other.end, head, 'a tributary ends where the reach below begins')
  })
})

test('the baked streams are up to date', () => {
  const hash = createHash('sha256')
  for (const path of streamSources) hash.update(path).update(readFileSync(new URL(`../${path}`, import.meta.url)))
  assert.equal(highwoodStreams.sourceHash, hash.digest('hex'), 'run npm run island:streams and commit the new bake')
})

// The grid's southern edge meets the authored island, so water there runs on off the grid.
test('Highwood drains to the sea or off the grid, with no land sinks', () => {
  const { heights, columns, rows } = highwoodHeightGrid
  const sea = (i) => heights[i] < highwoodGeneration.seaLevel
  const edge = (i) => i % columns === 0 || i % columns === columns - 1 || i < columns || i >= (rows - 1) * columns
  const drainage = routeDrainage(highwoodHeightGrid, sea, spill)
  let sinks = 0
  drainage.down.forEach((to, from) => {
    if (!sea(from) && !edge(from) && to < 0) sinks++
  })
  assert.equal(sinks, 0)
})

test('the baked network grows downstream and ends at the sea', () => {
  for (const reach of bakedReaches) {
    assert.ok(reach.outletAreaM2 >= reach.headAreaM2, `reach ${reach.index} grows along its course`)
    assert.ok(reach.headAreaM2 >= highwoodWatershed.channelAreaM2)
    if (reach.down < 0) continue
    const below = bakedReaches[reach.down]
    const tributaries = bakedReaches.filter((other) => other.down === reach.down)
    assert.ok(tributaries.length >= 2, `reach ${reach.down} starts at a confluence`)
    assert.ok(below.headAreaM2 > tributaries.reduce((sum, other) => sum + other.outletAreaM2, 0), `reach ${reach.down} holds all its tributaries`)
  }
  assert.ok(bakedReaches.some((reach) => reach.down < 0))
})

test('each watershed is labelled at its own stream mouth', () => {
  watersheds.forEach((basin, k) => {
    assert.ok(basin.areaM2 >= highwoodWatershed.basinMinAreaM2, `basin ${k + 1} is large enough to name`)
  })
  assert.equal(watershedAt({ x: -10000, z: 0 }), undefined)
  // Every land cell the baked raster samples is labelled with the watershed its water leaves by, or 0 on a coastal slope.
  const { columns, rows, cell, west, south, heights } = highwoodHeightGrid
  const sea = (i) => heights[i] < highwoodGeneration.seaLevel
  const outlet = outletOf(routeDrainage(highwoodHeightGrid, sea, spill), sea)
  const step = highwoodWatershed.basinCellM / cell
  const counts = new Array(watersheds.length + 1).fill(0)
  for (let row = 0; row < rows; row += step) {
    for (let column = 0; column < columns; column += step) {
      const i = row * columns + column
      if (sea(i)) continue
      const label = watershedAt({ x: west + column * cell, z: south + row * cell })
      const mouth = { x: west + (outlet[i] % columns) * cell, z: south + Math.floor(outlet[i] / columns) * cell }
      const expected = outlet[i] < 0 ? 0 : watersheds.findIndex(({ outlet: at }) => at.x === mouth.x && at.z === mouth.z) + 1
      assert.equal(label, expected, `cell ${column}, ${row}`)
      counts[label]++
    }
  }
  assert.ok(counts.every((count) => count > 0), 'every watershed and the coastal slopes hold some land')
})
