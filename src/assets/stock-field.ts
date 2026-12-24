import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import { groundHeight } from '../terrain'
import { fieldFences } from '../farm-solids'
import { patches } from './contact-shade'
import { farmBoard } from './farm'
import { painted } from './farm-produce'
import { grazingFence as f } from './geometry/farmstead'
import { buildTreeTemplate } from './trees/tree-template'

const half = 0.5
const alternate = 2

function boundary({ box }: MeshFactory, part: TransformNode) {
  for (const run of fieldFences) {
    const { x, z, w, d } = run
    const along = w < d
    const gate = run === fieldFences.at(-1)
    const n = Math.ceil(Math.max(w, d) / f.pitch)
    const base = groundHeight(run)
    for (let i = 0; i <= n; i++) {
      const offset = i / n - half
      const px = along ? x : x + w * offset
      const pz = along ? z + d * offset : z
      if (!along && (!i || i === n)) continue
      box(px, base + f.y, pz, f.width, f.high, f.width, f.timber, part)
      box(px, base + f.top, pz, ...f.cap, f.grain, part)
    }
    for (const y of f.band) {
      box(x, base + y, z, along ? f.plankDepth : w, f.plank, along ? d : f.plankDepth, gate ? f.mint : f.rail, part)
    }
    if (gate) box(x - f.latch, base + f.gateY, z, ...f.strut, f.mint, part).rotation.x = f.slant
  }
}

export function pastureFence(m: MeshFactory, parent: TransformNode, shade: ShaderMaterial) {
  painted(m, 'Open pasture · Post and rail', (part) => boundary(m, part), parent)
  const gate = fieldFences.at(-1)!
  const sign = farmBoard(m, parent, 'PASTURE', f.board, f.mint)
  sign.position.set(gate.x - f.boardZ, f.boardY + groundHeight(gate), gate.z)
  sign.rotation.y = quarterTurnRadians
  const contact = patches()
  function plant(species: 'rowan' | 'bilberry' | 'juniper', x: number, z: number, scale: number, seed: number) {
    const { root } = buildTreeTemplate(m, { species, exposure: 'exposed', tier: 'near', seed, age: 'mature' })
    root.position.set(x, groundHeight({ x, z }), z)
    root.rotation.y = seed
    root.scaling.setAll(scale)
    m.batchModel(root)
    root.parent = parent
    contact.add(x, root.position.y + f.lift, z, 0, 0, { edge: scale * f.grounding, dark: f.tint })
  }
  for (const { x, z, scale, seed } of f.shade) plant('rowan', x, z, scale, seed)
  for (const [i, [x, z, scale]] of f.shrubs.entries()) plant(i % alternate ? 'juniper' : 'bilberry', x, z, scale, f.seed + i)
  contact.draw(m, shade, 'Shade on grass').parent = parent
}
