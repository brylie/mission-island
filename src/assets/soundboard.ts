import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { countryside } from './audio/countryside'
import { millStrings } from './geometry/mill-strings'

const { table: t, string: s, hole: h } = millStrings
const half = 0.5
const across = [-1, 1]
const turn = Math.PI + Math.PI
const notes = countryside.string.hz
const lid = t.y + t.top
const wire = lid + s.height

export function soundboard(m: MeshFactory, root: TransformNode) {
  const box = m.paintSurface('wood', t.wood)
  m.box(t.x, lid - (t.top + t.trim) * half, t.z, t.w, t.top - t.trim, t.depth, box, root)
  m.box(t.x, lid - t.trim * half, t.z, t.w - t.trim, t.trim, t.depth - t.trim, t.pine, root)
  for (const sign of across) {
    m.box(t.x + sign * s.bridge, lid + s.height * half, t.z, t.fret, s.height, t.depth - t.fret, t.bone, root)
    m.box(t.x, lid - t.top * half, t.z + sign * t.depth * half, t.w, t.trim, t.trim, t.inlay, root)
  }
  for (const [i, [diameter, colour]] of ([[h.rim, t.bone], [h.rosette, t.edge], [h.cut, h.inside]] as const).entries()) {
    m.cylinder(t.x, lid + h.depth * (i + half), t.z, diameter, diameter, h.depth, h.sides, colour, root)
  }
  for (let k = 0; k < h.count; k++) {
    const theta = turn * k / h.count
    const inlay = m.box(t.x + Math.cos(theta) * h.iris, lid + h.depth, t.z + Math.sin(theta) * h.iris, h.mark, h.border, h.mark, t.inlay, root)
    inlay.rotation.y = -theta
  }
  for (let i = 0; i < notes.length; i++) {
    const z = t.z + s.first - s.step * i
    const length = s.start + s.taper * (notes.length - i)
    m.box(t.x, wire, z, length + length, s.gauge, s.gauge, i < half * notes.length ? s.bass : s.silver, root)
    for (const sign of across) {
      m.cylinder(t.x + sign * length, wire - s.height * half, z, s.pin, s.pin, s.height + s.pin, s.sides, t.bone, root)
    }
  }
}
