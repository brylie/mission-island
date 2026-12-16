import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { bloomAt } from '../walks'
import { walks } from './geometry/curiosity'
import { garden as g } from './geometry/moon-bed'
import { half, turn, type Kit, type Move, type Props, type Vec3 } from './walk-kit'

const [, centre] = walks.garden.spot

function china({ ink, ground, group }: Kit) {
  const y = ground(0, centre)
  ink.rod(g.foot.map(([dy, r]) => [0, y + dy, centre, r]), g.pot, g.source)
  // Use one glazed batch so the cup and fragments still catch a little
  // light when the garden opens in the long shadow of the hill.
  const porcelain = group()
  porcelain.ring([0, y + g.height, centre], g.edge, g.bead, g.glaze, true)
  porcelain.pad([0, y + g.height, centre], g.pool, g.water)
  porcelain.ring([0, y + g.height + g.ring, centre], g.edge - g.inset, g.seam, g.glint, true)
  for (let i = 0; i < g.sherds; i++) {
    const a = i * turn / g.sherds
    porcelain.pad([Math.cos(a) * g.edge, y + g.height - g.ring, centre + Math.sin(a) * g.edge], g.jewel, i % g.rays ? g.tile : g.rim, a + Math.PI * half)
  }
  const [x, dy, z] = g.china
  const base = y + g.height + dy
  porcelain.rod([[x, base, z, g.handle], [x, base + g.angle, z, g.crescent], [x, base + g.depth, z, g.plate]], g.tile, g.glaze)
  porcelain.ring([x, base + g.depth, z], g.plate, g.thread, g.rim, true)
  porcelain.ring([x, base + g.crescent, z], g.crescent, g.seam, g.rim, true)
  porcelain.ring([x + g.handleX, base + g.crescent, z], g.handle, g.thread, g.glaze)
  porcelain.pad([x, base + g.depth, z], [g.inset, g.seam, g.inset], g.tea)
  for (let i = 0; i < g.rays; i++) {
    const a = turn * i / g.rays
    porcelain.pad([x + g.crescent * Math.cos(a), base + g.handle, z + g.crescent * Math.sin(a)], g.speck, g.rim)
  }
  const [, dy2, dz] = g.lantern
  const moon: Array<[number, number, number, number]> = []
  for (let i = 0; i <= g.tips; i++) {
    const t = i / g.tips, a = (t - half) * turn * g.dew
    moon.push([-g.size * Math.cos(a), y + dy2 + g.size + g.size * Math.sin(a), dz, g.horn + g.thick * Math.sin(t * Math.PI)])
  }
  porcelain.rod(moon, g.gold, g.top)
  porcelain.build('Ines’s china and the garden moon', false, true)
  ink.line([0, y + g.height, dz], [0, y + dy2 + g.ring, dz], g.ring, g.source)
}

function heads({ ink, random, ground, group }: Kit) {
  const eyes = group()
  const blooms: Vec3[] = []
  for (let i = 0; i < g.curb; i++) {
    const a = g.start + i / (g.curb - 1) * (turn - g.start - g.start)
    const r = g.outer + (random() - half) * g.spread
    const x = r * Math.sin(a), z = centre - r * Math.cos(a)
    ink.pad([x, ground(x, z), z], g.rock, g.tones[i % g.tones.length], a)
  }
  for (let i = 0; i < g.beds; i++) {
    const a = g.start + i / (g.beds - 1) * (turn - g.start - g.start)
    const r = g.inner + (g.outer - g.inner) * (g.cut + random() * half)
    const u = Math.sin(a) * r, v = centre - Math.cos(a) * r
    for (let j = 0; j < g.arms; j++) {
      const t = turn * (j + random() * half) / g.arms, x = u + g.spread * Math.cos(t), z = v + g.spread * Math.sin(t)
      const y = ground(x, z), h = g.heightMin + random() * g.heightMax
      const top: Vec3 = [x + Math.sin(t) * g.lean, y + h, z + Math.cos(t) * g.lean]
      ink.rod([[x, y - g.bead, z, g.slip], [x, y + h * half, z, g.spine], [...top, g.spine]], g.stem)
      for (let k = 0; k < g.fans; k++) {
        const a = random() * turn
        const rise = k * h * g.angle
        const dx = Math.cos(a) * g.lean, dz = Math.sin(a) * g.lean
        ink.pad([x + dx, y + g.angle + rise, z + dz], g.leaf, g.leaves[k % g.leaves.length], a)
      }
      eyes.pad([top[0], top[1] + g.point, top[2]], g.core, g.pollen)
      blooms.push(top)
    }
  }
  eyes.build('Warm centres', false, true)
  return blooms
}

