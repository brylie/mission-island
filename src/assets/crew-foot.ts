import type { Material } from '@babylonjs/core/Materials/material.js'
import type { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import type { MeshFactory } from '../island-meshes.ts'
import { shopShoes, type StockId } from '../wardrobe-stock.ts'
import { barefoot as fit, crewLegClothing } from './geometry/crew-clothing.ts'

const { sides, arch, toe } = fit
const halves = 2
const half = sides / halves
const stride = 3
const [[sole], [rim]] = crewLegClothing.bareFoot
const width = (u: number) => Math.sign(u) * Math.abs(u) ** fit.softness

// The heel and ball touch the ground. Between them the inside edge rises
// into an arch and the outside edge stays low. Sweep the toe box back on
// the little-toe side, preserving both contacts used by the stride solver.
export function footSurface(side: number, fullLeg: boolean) {
  const vertices: number[] = [], indices: number[] = []
  const pattern = fullLeg ? crewLegClothing.swimBareFoot : crewLegClothing.bareFoot
  const rows = [pattern[0], fit.pad, ...pattern.slice(1)]
  for (const [y, x, z, w, d] of rows) {
    const row = vertices.length / stride
    const weight = Math.max(0, (fit.ankle - y) / (fit.ankle - sole))
    for (let i = 0; i < sides; i++) {
      const angle = Math.PI * (i / half - 1 / halves)
      const u = width(Math.cos(angle)), v = width(Math.sin(angle))
      const depth = z + d * v
      const t = (depth - arch.center) / arch.span
      const gap = Math.max(0, 1 - t * t)
      const inside = (1 - u) / halves
      const lift = (arch.low + inside * (arch.high - arch.low)) * gap * gap * weight * weight
      const taper = arch.taper * gap * inside + fit.heelTaper * Math.max(0, -v)
      const sweep = fit.toeSweep * Math.max(0, u) * Math.max(0, v) * weight
      // A low valley separates the large toe from the sloping smaller
      // toes. Keep it in the same skin, clear of the bearing surface.
      const tip = Math.min(1, Math.max(0, (depth - toe.start) / toe.length))
      const inner = Math.max(0, 1 - Math.abs(u - toe.inside) / toe.width)
      const crease = Math.max(0, 1 - Math.abs(u - toe.crease) / toe.creaseWidth)
      const pad = Math.min(1, Math.max(0, (y - rim) / (toe.top - rim)))
      const crest = pad * tip * ((inner - crease) * toe.rise - toe.slope * Math.max(0, u))
      const outline = weight * tip * (inner * toe.lengthen - crease * toe.cleft)
      vertices.push(side * (x + w * u * (1 - taper * weight)), y + lift + crest, depth - sweep + outline)
      if (!row) continue
      const a = row + i, b = row + (i + 1) % sides
      indices.push(a - sides, b - sides, a, b - sides, b, a)
    }
  }
  // Bridge the underside across the arch with short transverse triangles. The top cap stays inside the garment.
  for (let i = 0; i < half; i++) {
    const a = (sides - i) % sides, b = sides - i - 1
    if (i) indices.push(i, a, i + 1)
    if (i + 1 < half) indices.push(i + 1, a, b)
  }
  const last = vertices.length / stride - sides
  for (let i = 1; i < sides - 1; i++) indices.push(last, last + i, last + i + 1)
  if (side < 0) indices.reverse()
  return { vertices, indices }
}

export function bareLeg(meshes: MeshFactory, leg: TransformNode, side: number, fullLeg: boolean, color: string) {
  const { vertices, indices } = footSurface(side, fullLeg)
  const mesh = meshes.surface(fullLeg ? 'Bare calf and foot' : 'Bare foot', vertices, indices, color, leg)
  meshes.shadows.addShadowCaster(mesh, false)
  return mesh
}

// Use the same cut to shape the upper and select the skin inside it.
export function shoeCut(id: StockId<'shoes'>) {
  if (shopShoes[id].open) return 'open'
  if (id === 'kelp-boots' || id === 'puddle-wellies') return 'boot'
  if (id === 'light-tops' || id === 'bracken-hikers') return 'high'
  return 'low'
}

type Legs = { ankles: Mesh[], bareFeet: Mesh[], swimCalves: Mesh[], swimBareFeet: Mesh[] }

// The mask and fins have their own meshes. Entering the water changes
// which skin is visible, never its colour.
export function dressBareLegs(kit: Legs, skin: Material, calves: boolean, cut: ReturnType<typeof shoeCut> | 'bare', swimming: boolean) {
  const exposed = cut === 'bare' || cut === 'open' || swimming
  for (const mesh of kit.ankles) {
    mesh.material = skin
    mesh.setEnabled(!calves && cut === 'low' && !swimming)
  }
  for (const mesh of kit.bareFeet) {
    mesh.material = skin
    mesh.setEnabled(!calves && exposed)
  }
  for (const mesh of kit.swimCalves) {
    mesh.material = skin
    mesh.setEnabled(calves && !exposed)
  }
  for (const mesh of kit.swimBareFeet) {
    mesh.material = skin
    mesh.setEnabled(calves && exposed)
  }
}
