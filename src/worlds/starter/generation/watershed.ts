import { fillDepressions, type HeightGrid } from './erosion.ts'

// Watersheds on a square-celled height grid: where each cell's rain runs (its D8 flow
// direction), how much ground drains through it (its catchment area), and the stream
// network that forms where enough ground drains to one line. Heights are metres; the grid
// is row-major with `columns` cells per row, like erosion.ts.

const neighbourOffsets = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as const
const diagonal = Math.SQRT2
const noCell = -1

interface Drainage {
  // The cell each cell drains to, or -1 for the sea and the grid's edge.
  down: Int32Array
  // Square metres draining through each cell, its own included.
  areaM2: Float64Array
  // The surface the water runs over: the ground with every closed hollow filled to spill.
  routing: Float32Array
}

// Steepest-descent (D8) direction over a drained surface: each cell drains to the neighbour
// with the greatest fall per metre, so a diagonal step counts its longer run.
function steepestDescent({ columns, rows }: HeightGrid, surface: Float32Array, i: number) {
  const x = i % columns, z = Math.floor(i / columns)
  let lowest = noCell, best = 0
  for (const [dx, dz] of neighbourOffsets) {
    const nx = x + dx, nz = z + dz
    if (nx < 0 || nz < 0 || nx >= columns || nz >= rows) continue
    const j = nz * columns + nx
    const fall = (surface[i] - surface[j]) / (dx && dz ? diagonal : 1)
    if (fall > best) {
      best = fall
      lowest = j
    }
  }
  return lowest
}

// Routes rain over the whole grid. Hollows are filled for routing only (priority flood), so
// every land cell drains to the sea, but the ground the player walks on keeps its shape: a
// pond's water passes through it rather than vanishing. `spill` is the rise per cell the fill
// leaves across flats so they still drain.
export function routeDrainage(grid: HeightGrid, sea: (index: number) => boolean, spill: number): Drainage {
  const routing = fillDepressions(grid, sea, spill)
  const count = routing.length
  const down = new Int32Array(count).fill(noCell)
  for (let i = 0; i < count; i++) if (!sea(i)) down[i] = steepestDescent(grid, routing, i)
  // Highest first, so every cell has gathered its upstream area before it passes it on.
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => routing[b] - routing[a])
  const cellArea = grid.cell * grid.cell
  const areaM2 = new Float64Array(count).fill(cellArea)
  for (const i of order) if (down[i] !== noCell) areaM2[down[i]] += areaM2[i]
  return { down, areaM2, routing }
}

interface Reach {
  // Grid cells along the reach, upstream first.
  cells: number[]
  // The cell it runs into: the first cell of the reach below, the first cell in the sea, or
  // -1 off the grid's edge.
  end: number
  // The reach this one flows into, or -1 where it reaches the sea.
  down: number
}

// The stream network: every cell draining at least `channelAreaM2` carries a channel. A reach
// runs from a channel head or a confluence down to the next confluence or the sea, so the
// network is a tree whose root reaches end at the coast.
export function streamReaches(drainage: Drainage, channelAreaM2: number, sea: (index: number) => boolean): Reach[] {
  const { down, areaM2 } = drainage
  const channel = (i: number) => i !== noCell && !sea(i) && areaM2[i] >= channelAreaM2
  const inflow = new Uint8Array(down.length)
  for (let i = 0; i < down.length; i++) if (channel(i) && channel(down[i])) inflow[down[i]]++
  const starts: number[] = []
  for (let i = 0; i < down.length; i++) if (channel(i) && inflow[i] !== 1) starts.push(i)
  const reachAt = new Map(starts.map((cell, index) => [cell, index]))
  return starts.map((start) => {
    const cells = [start]
    let next = down[start]
    while (channel(next) && inflow[next] === 1) {
      cells.push(next)
      next = down[next]
    }
    return { cells, end: next, down: channel(next) ? reachAt.get(next)! : noCell }
  })
}

// Labels each land cell with the sea cell its water reaches, so cells sharing a label share a
// watershed. Sea cells and cells that drain off the grid get -1.
export function outletOf(drainage: Drainage, sea: (index: number) => boolean) {
  const { down } = drainage
  const outlet = new Int32Array(down.length).fill(noCell)
  const resolved = new Uint8Array(down.length)
  const path: number[] = []
  for (let start = 0; start < down.length; start++) {
    let i = start
    while (i !== noCell && !resolved[i] && !sea(i)) {
      path.push(i)
      i = down[i]
    }
    const end = i === noCell ? noCell : sea(i) ? i : outlet[i]
    for (const cell of path) {
      outlet[cell] = end
      resolved[cell] = 1
    }
    path.length = 0
  }
  return outlet
}
