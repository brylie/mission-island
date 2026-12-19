import { groundLayer as g } from './geometry/ground-layer.ts'
import type { Point } from '../world.ts'
import type { Plant } from './floor-community.ts'

const tau = Math.PI + Math.PI
const half = 0.5
const xyz = 3
const stride = 2
const blades = [-1, 1]
const shade = 0.72

// Keep pitch in the direction vector. Looking straight down needs no lead.
export function grassFocus(eye: Point, forward?: Point) {
  return forward ? { x: eye.x + forward.x * g.ahead, z: eye.z + forward.z * g.ahead } : eye
}

export function grassRadius(range: number) {
  return Math.ceil((range + g.rootMargin) / g.span)
}

export function visibleBlades(nearest: number, range: number) {
  let count = 0
  for (const reach of g.bladeReach) {
    if (nearest >= reach * range) break
    count++
  }
  return count
}

// One fan serves the entire island. Angle, rake, height, bank slope and tint change at
// each root. The root and blade tips carry different wind and contact weights.
export function grassSpray(low = false) {
  const pos: number[] = [], indices: number[] = [], uv: number[] = [], rgb: number[] = []
  const a = g.tuftShape
  const bendRows = low ? [0, a.mid] : [0, a.mid, a.edge]
  const count = low ? g.lightFan.blades : g.bladeReach.length
  for (let leaf = 0; leaf < count; leaf++) {
    const turn = a.twist * leaf
    const fan = leaf / count
    const h = a.height + a.variation * (1 - fan)
    const length = g.tuft + a.fan * fan
    const spray = Math.sin(turn * a.rib) * a.scatter
    const width = a.width * (low ? g.lightFan.breadth : 1) * (shade + g.scattered * Math.cos(turn))
    function point(t: number, side: number) {
      const along = spray + length * t * t
      const sag = 1 + a.lean * Math.sin(turn * a.fan)
      const lift = h * t * (1 - fan * a.arc * t * t)
      const w = side * width * (1 - a.spread * t * t)
      const sway = turn + a.rib * t
      pos.push(Math.cos(turn) * along + Math.sin(sway) * w, lift * sag, Math.sin(turn) * along - Math.cos(sway) * w)
      uv.push(t, side)
      const tone = shade + g.scattered * (half + half * Math.cos(turn + tau * half))
      rgb.push(tone + fan * g.detail.dried * t, tone, tone + g.detail.pitch * (1 - fan), g.bladeReach[leaf])
    }
    const start = pos.length / xyz
    for (const t of bendRows) for (const side of blades) point(t, side)
    point(1, 0)
    let i = start
    for (let k = 1; k < bendRows.length; k++) {
      indices.push(i, i + 1, i + stride, i + stride, i + 1, i + stride + 1)
      i += stride
    }
    indices.push(i, i + 1, i + stride)
  }
  return { pos, indices, uv, rgb, count, indicesPerBlade: indices.length / count }
}

export function instance(data: number[], tints: number[], p: Plant) {
  const sine = Math.sin(p.angle)
  const c = Math.cos(p.angle) * p.width, s = sine * p.width
  const dx = p.dx * g.tuftShape.spread, dz = p.dz * g.tuftShape.spread
  data.push(c, c * dx - s * dz, -s, 0, 0, p.height, 0, 0, s, s * dx + c * dz, c, 0, p.x, p.y - g.sink, p.z, 1)
  // Stagger the fade per root without consuming another scatter sample.
  tints.push(...p.hue, 1 - g.stagger * (half + half * sine))
}