function petals(p: Props, blooms: Vec3[], open: boolean) {
  const r = open ? g.open : g.bud
  for (const [x, y, z] of blooms) {
    const origin: Vec3 = [x, y, z]
    for (let j = 0; j < g.rays; j++) {
      const a = j * turn / g.rays + z, dx = Math.cos(a), dz = Math.sin(a)
      const lip = (side: number): Vec3 => [x + (dx * g.shoulder + side * dz * g.width) * r, y + (open ? g.horizontal : g.rise), z + (dz * g.shoulder - side * dx * g.width) * r]
      const tip: Vec3 = [x + dx * (open ? r : g.slit), y + (open ? g.bead : g.bloom), z + dz * (open ? r : g.slit)]
      const colour = g.ivory[j % g.ivory.length]
      p.face(origin, lip(-1), tip, lip(1), colour)
      p.face(origin, lip(1), tip, lip(-1), g.petal)
    }
  }
}

// The same corollas fold into buds. Only update a single shared vertex buffer
// during twilight, and leave the rest of the garden in the static batch.
function flowers(kit: Kit) {
  const blooms = heads(kit), bud = kit.group(), open = kit.group()
  petals(bud, blooms, false)
  petals(open, blooms, true)
  const shape = bud.build('Folded petals', false)
  const blossom = open.build('Evening primroses', false, true)
  const start = shape.getVerticesData(VertexBuffer.PositionKind)!
  const end = blossom.getVerticesData(VertexBuffer.PositionKind)!
  shape.dispose()
  const at = new Float32Array(end.length), normals = new Float32Array(end.length)
  const indices = blossom.getIndices()!
  blossom.setVerticesData(VertexBuffer.PositionKind, at, true)
  blossom.setVerticesData(VertexBuffer.NormalKind, normals, true)
  let previous = -1
  return (amount: number) => {
    if (previous === amount || (amount > 0 && amount < 1 && Math.abs(amount - previous) < g.step)) return
    for (let i = 0; i < end.length; i++) at[i] = start[i] + (end[i] - start[i]) * amount
    VertexData.ComputeNormals(at, indices, normals)
    blossom.updateVerticesData(VertexBuffer.PositionKind, at, true)
    blossom.updateVerticesData(VertexBuffer.NormalKind, normals)
    // Refitting the local bounds invalidates the world bounds even though
    // the garden's parent is stationary. Keep them at the actual clearing.
    blossom.computeWorldMatrix(true)
    previous = amount
  }
}

export function moonGarden(kit: Kit): Move {
  china(kit)
  const fold = flowers(kit)
  const lights = Array.from({ length: g.fireflies }, () => {
    const tiny = kit.group()
    tiny.pad([0, 0, 0], g.speck, g.colour)
    return tiny.build('A wink among the leaves', false, true)
  })
  return ({ time, hour, rain }) => {
    const amount = bloomAt(hour)
    fold(amount)
    for (const [i, fleck] of lights.entries()) {
      const t = time * g.flight + i * g.flicker
      const flash = Math.sin(t * g.flicker) - g.dew - rain
      fleck.setEnabled(flash > 0 && amount > g.haze)
      if (!fleck.isEnabled()) continue
      fleck.scaling.setAll(Math.min(1, flash / g.obscured))
      fleck.position.set(Math.sin(t) * (g.outer - g.excursion), g.inner + g.excursion * Math.cos(t * g.fast), centre + Math.cos(t * g.slow) * g.inner)
    }
  }
}
