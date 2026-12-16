import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { trunkMaterial } from './trees/crown-light'
import { treeSpecies } from './trees/tree-catalog'
import { wrapBark } from './trees/tree-geometry'
import { tint } from './trees/tree-kit'
import { addTube, emptyMesh, facet } from './trees/tree-mesh'
import { gustAt } from '../wind'
import { wishing as w, forestPatina as c } from './geometry/bough-house'
import { buildTreeTemplate } from './trees/tree-template'
import { half, turn, type Kit, type Move, type Props, type Vec3 } from './walk-kit'

type Keepsake = typeof w.strings[number][4]

export function alder({ m, root }: Kit, tree: { seed: number, girth: number, height: number }, at: Vec3) {
  const live = buildTreeTemplate(m, { species: 'alder', tier: 'near', age: 'old', seed: tree.seed, exposure: 'sheltered' })
  live.root.parent = root
  live.root.position.set(...at)
  live.root.scaling.set(tree.girth, tree.height, tree.girth)
  for (const part of live.parts) m.shadows.addShadowCaster(part, false)
}

function face(p: Props, x: number, y: number, z: number) {
  p.box([x, y, z], w.strap, c.cleft)
  p.pad([x, y, z - w.thick], w.disc, c.brass)
  p.pad([x, y, z - w.row], w.face, c.ivory)
  const front = z - w.loop
  p.ring([x, y, front], w.hoop, w.line, c.ochre)
  for (const [a, b] of w.hands) p.line([x, y, front], [x + a, y + b, front], w.line, c.iron)
  for (const [a, b, d, e] of w.scratches) p.line([x + a, y + b, front], [x + d, y + e, front], w.wire, c.rope)
}

function charm(p: Props, x: number, y: number, z: number, kind: Keepsake, tint: string) {
  const at: Vec3 = [x, y, z]
  switch (kind) {
    case 'watch': return face(p, x, y - w.hoop, z)
    case 'loop':
      p.ring([x, y - w.hoop, z], w.hoop, w.thick, tint)
      p.ring([x + w.row, y - w.hoop, z - w.row], w.hoop * w.band, w.line, c.ochre)
      break
    case 'glass':
    case 'bell': {
      const curve = kind === 'glass' ? w.lozenge : w.flare
      p.rod(curve.map(([r, h]) => [x, y - h, z, r]), tint, kind === 'glass' ? c.ivory : c.brass)
      if (kind === 'bell') p.pad([x, y - w.tail, z], w.bauble, c.iron)
      break
    }
    case 'beads':
      for (let k = 0; k < w.count; k++) {
        const a = turn * k / w.count
        p.pad([x + Math.sin(a) * w.length, y + (Math.cos(a) - 1) * w.tail, z], w.bauble, k % w.tufts ? tint : c.ivory)
      }
      break
    case 'pennant': {
      const [width, h, d] = w.flags
      p.beam(at, [x, y - h, z + w.glint], width, d, tint)
      p.box([x, y - h + w.seam, z + w.glint], [width, w.glint, d + w.line], c.ivory)
      p.pad([x, y, z], w.bauble, c.ochre)
    }
  }
}

function forks({ m, root }: Kit) {
  const mesh = emptyMesh()
  const colour = tint('bark', treeSpecies.alder.bark.lower)
  const sides = 9
  for (const b of w.crook) {
    addTube(mesh, b.map(([x, y, z, radius]) => ({ point: [x, y, z], radius })), {
      sides,
      color: () => colour,
      sleeve: true,
    })
  }
  const bark = facet(mesh)
  wrapBark(bark, 'alder', w.seed)
  const arms = m.surface('Low forks', bark.positions, bark.indices, trunkMaterial(m.scene), root, bark.uvs, bark.normals)
  arms.setVerticesData(VertexBuffer.ColorKind, bark.colors)
  m.shadows.addShadowCaster(arms, false)
}

function limb({ random, ink, ground }: Kit) {
  const phase = random()
  for (let i = 0; i < w.roots; i++) {
    const t = phase + turn * i / w.roots
    const a = Math.sin(t), b = Math.cos(t), r = w.spread + random() * w.arc
    ink.rod([[0, w.step, 0, w.root], [a * w.step, w.root, b * w.step, w.root], [a, w.branch, b, w.pear], [a * r, ground(a * r, b * r) - w.thick, b * r, w.branch]], c.bark, c.cleft)
  }
  for (const [x, y, z] of w.crown) {
    for (let k = 0; k < w.tufts; k++) {
      const dx = (random() - half) * w.step, dz = (random() - half) * w.step
      ink.line([x, y, z], [x + dx, y + w.pear, z + dz], w.branch, c.bark, w.wire)
      for (let j = 0; j < w.leaves; j++) {
        const t = turn * random()
        const ox = Math.cos(t) * random() * w.wisp, oz = Math.sin(t) * random() * w.wisp
        ink.pad([x + dx + ox, y + w.pear + random() * w.pear, z + dz + oz], w.leaf, c.lichen[j % c.lichen.length], t)
      }
    }
  }
  for (let i = 0; i < w.brush; i++) {
    const t = turn * random(), r = w.step + random() * w.spread
    const x = r * Math.cos(t), z = r * Math.sin(t)
    ink.pad([x, ground(x, z), z], w.moss, c.lichen[i % c.lichen.length], t)
  }
}

export function wishingTree(kit: Kit): Move {
  alder(kit, w, [0, 0, 0])
  forks(kit)
  limb(kit)
  const knots = kit.group()
  const gifts = [kit.group(), kit.group()]
  let seat = 0
  for (const [x, y, z, length, kind, tint] of w.strings) {
    const p = kind === 'pennant' ? gifts[seat++] : knots
    p.line([x, y, z], [x, y - length, z], w.line, c.line)
    p.pad([x, y - length, z], w.knot, tint)
    charm(p, x, y - length, z, kind, tint)
  }
  const cords = knots.build('The stopped watch and a dozen wishes')
  const flags = gifts.map((g) => g.build('Our wish'))
  return ({ time, rain, notes }) => {
    const sway = Math.sin(time * w.band) * gustAt(time, rain)
    cords.rotation.y = w.spin * sway
    flags.forEach((f, index) => {
      f.setEnabled(notes?.ribbons.includes(index) ?? false)
      f.rotation.y = w.spin * sway
    })
  }
}
