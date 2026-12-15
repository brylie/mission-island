import type { Corner } from './assets/stone-facets.ts'
import { exposedBanks } from './assets/mill-ledges.ts'
import { millWorks } from './assets/geometry/lantern-water.ts'
import { lanternWater as pond } from './assets/geometry/lantern-site.ts'
import { onRoadsChange } from './roads.ts'
import { groundHeight } from './terrain.ts'
import type { Point } from './world.ts'

const { wall } = millWorks.ledges
const bin = (x: number) => Math.floor(x / wall.tile)
const key = (i: number, j: number) => i * wall.key + j

// The cut is steep enough to walk down onto a ledge from the hill.
// Test exactly the two triangles emitted by facetBatch per face.
function surface([x, y, z]: Corner, [bx, by, bz]: Corner, [cx, cy, cz]: Corner) {
  const u = bx - x, v = bz - z, s = cx - x, t = cz - z
  const area = u * t - s * v
  if (area <= Number.EPSILON) return
  const rise = by - y, climb = cy - y
  return (p: Point) => {
    const a = ((p.x - x) * t - s * (p.z - z)) / area
    const b = (u * (p.z - z) - (p.x - x) * v) / area
    return a < 0 || b < 0 || a + b > 1 ? -Infinity : y + a * rise + b * climb
  }
}

function ledgeCells() {
  const cells = new Map<number, ((p: Point) => number)[]>()
  function add(a: Corner, b: Corner, c: Corner) {
    const read = surface(a, b, c)
    if (!read) return
    const [ax,, az] = a, [bx,, bz] = b, [cx,, cz] = c
    for (let i = bin(Math.min(ax, bx, cx)); i <= bin(Math.max(ax, bx, cx)); i++) {
      for (let j = bin(Math.min(az, bz, cz)); j <= bin(Math.max(az, bz, cz)); j++) {
        const bucket = cells.get(key(i, j))
        if (bucket) bucket.push(read)
        else cells.set(key(i, j), [read])
      }
    }
  }
  for (const { sections } of exposedBanks()) {
    for (let i = 1; i < sections.length; ++i) {
      const first = sections[i - 1], next = sections[i]
      for (let k = 0; k + 1 < next.length; ++k) {
        add(first[k], first[k + 1], next[k + 1])
        add(first[k], next[k + 1], next[k])
      }
    }
  }
  return cells
}

let cells: ReturnType<typeof ledgeCells> | undefined
onRoadsChange(() => {
  cells = undefined
})

export function ledgeTop(p: Point) {
  const side = Math.abs(p.x - pond.x)
  if (side > wall.east || side < wall.west || Math.abs(p.z - pond.z) > wall.run) return -Infinity
  cells ??= ledgeCells()
  const faces = cells.get(key(bin(p.x), bin(p.z)))
  let top = -Infinity
  if (faces) for (const h of faces) top = Math.max(top, h(p))
  return top > -Infinity && top > groundHeight(p) ? top : -Infinity
}
