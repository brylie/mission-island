import { fringe } from './assets/geometry/old-fields.ts'
import { clamp, valueNoise } from './math/noise.ts'
import { islandRocks, islandTrees } from './scenery.ts'
import { onRoadsChange } from './roads.ts'
import { highwoodGroundCover } from './worlds/starter/highwood-planting.ts'
import type { Point } from './world.ts'

const { grid, soil, reach } = fringe
const cell = (x: number) => Math.floor(x / grid.span)
interface Root extends Point { span: number, stone: boolean }
let roots: Map<number, Root[]> | undefined
function shadeGrid() {
  const tiles = new Map<number, Root[]>()
  function register({ x, z }: Point, span: number, stone: boolean) {
    const p = { x, z, span, stone }
    for (let i = cell(x - span); i <= cell(x + span); i++) {
      for (let j = cell(z - span); j <= cell(z + span); j++) {
        const key = i * grid.stride + j
        const local = tiles.get(key)
        if (local) local.push(p)
        else tiles.set(key, [p])
      }
    }
  }
  for (const tree of islandTrees()) register(tree, Math.min(grid.radius, tree.height * soil.shade), false)
  for (const rock of islandRocks()) register(rock, soil.rise + rock.size, true)
  return tiles
}

onRoadsChange(() => {
  roots = undefined
})

function orchardEdge(p: Point) {
  return clamp(Math.min(p.x - reach.west, reach.east - p.x, p.z - reach.south, reach.north - p.z) / reach.feather)
}

export function vergeCover(point: Point) {
  const { x, z } = point
  const base = highwoodGroundCover(point)
  const edge = orchardEdge(point)
  if (!edge) return { ...base, field: 0, under: 0 }
  roots ??= shadeGrid()
  const local = roots.get(cell(x) * grid.stride + cell(z))
  let crown = 0, stone = 0
  for (const root of local ?? []) {
    const a = (x - root.x) / root.span, b = (z - root.z) / root.span
    const cover = Math.max(0, 1 - a * a - b * b)
    if (root.stone) stone = Math.max(stone, cover)
    else crown = Math.max(crown, cover)
  }
  const broad = valueNoise(x / soil.warmth, z / soil.warmth, 1, soil.seed, 1, false)
  const patch = valueNoise(x / soil.gap, z / soil.gap, 1, soil.seed + 1, 1, false)
  const seed = broad * (1 - soil.back) + patch * soil.back
  const under = edge * Math.max(crown, stone)
  const field = edge * clamp((seed - soil.soft) * soil.rise + soil.soft + under * soil.shift)
  return {
    field,
    under,
    litter: Math.max(base.litter, crown * edge * (soil.shade + patch * soil.fleck)),
    moss: Math.max(base.moss, under * soil.litter, field * clamp((soil.fleck - patch) * soil.rise)),
    heath: Math.max(base.heath, field * clamp((broad - soil.field) * soil.rise)),
    bracken: Math.max(base.bracken, under * seed * soil.back, field * clamp((patch - soil.clear) * soil.cover)),
  }
}

// The distant meadow shader takes its pigment from the coarse mip and
// vertex colours. Carry the broad shade of the same roots into that tier.
export function meadowWash(p: Point, colors: number[], layers: number[], red: number, green: number, blue: number) {
  const { field, under, litter, heath, moss, bracken } = vergeCover(p)
  layers.push(litter, heath, moss, 1 - bracken)
  const { wash } = fringe
  const shade = 1 - under * wash.root
  const warm = (bracken - moss) * field
  const cool = field * field
  colors.push(red * shade * (1 - cool * wash.moss + wash.straw * warm), green * shade * (1 - heath * wash.edge * field + wash.needle * field * moss), blue * shade * (1 - wash.straw * warm + wash.blue * cool), 1)
}
