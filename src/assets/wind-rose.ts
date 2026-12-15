import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import { roseHeight } from '../green-crossing'
import { ferryTerminal } from '../world'
import { windRose as g } from './geometry/wind-rose'
import { facetBatch, type Corner } from './stone-facets'

const half = 0.5
const alternating = 2
const sectors = g.spokes * g.tiles
const turn = Math.PI + Math.PI
const arc = turn / sectors
const radius = g.radius - g.rim
const palette = (hex: string): Corner => {
  const { r, g, b } = Color3.FromHexString(hex)
  return [r, g, b]
}

// Lay the inlay in one joined sheet. Angles increase from east towards
// north so the faces point up in the island's left-handed coordinates.
export function roseInlay(m: MeshFactory) {
  const bank = facetBatch()
  const origin: Corner = [g.x, roseHeight, g.z]
  const at = (bearing: number, reach: number, y = roseHeight): Corner => [g.x + reach * Math.cos(bearing), y, g.z + reach * Math.sin(bearing)]
  const ring = (a: number, b: number, i: number, o: number, dye: string) => bank.face([at(a, i), at(a, o), at(b, o), at(b, i)], palette(dye))
  const homeward = Math.atan2(ferryTerminal.z - g.z, ferryTerminal.x - g.x)
  for (let i = 0; i < sectors; i++) {
    const a = i * arc + homeward
    const next = a + arc
    ring(a, next, radius, g.radius, g.steps[i % g.steps.length])
    bank.face([at(next, g.radius), at(a, g.radius), at(a, g.radius, 0), at(next, g.radius, 0)], palette(g.coal))
    if (i % alternating === 0) bank.face([origin, at(a, g.hub), at(a + arc * alternating, g.hub)], palette(g.brass))
  }
  for (let i = 0; i < g.spokes; i++) {
    const angle = homeward + i * arc * g.tiles
    const mid = angle + arc * g.tiles * half
    const high = angle + arc * g.tiles
    const tip = (k: number) => k % alternating ? g.cut * radius : radius
    const point = at(angle, tip(i))
    const next = at(high, tip(i + 1))
    const inside = at(mid, g.inside)
    const hub = at(mid, g.hub)
    const low = at(angle, g.hub)
    const end = at(high, g.hub)
    const ground = palette(g.border[i % g.border.length])
    for (let k = 0; k < g.tiles; k++) bank.face([inside, at(angle + k * arc, radius), at(angle + (k + 1) * arc, radius)], ground)
    bank.face([low, point, inside, hub], palette(i ? g.west : g.star))
    bank.face([hub, inside, next, end], palette(i === g.spokes - 1 ? g.ochre : g.east))
    if (tip(i) < radius) bank.face([inside, point, at(angle, radius)], ground)
    if (tip(i + 1) < radius) bank.face([inside, at(high, radius), next], ground)
  }
  bank.mesh(m, 'Ferry Green · homeward point', m.paintSurface('stone', '#fffdfc'))
}
