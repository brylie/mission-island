import { juniperFern, understoryBladeGeometry as g } from './geometry/understory.ts'
import { meadowBladeGeometry as meadow } from './geometry/meadow-blades.ts'
import { add, scale, type Rgb, type Vec3 } from './trees/tree-mesh.ts'
import { blendColor } from './trees/tree-kit.ts'

export { juniperFern } from './geometry/understory.ts'
export const understoryBladeCount = 5
export const understoryGroundOffset = -0.025
const half = 0.5
const channels = 3
const stride = 2
const sides = [-1, 1]
const wispy = 0.061
const shade = 0.81
const curl = 0.29
const mature = 0.74
const fanStop = 0.95
const leavesStart = 0.18
const stem = 0.36
const fanRibs = 13

export function blades() {
  const positions: number[] = [], colors: number[] = [], roots: number[] = [], indices: number[] = []
  function point(center: Vec3, root: Vec3, dye: Rgb) {
    positions.push(...center)
    roots.push(...root)
    colors.push(...dye, 1)
    return positions.length / channels - 1
  }
  function strip(at: Vec3, root: Vec3, across: Vec3, dye: Rgb, join: boolean) {
    const index = point(add(at, scale(across, -1)), root, scale(dye, shade))
    point(add(at, across), root, dye)
    if (join) indices.push(index - stride, index, index - 1, index - 1, index, index + 1)
  }
  return { positions, colors, roots, indices, strip, point }
}

type Batch = ReturnType<typeof blades>
const planar = (a: number, x: number, y: number, z = 0): Vec3 => [Math.cos(a) * x - Math.sin(a) * z, y, Math.sin(a) * x + Math.cos(a) * z]

function frond(out: Batch, root: Vec3, angle: number, reach: number, height: number) {
  const f = g.fan
  function station(t: number) {
    const rise = height * t * (1 + f.curl - f.bend * t * t)
    const curl = reach * t * (f.length + (1 - f.length) * t)
    return add(root, planar(angle, curl, rise))
  }
  function at(t: number, side = 0) {
    const s = t * fanRibs
    const a = station(Math.floor(s) / fanRibs), b = station(Math.ceil(s) / fanRibs)
    return add(add(scale(a, 1 - s % 1), scale(b, s % 1)), planar(angle, 0, 0, side))
  }
  for (let i = 0; i <= fanRibs; i++) {
    const t = i / fanRibs
    out.strip(at(t), root, planar(angle, 0, 0, f.stem * (1 - t * shade)), blendColor(f.dark, f.stemColor, t), t > 0)
  }
  for (let j = 0; j < f.leaves; j++) {
    for (const sign of sides) {
      const start = leavesStart + ((j + (sign > 0 ? f.midrib : 0)) / f.leaves) * (fanStop - leavesStart)
      const spread = Math.sin(Math.PI * start) * (1 - start * half) * f.width
      const length = (fanStop - leavesStart) / f.leaves
      const end = start + length * mature
      const base = blendColor(f.dark, f.heart, start)
      const light = blendColor(f.heart, f.light, start)
      const l = out.point(at(start), root, base)
      out.point(at(end), root, light)
      out.point(add(at(end, sign * spread * mature), [0, f.crimp * start, 0]), root, light)
      out.point(add(at(end + length * half, sign * spread * shade), [0, f.crimp * start, 0]), root, base)
      out.point(at(Math.min(1, end + length), sign * spread), root, light)
      const [a, b, c, d, e] = [l, l + 1, l + stride, l + channels, l + channels + 1]
      out.indices.push(a, b, c, c, b, d, c, d, e)
    }
  }
  return at(1)
}

export function sampleUnderstoryBlade(out: Batch, habitat: { height: number, bend: number, widthScale?: number, seed: number }, { x, y, z }: { x: number, y: number, z: number }, angle: number, leaf: number, size: number, random: () => number) {
  const { angleJitter, bendScale, heightScale, leafAngleStep } = g
  const theta = angle + leaf * leafAngleStep + random() * angleJitter
  const height = habitat.height * size * (heightScale.base + random() * heightScale.spread)
  const bend = habitat.bend * size * (bendScale.base + random() * bendScale.spread)
  const root: Vec3 = [x, y, z]
  if (habitat.seed === juniperFern.seed) return frond(out, root, theta, bend, height)
  const style = habitat.widthScale ? g.marram : g.rush
  for (let k = 0; k < style.blades; k++) {
    const a = theta + k * style.twist
    const radius = style.roots * (half + half * Math.sin(theta * k))
    const h = height * (shade + curl * Math.sin(a))
    const top = style.straw > Math.abs(Math.cos(theta + k)) ? g.salt : g.tip
    for (const t of g.stages) {
      const hue = blendColor(blendColor(g.stubble, g.reed, Math.min(1, t + t)), top, t * t)
      const v = planar(a, radius * t + bend * t * t, h * t * (1 - style.lean * t * t))
      const sweep = style.width * (1 - t * t * (1 - wispy))
      out.strip(add(root, v), root, planar(a, 0, 0, sweep), hue, t > 0)
    }
  }
  return add(root, planar(theta, bend, height))
}

export function meadowTuft(out: Batch, base: Vec3, random: () => number) {
  const { bladesPerTuft, width, height, bend, rows } = meadow
  const angle = random() * Math.PI
  for (let k = 0; k < bladesPerTuft; k++) {
    const a = angle + k * meadow.angle
    const w = width.minimum + random() * width.variation
    const h = height.minimum + random() * height.variation
    const reach = bend.minimum + random() * bend.variation
    const tint = blendColor(meadow.mid, meadow.tip, random() * half)
    for (const t of rows) {
      const along = reach * t * (stem * (1 - t) + t)
      const p = planar(a, along, h * t * (1 - meadow.curl * t * t * reach / bend.variation))
      const pigment = blendColor(blendColor(meadow.root, tint, Math.min(1, t + t)), meadow.tip, t * t)
      const across = planar(a + t * meadow.twist, 0, 0, w * (1 - (1 - wispy) * t * t))
      out.strip(add(base, p), base, across, pigment, t > 0)
    }
  }
}
