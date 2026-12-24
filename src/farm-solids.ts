import { gardens } from './assets/geometry/seabrook-gardens.ts'
import { plantTemplateOptions } from './worlds/starter/highwood-planting.ts'
import { treeCollision } from './assets/trees/tree-collision.ts'
import { farmFingerpost, farmSizes, grazingFence as fence } from './assets/geometry/farmstead.ts'
import { farmSigns, farmWindbreak, farmyard, stockField as field } from './worlds/starter/layout/sites.ts'

const half = 0.5
export const penFronts = farmyard.pens.map(({ x, z }) => ({ x: x - farmSizes.pen.w * half, z }))
const counters = ['bench', 'compost', 'stall', 'kitchen', 'table', 'sign', 'slate'] as const

const across = (z: number) => ({ x: (field.east + field.west) * half, z, w: field.east - field.west, d: fence.depth, h: fence.high })
const along = (x: number, a: number, b: number) => ({ x, z: (a + b) * half, w: fence.depth, d: b - a, h: fence.high })
const opening = field.opening * half
const wing = fence.gateWing * half
// A narrow turn through the two offset rails lets a person in without a
// straight run onto the lane. The three bays open directly onto grass.
export const fieldFences = [
  across(field.north),
  across(field.south),
  along(field.east, field.south, field.north),
  along(field.west, field.south, field.gate - opening),
  along(field.west, field.gate + opening, field.southDoor),
  along(field.west, field.northDoor, field.north),
  along(field.west + fence.gateGap, field.gate - wing, field.gate + wing),
]

export const laneTrees = farmWindbreak.map((point) => {
  const tree = { ...point, age: 'mature', layer: 'canopy', exposure: 'exposed', scale: 1, heading: point.seed, variant: point.seed % gardens.variants } as const
  const size = treeCollision({ ...plantTemplateOptions(tree, 'near'), species: tree.species })
  const span = size.radius + size.radius
  return { ...tree, w: span, d: span, h: size.shape === 'upright' ? size.height : size.axisHeight }
})

const [w, , d] = farmFingerpost.base
export const farmsteadSolids = [
  ...farmSigns.map((point) => ({ ...point, w, d, h: farmFingerpost.ledge })),
  ...laneTrees,
  ...fieldFences,
  ...fence.shade,
  ...farmyard.pens.map((p) => ({ ...p, ...farmSizes.pen })),
  ...counters.map((id) => ({ ...farmyard[id], ...farmSizes[id] })),
]
