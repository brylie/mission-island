import { leafFringe } from '../geometry/leaflet.ts'
import type { TreeForm } from '../geometry/tree-species.ts'
import { boughs, woodHabit as wood } from '../geometry/boughs.ts'
import { add, addTube, type MeshData, type Rgb, type SpinePoint, type Vec3 } from './tree-mesh.ts'
import { between, centered, mix, type Streams, type TreeTemplateOptions } from './tree-catalog.ts'
import { blendColor, shade, tint } from './tree-kit.ts'

const { collar } = boughs
const half = 0.5
const turn = Math.PI + Math.PI

export function habitFor(options: TreeTemplateOptions, streams: Streams) {
  const { age, exposure, species } = options
  const dense = age === 'young' || species.endsWith('-sapling')
  const conifer = species === 'scots-pine'
  const form = dense
    ? wood.thicket
    : conifer
      ? wood.pine
      : species === 'alder' || species === 'willow' ? wood.river : wood.broad
  const pick = streams(wood.key)
  const open = pick() < wood.open || age === 'old'
  const silver = !dense && species === 'birch' ? wood.silver : undefined
  const reach = exposure === 'exposed' ? 0 : Number(open)
  return {
    dense,
    limbs: silver?.limbs ?? 1,
    heft: silver?.heft ?? 1,
    spread: mix(form.spread[0], form.spread[1], reach),
    base: mix(form.branch[0], form.branch[1], open ? 0 : 1),
    draw: form.draw,
    curve: dense ? 0 : centered(pick, silver?.bend ?? wood.bend),
    climb: silver?.rise ?? form.climb,
    crown: mix(form.crown[0], form.crown[1], reach) * (silver?.pendants ?? 1),
    turn: centered(pick, silver?.sweep ?? wood.elbow),
  }
}

// A socket is a point on the chord between two rendered rings. The gap
// between an analytic centreline and the tube is visible on a bent stem.
export function socket(spine: SpinePoint[], height: number) {
  const next = spine.findIndex(({ point }) => point[1] >= height)
  const ring = next < 0 ? spine.length - 1 : Math.max(1, next)
  const { point: a } = spine[ring - 1], { point: b } = spine[ring]
  const t = (height - a[1]) / (b[1] - a[1])
  return [mix(a[0], b[0], t), height, mix(a[2], b[2], t)] as Vec3
}

// Knuckles run down the grain into the soil. All four sections meet at
// the same collar even on the wind-swept template.
export function braces(bark: MeshData, trunk: SpinePoint[], radius: number, lower: string, streams: Streams) {
  const random = streams(collar.key)
  const stain = tint('bark', collar.moss)
  const base = tint('bark', lower)
  for (let i = 0; i < collar.roots; i++) {
    const bearing = i / collar.roots * turn + centered(random, collar.bend)
    const reach = radius * between(random, collar.reach)
    const curve = centered(random, collar.bend)
    const height = radius * (collar.depth + random())
    const root = socket(trunk, height)
    const grip = (t: number, h: number, r: number) => ({
      point: [Math.sin(bearing + curve * t) * reach * t, h * radius, Math.cos(bearing + curve * t) * reach * t] as Vec3,
      radius: r * radius,
    })
    const moss = blendColor(base, stain, random() * collar.stain)
    addTube(bark, [
      { point: root, radius: radius * collar.stem },
      grip(collar.grip, collar.rake + random() * collar.rake, collar.stem),
      grip(1 - collar.splay, collar.taper, collar.grip),
      grip(1, -collar.depth, collar.taper),
    ], {
      sleeve: true,
      sides: collar.sides,
      color: (ring) => ring === 0 ? base : shade(moss, 1 - ring * collar.foot),
    })
  }
}

// Old breaks are off-centre, tapered and capped with exposed wood.
export function brokenStubs(bark: MeshData, trunk: SpinePoint[], radius: number, lower: Rgb, streams: Streams) {
  const { stub } = wood
  const random = streams(stub.key)
  const weathered = shade(lower, stub.shade)
  for (let i = 0; i < stub.count; i++) {
    const height = trunk[trunk.length - 1].point[1] * between(random, stub.t)
    const origin = socket(trunk, height)
    const bearing = random() * turn
    const length = between(random, stub.length) * radius
    const rise = between(random, stub.angle) * length
    const point = (t: number, direction: number, lift: number) => add(origin, [
      Math.sin(direction) * length * t,
      rise * lift,
      Math.cos(direction) * length * t,
    ])
    const thick = radius * stub.thickness
    addTube(bark, [
      { point: origin, radius: thick },
      { point: point(half, bearing, stub.crown), radius: thick * half },
      { point: point(1, bearing + centered(random, stub.fork), 1), radius: thick * stub.cut },
    ], { sleeve: true, sides: stub.sides, color: () => weathered, cap: { rise: () => random(), color: lower } })
  }
}

interface PerchWood {
  streams: Streams
  form: TreeForm
  options: TreeTemplateOptions
  bark: MeshData
  barkColor: (height: number, ring: number, side: number) => Rgb
}

export function landingSpur(grower: PerchWood, trunk: SpinePoint[], height: number) {
  const { streams, options, form } = grower
  // The weathered remains of a shed bough below the living crown. A
  // separate seed leaves the existing canopy, silhouette and solids alone.
  const spur = leafFringe.snag
  const bare: SpinePoint[][] = []
  if (options.tier === 'near' && height > spur.minimum && options.age !== 'young') {
    const random = streams(spur.key)
    const up = spur.height + random() * spur.jitter
    const origin = socket(trunk, up)
    const bearing = turn * random()
    const length = spur.reach * (1 + centered(random, spur.bend))
    const branch = (reach: number, rise: number, turn: number, radius: number) => ({
      point: add(origin, [Math.cos(bearing + turn) * reach, rise, Math.sin(bearing + turn) * reach]),
      radius,
    })
    const twig = leafFringe.elbow
    // Keep the landing end fixed. The broken collar bows in two axes,
    // with an independent stream so the rest of the tree does not move.
    const wear = leafFringe.branch
    const chip = streams(spur.key + 1)
    const elbow = branch(length * twig.offset, twig.lift + centered(chip, wear.arc), twig.angle + centered(chip, wear.bend), twig.girth)
    const spine = [
      { point: origin, radius: spur.thickness },
      elbow,
      branch(length - spur.bend, spur.bend, 0, spur.seat),
      branch(length, spur.bend - twig.sag + centered(random, twig.curl), spur.fork, spur.end),
    ]
    const heartwood = tint('bark', wear.tint)
    addTube(grower.bark, spine, {
      sleeve: true,
      sides: spur.sides,
      color: (ring, _along, side) => blendColor(grower.barkColor(up, ring, side), heartwood, wear.stain[ring]),
    })
    const shoot = branch(length * twig.offset + twig.stub, twig.lift + twig.bud, twig.angle - spur.fork, twig.end)
    const knot = shade(tint('bark', form.bark.lower), twig.shade)
    addTube(grower.bark, [{ point: elbow.point, radius: twig.base }, shoot], {
      sleeve: true,
      sides: twig.twig,
      color: () => knot,
      cap: { rise: () => 0, color: tint('bark', form.bark.upper) },
    })
    // Give the bird the same low landing. The elbow is just inside the fork.
    const [root, , seat, tip] = spine
    bare.push([root, seat, tip])
  }
  return bare
}
