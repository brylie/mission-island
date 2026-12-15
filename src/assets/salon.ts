import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import { hairColors, type CrewAppearance } from '../crew-appearance'
import { opticalDefaults } from '../frames'
import type { createCrewHead } from './crew-head'
import { crewHeadFit } from './geometry/crew-face'
import { salon as s } from './geometry/salon'
import { sweptDetail, type SweepPoint } from './crew-shapes'
import { headSection } from './crew-scalp'

type Head = ReturnType<typeof createCrewHead>
const noseHeightRatio = 0.83
const front = [0, 0, 1] as const
const up = [0, 1, 0] as const
const across = [1, 0, 0] as const
const tau = Math.PI * s.turn

function spectacles(m: MeshFactory, parent: TransformNode, a: CrewAppearance) {
  const g = new TransformNode('Optician', m.scene)
  g.parent = parent
  const { glasses, span, bridge, gauge, enamel, lens } = { ...opticalDefaults, ...a }
  const radius = s.gauge[gauge], color = s.enamel[enamel], y = s.cy + s.bridge[bridge]
  const mono = glasses === 'mono'
  const width = mono ? s.rx : s.span[span]
  const power = glasses === 'square' ? s.square : 1
  const arc = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), power)
  for (const side of mono ? [1] : [-1, 1]) {
    const path: SweepPoint[] = [], points: number[] = [], triangles: number[] = []
    for (let i = 0; i <= s.ring; i++) {
      const angle = tau * i / s.ring, u = arc(Math.cos(angle)), v = arc(Math.sin(angle))
      const x = width * u, tip = glasses === 'wing' ? s.wings * Math.max(0, u) * Math.max(0, u) : 0
      const px = side * (s.cx + x), py = y + v * (mono ? s.drop : s.ry) + tip, pz = s.z - x * s.slope
      path.push([px, py, pz, radius, radius])
      if (i === s.ring) continue
      points.push(px, py, pz)
      if (i > 1)triangles.push(0, i - 1, i, 0, i, i - 1)
    }
    sweptDetail(m, g, 'Enamel rim', color, path, front, s.sides)
    if (lens !== 'clear')m.surface('Sun glass', points, triangles, s.tint[lens], g)
    const [x0, y0, z0] = path[0]
    m.sphere(x0, y0, z0 + radius, s.pin, s.pin, s.pin, s.glint, g, false, s.sides)
    if (!mono) sweptDetail(m, g, 'Swept temple', color, [[x0, y0, z0, radius, radius], ...s.bow.map(([x, dy, z, w, d]): SweepPoint => [x * side, y + dy, z, w, d])], up, s.sides)
  }
  if (!mono) {
    const x = s.cx - width, z = s.z + width * s.slope
    sweptDetail(m, g, 'Saddle bridge', color, [[-x, y, z, radius, radius], [0, y + s.arch, s.saddle, radius, radius], [x, y, z, radius, radius]], front, s.sides)
  }
  for (const mesh of g.getChildMeshes()) mesh.receiveShadows = false
  return g
}

function locks(m: MeshFactory, parent: TransformNode, style: CrewAppearance['hair'], color: string) {
  const moving: TransformNode[] = []
  if (style === 'waves') {
    sweptDetail(m, parent, 'Side part', color, s.part, front)
    const nape = new TransformNode('Windblown ends', m.scene)
    nape.parent = parent
    sweptDetail(m, nape, 'Back waves', color, s.fall, front)
    for (const sign of [-1, 1])sweptDetail(m, nape, 'Soft fringe', color, s.waves.map(([x, y, z, w, d]) => [sign * x, y, z, w, d]), front)
    return [nape]
  }
  if (style !== 'plaits' && style !== 'tail' && style !== 'puff') return moving
  const shadow = m.paint(Color3.FromHexString(color).scale(s.shade).toHexString())
  for (const side of style === 'tail' ? [1] : [-1, 1]) {
    const root = new TransformNode('Nape', m.scene)
    root.parent = parent
    root.position.set(...s.roots[style] as [number, number, number])
    root.position.x *= side
    moving.push(root)
    if (style === 'puff') {
      for (let i = 0; i < s.fluff; i++) {
        const angle = i * tau / s.fluff
        const curl = m.sphere(s.puff * Math.cos(angle), s.puff * Math.sin(angle), s.tuft * Math.cos(angle * s.turn), s.puffSize, s.puffSize, s.puffSize, color, root, true, s.fluff)
        if (i % s.turn)curl.material = shadow
      }
      m.sphere(0, 0, 0, s.puffSize, s.puffSize, s.puffSize, color, root)
    }
    else if (style === 'plaits') {
      for (const strand of [-1, 1]) {
        const braid = sweptDetail(m, root, 'Interlaced locks', color, s.plait.map(([x, y, z, w, d], i) => [side * x + strand * s.tuft * Math.sin(i) * w / s.rx, y, z + strand * s.tuft * Math.cos(i) * w / s.rx, w * s.spec, d * s.spec]), front)
        if (strand === 1)braid.material = shadow
      }
      m.sphere(...s.tie, s.glint, root)
    }
    else sweptDetail(m, root, 'Ponytail', color, s.tail, across)
  }
  return moving
}

