import { seededRandom } from '../../../seeded-random.ts'
import { MinHeap, type HeightGrid } from './erosion.ts'

// Rivers carving the land: the stream-power law, E = K A^m S, solved implicitly in one pass
// down the drainage (after Braun and Willett 2013), with soil creep as linear diffusion. A
// channel cuts faster the more ground drains to it, so the drainage organises itself into a
// branching network whose divides settle where uplift and erosion balance. Heights are metres;
// the grid is row-major with `columns` cells per row.

const neighbourOffsets = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const
const diagonal = Math.SQRT2
const noCell = -1
const fourNeighbours = 4
// Explicit diffusion over four neighbours is stable while each pass moves at most a quarter of
// the difference; a stronger creep is split into passes this size.
const stableCreep = 0.2

interface FluvialSettings {
  // Time steps, and the length of each, in the solver's own units (uplift and K are per step).
  steps: number
  dt: number
  // The area exponent of the stream-power law; the slope exponent is 1.
  areaExponent: number
  // Soil creep: the hillslope diffusivity, in square metres per unit time.
  diffusion: number
  // A closed hollow fills with sediment to its spill, rising this many metres per cell toward
  // it, so the river grades across it instead of ending in it.
  lakeSpill: number
  // Seeds the random share of each step's routing.
  routingSeed: number
}

interface Drainage {
  receiver: Int32Array
  // The water level each cell drains at: its own height, or a filled hollow's spill.
  level: Float32Array
  // Cells ordered from the outlets upstream, so each comes after the cell it drains to.
  order: Int32Array
}

// Priority-flood routing (after Barnes, Lehman and Mulla): flood inward from the outlets, lowest
// first, so water crosses a closed hollow by its lowest spill instead of stopping in it. A cell
// drains to its steepest neighbour among those flooded before it. Eight directions alone draw
// valleys along the grid, so diagonals weigh a random share of their length, new each step (Rho8,
// Fairfield and Leymarie 1991), and over many steps the valleys follow the land instead.
function route({ columns, rows, heights }: HeightGrid, outlet: Uint8Array, spill: number, random: () => number): Drainage {
  const count = columns * rows
  const receiver = new Int32Array(count).fill(noCell)
  const order = new Int32Array(count)
  const level = Float32Array.from(heights)
  const queued = new Uint8Array(count), done = new Uint8Array(count)
  const queue = new MinHeap(level)
  for (let i = 0; i < count; i++) {
    if (outlet[i]) {
      queued[i] = 1
      queue.push(i)
    }
  }
  let placed = 0
  while (queue.size) {
    const i = queue.pop()
    order[placed++] = i
    done[i] = 1
    const x = i % columns, z = Math.floor(i / columns)
    let steepest = -Infinity
    for (const [dx, dz] of neighbourOffsets) {
      const nx = x + dx, nz = z + dz
      if (nx < 0 || nz < 0 || nx >= columns || nz >= rows) continue
      const j = nz * columns + nx
      if (done[j]) {
        if (outlet[i]) continue
        const fall = (level[i] - level[j]) / (dx && dz ? 1 + random() : 1)
        if (fall > steepest) {
          steepest = fall
          receiver[i] = j
        }
      }
      else if (!queued[j]) {
        queued[j] = 1
        level[j] = Math.max(level[j], level[i] + spill)
        queue.push(j)
      }
    }
  }
  return { receiver, level, order: order.subarray(0, placed) }
}

// One step of incision: each cell, from the outlets upstream, falls toward its receiver's new
// height by the implicit stream-power update, which stays stable however large the step.
function incise(grid: HeightGrid, { receiver, order }: Drainage, erodibility: Float32Array, settings: FluvialSettings) {
  const { columns, cell, heights } = grid
  const area = new Float64Array(heights.length).fill(cell * cell)
  for (let k = order.length - 1; k >= 0; k--) {
    const i = order[k], r = receiver[i]
    if (r !== noCell) area[r] += area[i]
  }
  for (const i of order) {
    const r = receiver[i]
    if (r === noCell || heights[i] <= heights[r]) continue
    const run = (i % columns !== r % columns && Math.floor(i / columns) !== Math.floor(r / columns) ? diagonal : 1) * cell
    const f = erodibility[i] * settings.dt * area[i] ** settings.areaExponent / run
    heights[i] = (heights[i] + f * heights[r]) / (1 + f)
  }
}

// Soil creep: explicit linear diffusion over the four neighbours, in as many passes as stability
// needs. Outlets keep their height; `strength` scales the creep at each cell.
function creep({ columns, rows, cell, heights }: HeightGrid, outlet: Uint8Array, strength: Float32Array, settings: FluvialSettings) {
  const whole = settings.diffusion * settings.dt / (cell * cell)
  const passes = Math.ceil(whole / stableCreep)
  const rate = whole / passes
  const before = new Float32Array(heights.length)
  for (let pass = 0; pass < passes; pass++) {
    before.set(heights)
    for (let z = 1; z < rows - 1; z++) {
      for (let x = 1; x < columns - 1; x++) {
        const i = z * columns + x
        if (outlet[i] || !strength[i]) continue
        const laplacian = before[i - 1] + before[i + 1] + before[i - columns] + before[i + columns] - fourNeighbours * before[i]
        heights[i] += rate * strength[i] * laplacian
      }
    }
  }
}

// Runs the stream-power law and soil creep for `settings.steps` steps. `uplift` is metres per
// step at each cell, `erodibility` the law's K (0 where the land must not change), `creepShare`
// how much soil creep reaches each cell (0 to 1), and `outlet` marks the sea and other fixed base
// levels, which never move. A river cannot cut below what it runs into, so the solver sees each
// outlet at its `baseLevel` at least, and hands it back unchanged.
export function erodeByRivers(grid: HeightGrid, settings: FluvialSettings, uplift: Float32Array, erodibility: Float32Array, creepShare: Float32Array, outlet: Uint8Array, baseLevel: Float32Array) {
  const { heights } = grid
  const held = Float32Array.from(heights)
  for (let i = 0; i < heights.length; i++) if (outlet[i]) heights[i] = Math.max(heights[i], baseLevel[i])
  const random = seededRandom(settings.routingSeed)
  for (let step = 0; step < settings.steps; step++) {
    for (let i = 0; i < heights.length; i++) if (!outlet[i]) heights[i] += uplift[i] * settings.dt
    const drainage = route(grid, outlet, settings.lakeSpill, random)
    // Hollows fill with sediment where the land may change.
    for (let i = 0; i < heights.length; i++) if (erodibility[i] > 0) heights[i] = drainage.level[i]
    incise(grid, drainage, erodibility, settings)
    creep(grid, outlet, creepShare, settings)
  }
  for (let i = 0; i < heights.length; i++) if (outlet[i]) heights[i] = held[i]
}
