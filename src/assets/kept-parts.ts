import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { landingMarks, markCount as count, type LandingMark } from '../ferry-marks'
import type { FerryRepair } from '../ferry-repair'
import { waitingRoom as t } from './geometry/packet-office'
import { paintedStock } from './painted-stock'
import { assembly } from './garden-room'

const half = 0.5
const across = [-1, 1]
const { sockets: b, site } = t
const edge = site.d * half
const face = edge + b.depth
const centre = (i: number) => t.opening + b.w * ((i + half) / count - half)

export function mortises(m: MeshFactory, root: TransformNode) {
  m.box(t.opening, b.y, edge, b.w, b.h, b.depth, t.tar, root)
  for (const sign of across) {
    const y = b.y + sign * (b.h - b.band) * half
    m.box(t.opening, y, face, b.w, b.band, b.depth, t.brass, root)
  }
  for (let i = 0; i < count; i++) m.box(centre(i), b.y, edge + b.tongue, b.size, b.rise, b.depth, t.faded, root)
}

// Six worn repairs made visible one by one. A chalk stripe for freight,
// a bent nail for a board, a split grey face for a cut block.
function tally(m: MeshFactory, kind: LandingMark) {
  const block = assembly(m, 'Kept from the landing', (root) => {
    const freight = kind === 'freight', stone = kind === 'stone'
    const dye = stone ? b.stone : freight ? b.enamel : b.blaze
    m.box(0, b.y, face, b.size, b.rise, b.depth, dye, root)
    const z = face + b.depth * half
    if (freight) m.box(0, b.y, z, b.band, b.size, b.band, t.cream, root).rotation.z = Math.PI * half * half
    else if (stone) {
      for (const sign of across) m.box(sign * b.band, b.y + sign * b.band, z, b.chip, b.tongue, b.tongue, t.cream, root).rotation.z = sign
    }
    else for (const sign of across) m.cylinder(sign * b.chip, b.y, z, b.nail, b.nail, b.nail, t.belt.sides, t.tar, root).rotation.x = half * Math.PI
    paintedStock(root)
  })
  return block
}

export function keptParts(m: MeshFactory) {
  // Reuse the same six positions after a repair, reload or Workbench seek.
  // Build each dye only on demand, then reuse the mesh on the next visit.
  const cells = Array.from({ length: count }, () => new Map<LandingMark, TransformNode>())
  return (repair: FerryRepair) => {
    const marks = landingMarks(repair)
    for (const [index, cell] of cells.entries()) {
      const current = marks[index]
      if (current && !cell.has(current)) {
        const part = tally(m, current)
        part.position.set(site.x + centre(index), 0, site.z)
        cell.set(current, part)
      }
      for (const [kind, part] of cell) part.setEnabled(current === kind)
    }
  }
}