function whiskers(m: MeshFactory, root: TransformNode, style: CrewAppearance['whiskers'], color: string) {
  if (!style || style === 'none') return
  const line = (side: number, profile: typeof s.beard | typeof s.whisker, factor = 1) => profile.map(([x, y, w, d]): SweepPoint => {
    const row = headSection(y)
    const z = row.center + row.depth * Math.sqrt(Math.max(0, 1 - (x / row.width) ** s.turn)) + s.depth
    return [side * x, y, z, w * factor, d * factor]
  })
  if (style !== 'shadow')sweptDetail(m, root, 'Handlebar', color, [...line(-1, s.whisker).reverse(), ...line(1, s.whisker)], front)
  if (style !== 'tache') {
    const depth = style === 'shadow' ? s.shadow : 1
    sweptDetail(m, root, 'Jawline', color, [...line(-1, s.beard, depth).reverse(), ...line(1, s.beard, depth).slice(1)], front)
  }
}

export function fittingsFor(m: MeshFactory, head: Head, body: TransformNode) {
  let details: TransformNode | undefined, frames: TransformNode | undefined, moving: TransformNode[] = []
  function fit(a: CrewAppearance) {
    for (const mesh of details?.getChildMeshes() ?? [])m.shadows.removeShadowCaster(mesh, false)
    details?.dispose()
    frames = undefined
    const root = details = new TransformNode('Personal details', m.scene)
    root.parent = head.pivot
    const [x, y, z] = crewHeadFit.scale, [w, h] = s.face[a.face ?? 'oval']
    const width = s.build[a.build ?? 'medium']
    // Grow around the hip joint. Keep the legs, ground plane and face proportions independent.
    const height = s.stature[a.stature ?? 'medium']
    const depth = s.chest[a.build ?? 'medium']
    body.scaling.set(width, height, depth)
    head.pivot.scaling.set(x * w / width, y * h / height, z / depth)
    for (const eye of head.eyes)eye.iris.material = m.paint(s.iris[a.iris ?? 'brown'])
    for (const [i, ear] of head.ears.entries()) {
      const scale = s.ear[a.ears ?? 'regular']
      ear.scaling.setAll(scale)
      ear.position.set((i ? 1 : -1) * s.earAnchor[0] * (1 - scale), s.earAnchor[1] * (1 - scale), 0)
    }
    const [nx, ny, nz] = s.nose[a.nose ?? 'round']
    head.nose.scaling.set(nx, ny * noseHeightRatio, nz)
    head.smile.scaling.x = a.mouth === 'quiet' ? s.quiet : 1
    head.smile.position.z = a.mouth === 'quiet' ? s.mouthZ : 0
    const shade = hairColors[a.hairColor ?? 'chestnut']
    moving = locks(m, root, a.hair, shade)
    whiskers(m, root, a.whiskers, shade)
    if (a.glasses && a.glasses !== 'none')frames = spectacles(m, root, a)
  }
  function air(time: number, motion: number, wet: number) {
    for (const [i, lock] of moving.entries()) {
      const sway = (s.hang + s.swing * motion) * (1 - wet * s.damp)
      lock.rotation.x = sway * Math.sin(time * s.flutter + i)
      lock.rotation.z = sway * Math.cos(time * s.rhythm + i)
    }
  }
  return { fit, air, hide: (masked: boolean) => frames?.setEnabled(!masked) }
}
