import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { sails } from '../sailbloom'
import { coastalProfile } from './coastal-profiles'
import { assembly } from './garden-room'
import { homeware as h } from './geometry/yard-ware'
import { paper as p } from './geometry/sailbloom'
import { paintedStock } from './painted-stock'

const full = Math.PI + Math.PI
const half = 0.5
const height = p.stalk[2]

// Pigment follows the curve of each blade. A pale seam above, a warm
// shaded base underneath. All the colours still batch as one material.
function blade(m: MeshFactory, group: TransformNode, colour: string, rows: typeof p.leaf | typeof p.fan | typeof p.star) {
  const shape = coastalProfile(m, group, 'Fold', '#ffffff', rows, p.sides)
  const { r, g, b } = Color3.FromHexString(colour)
  const tints: number[] = []
  for (let j = 0; j < rows.length; j++) {
    const tip = j / (rows.length - 1)
    for (let i = 0; i < p.sides; i++) {
      const up = Math.sin(i * full / p.sides)
      const wash = p.shadow + (1 - p.shadow) * tip
      const vein = up === 1 ? p.marrow * (1 - tip) : 0
      tints.push(r * wash + vein + p.russet * tip, g * wash + vein, b * wash + vein * half, 1)
    }
  }
  shape.setVerticesData(VertexBuffer.ColorKind, tints)
  return shape
}

function bloom(m: MeshFactory, id: number, position: typeof p.faces[number]) {
  const sail = sails[id]
  const [ink, paper, shade] = p.paints[sail.tint]
  const [x, z, scale, facing] = position
  const stalk = assembly(m, 'Folded leaves', (group) => {
    m.cylinder(0, height * half, 0, ...p.stalk, p.sides, p.blade[0], group)
    for (let i = 0; i < p.sprays; i++) {
      const leaf = blade(m, group, p.blade[i % p.blade.length], p.leaf)
      leaf.rotation.y = p.spiral * i
      leaf.rotation.z = Math.cos(facing + i) * p.ripple
      leaf.scaling.setAll(1 + Math.cos(i * p.spiral) * p.ripple)
      leaf.position.y = i * p.space
    }
    paintedStock(group, m.paint('#fffffd'))
  })
  stalk.position.set(x, h.lathe.soil, z)
  stalk.rotation.y = facing
  const dye = m.paint(sail.light ? '#fffff4' : '#fffffd')
  const face = assembly(m, sail.name, (group) => {
    const n = p.shells[sail.cut]
    for (const layer of [1, p.inner]) {
      for (let i = 0; i < n; i++) {
        const part = blade(m, group, layer === 1 ? ink : paper, sail.cut ? p.star : p.fan)
        part.rotation.y = full * (i + (layer === 1 ? 0 : half)) / n
        const variation = Math.sin(i * p.spiral + facing)
        part.rotation.z = p.twist * variation
        part.scaling.set(layer, layer === 1 ? 1 : p.cup, layer * (1 + p.beat * variation))
      }
    }
    for (let i = 0; i < p.flecks; i++) {
      const turn = full * i / p.flecks
      m.sphere(p.fleckRadius * Math.sin(turn), p.fleckHeight, p.fleckRadius * Math.cos(turn), ...p.glint, shade, group)
    }
    paintedStock(group, dye)
  })
  face.parent = stalk
  face.position.y = height
  const heart = m.sphere(0, p.fleckHeight, 0, ...p.belly, p.eye[sail.light], face, false)
  const day = m.paint(p.eye[sail.light])
  const glow = m.paint(p.rim, true)
  function tick(time: number, dark: number, growth: number) {
    stalk.scaling.setAll(scale * (p.young + (1 - p.young) * growth))
    if (sail.light) dye.emissiveColor.setAll(dark * p.afterglow)
    const awake = sail.light ? dark : 1 - dark
    const ready = Math.max(0, (growth - p.bud) / (1 - p.bud))
    const open = ready * (p.folded + (1 - p.folded) * awake)
    const span = p.young + (1 - p.young) * open
    const flutter = Math.sin(ready * full) * p.ripple
    face.rotation.z = flutter + Math.sin(time + facing) * p.beat
    face.scaling.set(span, 1 - flutter, span)
    face.rotation.x = -p.angle * open + p.sway * Math.sin(facing + time * p.period)
    heart.material = sail.light && dark > p.glow && ready ? glow : day
  }
  return { stalk, tick }
}

export function sailFlowers(m: MeshFactory, root: TransformNode, left: number, right: number, show: number) {
  const plants = [left, right, show].map((id, i) => bloom(m, id, p.faces[i]))
  for (const plant of plants) plant.stalk.parent = root
  return (time: number, dark: number, progress: number) => {
    for (const plant of plants) plant.tick(time, dark, plant === plants.at(-1) ? progress : 1)
  }
}
