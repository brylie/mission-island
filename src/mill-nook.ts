import { generateTreeGeometry } from './assets/trees/tree-geometry.ts'
import type { TreeTemplateOptions } from './assets/trees/tree-catalog.ts'
import { mossBank, waterLead } from './assets/geometry/moss-bank.ts'
import { treeFaces } from './bark-contact.ts'
import { standingPlants } from './highwood-standing.ts'
import { plantSeat } from './plant-seat.ts'
import { onRoadsChange } from './roads.ts'
import { groundHeight } from './terrain.ts'
import { distance, offset, type Point } from './world.ts'
import { treeSeat } from './woodland-sites.ts'
import { plantTemplateOptions } from './worlds/starter/highwood-planting.ts'

const { head, runs, snag, perch, shelter } = mossBank
const { hollow, carpet } = waterLead
const tolerance = 0.02
const half = 0.5
const bankStep = 0.28
const jink = 0.84

// These are a particular pair of planted trees above the mill. If a
// developer's road preview takes either away, don't leave a floating nest.
function nook() {
  const plants = standingPlants()
  const at = (point: Point) => plants.find((p) => distance(p, point) < tolerance)
  const stump = at(snag), tree = at(perch)
  if (stump?.species !== 'pine-snag' || tree?.species !== 'scots-pine') return
  const pine = treeSeat(tree, head)
  if (!pine) return
  const { bark } = generateTreeGeometry(plantTemplateOptions(stump, 'near') as TreeTemplateOptions)
  const level = groundHeight(stump) + hollow.y
  const { heading, radius } = hollow
  const onFace = treeFaces(bark, stump, plantSeat(stump).y, heading)
  const point = { x: stump.x, z: stump.z, heading }
  const depth = onFace({ ...point, y: level, radius })
  const mouth = { ...offset(point, 0, depth), y: level, heading }
  const seat = { ...offset(mouth, 0, hollow.step), y: level - hollow.up, heading: heading + Math.PI }
  const lots = runs.map(({ foot }, index) => {
    const { x, z } = offset({ ...foot, heading: index ? Math.PI : Math.PI * half }, 0, bankStep)
    return { x, z, y: groundHeight({ x, z }) + carpet.min, heading: heading + Math.PI + (index ? jink : -jink) }
  })
  const cover = at(shelter)
  const far = cover?.species === 'scots-pine' ? treeSeat(cover, head) : undefined
  const retreat = far && { ...far.perch, heading: far.heading }
  return { mouth, seat, lots, retreat, lookout: { ...pine.perch, heading: pine.heading } }
}

let cached: ReturnType<typeof nook> | null
export function millNook() {
  if (cached === undefined) cached = nook() ?? null
  return cached
}
onRoadsChange(() => {
  cached = undefined
})
