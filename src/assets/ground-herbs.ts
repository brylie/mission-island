import type { Plant } from './floor-community.ts'
import type { Patch } from '../fire-ground'
import { groundLayer as g } from './geometry/ground-layer.ts'
import type { Rgb } from './trees/tree-mesh.ts'
import { blendColor, shade } from './trees/tree-kit.ts'

const tau = Math.PI + Math.PI
const half = 0.5
const halfTurn = half * Math.PI
const quarter = half * half
const xyz = 3
const stride = 2
const { detail: d, colour: c } = g
const sides = [-1, 1]
const leaves = 5
const petals = 6
const bud = 0.76
const calyx = 0.59
const throat = 0.13
const rim = 0.46
const glint = 0.89
const thin = 0.006
const thickness = 0.017
const bright = 0.98
const damp = 0.74
const rays = 4
const veins = 3
const knobs = 5
const pollen = 0.027

// One coloured bed per tile. The ordinate sent to the shader is measured from the
// local sloping bank. Dry litter fades with distance but sits still underfoot.
export function herbs() {
  const pos: number[] = [], indices: number[] = [], uv: number[] = [], rgb: number[] = []
  function stem(p: Plant, angle: number, along: number, side: number, y: number, dye: Rgb, tip: number) {
    const dx = Math.cos(angle) * along - Math.sin(angle) * side
    const dz = Math.sin(angle) * along + Math.cos(angle) * side
    const grade = Math.sign(tip) < 0 ? 1 : g.tuftShape.spread
    pos.push(p.x + dx, p.y - g.sink + (dx * p.dx + dz * p.dz) * grade + y, p.z + dz)
    uv.push(y, tip)
    rgb.push(...dye, 1)
    return pos.length / xyz - 1
  }
  function panel(end: number) {
    const i = end - xyz
    indices.push(i, i + 1, i + stride, i + stride, i + 1, end)
  }
  function blade(p: Plant, angle: number, height: number, reach: number, width: number, color: Rgb, rest = false) {
    for (let i = 0; i < rays; i++) {
      const t = i / (rays - 1)
      const curve = t * (1 + d.pitch - t * d.pitch)
      const blade = width * (throat + Math.sin(t * Math.PI) * glint)
      const y = height * curve + height * d.pitch * Math.sin(t * Math.PI)
      for (const sign of sides) {
        const dye = shade(color, damp + t * d.dried + sign * throat)
        const tip = rest ? -(glint - throat * t) : t
        const end = stem(p, angle, reach * t, sign * blade, y, dye, tip)
        if (i && sign > 0) panel(end)
      }
    }
  }
  function twig(p: Plant, angle: number, reach: number, height: number, dye: Rgb) {
    const top = stem(p, angle, 0, -thin, 0, dye, -damp)
    stem(p, angle, 0, thin, 0, dye, -damp)
    stem(p, angle, reach, -thin, height, dye, -bud)
    stem(p, angle, reach, thin, height, dye, -bud)
    panel(top + xyz)
    const start = stem(p, angle, reach * half, 0, height * half, dye, -bud)
    stem(p, angle, reach * calyx, 0, height * calyx, dye, -bud)
    stem(p, angle, reach * damp, reach * quarter, height, dye, -bud)
    indices.push(start, start + 1, start + stride)
  }

  function mound(p: Plant, angle: number, size: number, color: Rgb) {
    const rise = size * calyx
    const center = stem(p, angle, 0, 0, rise, color, -glint)
    for (let j = 0; j < knobs; j++) {
      const direction = angle + j * tau / knobs
      stem(p, direction, size, 0, -g.sink, shade(color, damp + quarter * Math.cos(j)), -calyx)
      indices.push(center, center + 1 + j, center + 1 + (j + 1) % knobs)
    }
  }
  function flower(p: Plant, angle: number, height: number, dye: Rgb, color: Rgb) {
    const reach = height * quarter
    for (const a of [0, halfTurn]) {
      for (const sign of sides) stem(p, angle, sign * thin * half * Math.sin(a), sign * thin * half * Math.cos(a), 0, dye, 0)
      for (const sign of sides) {
        const end = stem(p, angle, reach + sign * thin * half * Math.sin(a), sign * thin * half * Math.cos(a), height, dye, 1)
        if (sign > 0)panel(end)
      }
    }
    const size = thickness + height * d.seed
    const center = stem(p, angle, reach, 0, height + pollen * quarter, c.pollen, bright)
    for (let k = 0; k < petals; k++) {
      const a = k * tau / petals
      const x = Math.cos(a) * size, z = Math.sin(a) * size
      const base = stem(p, angle, reach + x * quarter, z * quarter, height, c.pollen, 1)
      for (const sign of sides) {
        stem(p, angle, reach + x * bud + sign * z * rim, z * bud - sign * x * rim, height + size * quarter, color, 1)
      }
      stem(p, angle, reach + x, z, height + size * rim, color, 1)
      indices.push(base, base + 1, base + stride, base + stride, base + 1, base + xyz, center, base, k === petals - 1 ? center + 1 : base + rays)
    }
  }
  function add(p: Plant, random: () => number, patches: readonly Patch[] = []) {
    const r = random(), angle = p.angle
    const tone = shade(c.grit, p.glow)
    if (p.bare > d.green || p.grade > g.slope.rock) {
      if (r < d.gravel + p.bare * half)mound(p, angle, d.radius * (half + random()), tone)
      return
    }
    const old = p.litter * d.litter
    if (r < old) {
      const size = d.radius * (damp + random())
      if (random() < d.dried) twig(p, angle, size + size, g.sink + d.fall, c.soil)
      else blade(p, angle, g.sink + d.fall, size, size * quarter, blendColor(c.needle, c.soil, random()), true)
      return
    }
    const wet = p.moss * d.moss
    if (r < old + wet) {
      mound(p, angle, d.radius * (1 + random()), p.hue)
      return
    }
    const patch = p.richness * d.broad + p.bracken * d.green
    if (r > old + wet + patch) return
    const h = p.height * (bud + random() * d.pitch)
    const ink = blendColor(c.fern, c.leaf, p.friends)
    for (let l = 0; l < leaves; l++) {
      blade(p, angle + d.angle * l, h * (half + random()), d.radius + random() * d.green, d.fall + random() * d.ripple, ink)
    }
    const petalStyle = Math.floor(p.friends * c.petal.length)
    const bloom = p.height > g.grazed.crown && (p.friends > d.purple || p.friends < d.dried)
    if (bloom && random() > p.litter + p.heath && !p.wet) {
      // Short outer flowers frame fresh growth without hiding the two
      // shelters. Consume the same random stream before and after a fire.
      const close = patches.some((at) => at.stage !== 'established' && Math.hypot(at.x - p.x, at.z - p.z) < g.pioneer.clearing)
      flower(p, angle, (h + d.green) * (close ? g.pioneer.height : g.pioneer.herb), ink, c.petal[petalStyle])
    }
    else if (p.heath > half) for (let j = 0; j < veins; j++)blade(p, angle + d.angle * j, h + d.radius, thin, d.fall, c.heath)
  }
  function scatter(p: Plant) {
    const size = d.radius * (damp + Math.abs(Math.sin(p.angle)))
    if (Math.cos(p.angle) > damp) twig(p, p.angle, size + size, g.sink + d.fall, c.soil)
    else if (Math.sin(p.angle) > 0) blade(p, p.angle, g.sink + d.fall, size, size * quarter, blendColor(c.needle, c.soil, p.litter), true)
  }
  return { pos, indices, uv, rgb, add, scatter }
}
