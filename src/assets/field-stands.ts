import type { blades } from './understory.ts'
import { blendColor } from './trees/tree-kit.ts'
import type { Vec3, Rgb } from './trees/tree-mesh.ts'
import { canGrow } from './floor-community.ts'
import { pastureCell } from '../simulation/turf.ts'
import { waterAt } from '../lantern-water.ts'
import { seededRandom } from '../seeded-random.ts'
import { coastalSurface, groundHeight } from '../terrain.ts'
import { vergeCover } from '../verge-cover.ts'
import { fringe } from './geometry/old-fields.ts'
import { overlapsLocalProp } from '../scenery.ts'
import { onRoadsChange } from '../roads.ts'
import type { Planting } from '../worlds/starter/highwood-planting.ts'
import { starterFireSites } from '../worlds/starter/layout/fire-sites.ts'
import { distance, type Point } from '../world.ts'

const tau = Math.PI + Math.PI
const { rooted: r, reach } = fringe
const sides = [-1, 1]

function keep(p: Point, margin: number) {
  for (const sign of sides) {
    if (!canGrow({ x: p.x + sign * margin, z: p.z }) || !canGrow({ x: p.x, z: p.z + sign * margin })) return false
  }
  return !overlapsLocalProp(p, margin)
}

function crop(p: Point, die: number, close: boolean) {
  if (pastureCell(p) >= 0 || !canGrow(p) || starterFireSites.some((site) => distance(p, site) < r.site)) return
  const y = groundHeight(p)
  if (y - waterAt(p) < r.bare) return
  const { sand, rock } = coastalSurface(p, y)
  if (sand > r.coast || rock > r.coast) return
  const { field, under, litter, moss } = vergeCover(p)
  if (field + under * r.companion < r.threshold + (close ? 0 : die * r.chance)) return
  const taller = die < (close ? r.grass : r.companion)
  if (!keep(p, taller ? r.clear : r.path)) return
  if (taller) return litter > moss || (die < r.pine && field > r.coast) ? 'pine-sapling' : 'birch-sapling'
  if (under > r.bare) return die < r.chance ? 'bilberry' : 'bracken'
  return die < r.companion ? 'heather' : 'juniper'
}

// Flexible young shoots and understory only. Real trunks still use the
// standing-tree record shared with walking, cargo and the landing model.
function fieldMargins() {
  const anchors: Planting[] = []
  const out: Planting[] = []
  const roll = seededRandom(r.seed)
  for (let i = 0; i < r.survey && anchors.length < r.clusters; i++) {
    const p = { x: reach.west + roll() * (reach.east - reach.west), z: reach.south + roll() * (reach.north - reach.south) }
    const die = roll()
    const first = crop(p, die, false)
    if (!first || anchors.some((a) => distance(p, a) < r.clear + r.reach)) continue
    const next = seededRandom(r.seed + i)
    for (let j = 0; j < r.surround; j++) {
      const turn = next() * tau
      const d = j ? r.path + r.reach * next() : 0
      const at = { x: p.x + Math.cos(turn) * d, z: p.z + Math.sin(turn) * d }
      const species = j ? crop(at, next(), true) : first
      if (!species || out.some((a) => distance(at, a) < r.path)) continue
      const scale = r.low + (r.high - r.low) * next()
      const crown = !j || (species.endsWith('-sapling') && next() < r.old)
      const plant: Planting = {
        ...at,
        species,
        variant: 0,
        exposure: 'sheltered',
        age: crown ? 'mature' : 'young',
        layer: crown ? 'canopy' : 'understory',
        heading: turn,
        scale,
      }
      if (!j) anchors.push(plant)
      out.push(plant)
    }
  }
  return out
}

let stands: Planting[] | undefined
onRoadsChange(() => {
  stands = undefined
})
export const fieldStands = () => stands ??= fieldMargins()

const { awn } = fringe
// Rank grass at the edge of a thicket, above the soft moving field layer.
// Each clump contributes two arching flag leaves and one long grain head.
// Give every strip its own root, so a foot can lay just one side flat.
export function windSeeds(out: ReturnType<typeof blades>) {
  const rand = seededRandom(awn.seed)
  for (const host of fieldStands()) {
    const turn = rand() * tau
    const dye = blendColor(awn.hay, awn.cream, rand())
    for (let k = 0; k < awn.stems; k++) {
      const wind = turn + rand() * awn.spread
      const d = awn.collar + rand() * awn.reach
      const x = host.x + d * Math.cos(wind), z = host.z + d * Math.sin(wind)
      const p = { x, z }
      if (!canGrow(p) || pastureCell(p) >= 0 || starterFireSites.some((site) => distance(p, site) < r.site)) continue
      const y = groundHeight(p)
      if (y < waterAt(p) + r.bare || coastalSurface(p, y).sand > r.coast) continue
      const root: Vec3 = [x, y - awn.sink, z]
      const tall = awn.base + rand() * awn.rise
      const angle = host.heading + rand() * tau
      const s = Math.sin(angle), c = Math.cos(angle)
      const spread = rand() * awn.arc + awn.collar
      const pigment = blendColor(awn.straw, dye, rand())
      function stem(t: number, along: number, width: number, tint: Rgb) {
        const shift = along * t * t
        out.strip([x + c * shift, root[1] + t * tall, z + s * shift], root, [-s * width, 0, c * width], tint, !!t)
      }
      for (const side of sides) {
        stem(0, 0, awn.blade, awn.dark)
        stem(awn.waist, side * spread, awn.blade, awn.leaf)
        stem(awn.leafTip, side * spread, 0, pigment)
      }
      stem(0, 0, awn.fibre, awn.dark)
      stem(awn.throat, awn.nod, awn.fibre, pigment)
      stem(awn.husk, awn.nod, awn.grain, dye)
      stem(1, awn.nod, 0, dye)
    }
  }
}
