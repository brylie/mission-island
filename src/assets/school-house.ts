import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { joinery } from './geometry/starter-house'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import { bellSwing } from '../school-bell'
import { assembly } from './garden-room'
import { civic as c } from './geometry/civic'

const ends = [-1, 1]
const half = 0.5
const { belfry: b, gable: g } = c.school

function castBell(m: MeshFactory, root: TransformNode, drop: number) {
  m.cylinder(0, -drop * half, 0, b.ring, b.ring, drop, b.sides, c.ink, root)
  for (let i = 1; i < b.bell.length; i++) {
    const [high, upper] = b.bell[i - 1], [low, lower] = b.bell[i]
    m.cylinder(0, -drop - (high + low) * half, 0, upper / half, lower / half, low - high, b.sides, i === b.bell.length - 1 ? c.highlight : c.brass, root)
  }
  m.sphere(0, -drop - b.bell[b.bell.length - 1][0], 0, b.clapper, b.clapper, b.clapper, c.shadow, root)
}

// An open belfry. The perch remains on the original eave at the east corner.
export function schoolBell(m: MeshFactory, root: TransformNode, ridge: number) {
  const base = ridge + b.sill
  const head = base + b.rise
  m.box(0, base - b.skirt * half, 0, b.base, b.skirt, b.base, c.ivory, root)
  m.box(0, base, 0, b.ledge, b.cornice, b.ledge, c.red, root)
  for (const x of ends) for (const z of ends) {
    m.box(x * b.peg, base + b.rise * half, z * b.peg, b.column, b.rise, b.column, c.ivory, root)
    m.box(x * (b.peg - b.column), head - b.column, z * b.peg, b.bracket, b.arm, b.bracket, c.ivory, root).rotation.z = x * b.tilt
    m.box(x * b.peg, head - b.column, z * (b.peg - b.column), b.bracket, b.arm, b.bracket, c.ivory, root).rotation.x = -z * b.tilt
  }
  m.box(0, head, 0, b.ledge, b.cornice, b.ledge, c.ivory, root)
  // The bell turns on its headstock, so it stays out of the still batches. It
  // swings from side to side as seen from the court and the village.
  const pivot = assembly(m, 'School bell', (swinging) => castBell(m, swinging, b.hanger))
  const { x: east, z: north } = root.position
  pivot.position.set(east, head, north)
  const shoulder = head + b.shoulder
  m.cylinder(0, head + b.shoulder * half, 0, b.cap, b.cap / half, b.shoulder, b.sides, b.finish, root)
  m.cylinder(0, shoulder + b.taper * half, 0, b.ring, b.cap, b.taper, b.sides, b.finish, root)
  m.sphere(0, shoulder + b.taper, 0, b.spire, b.spire, b.spire, c.highlight, root)
  return (rungFor?: number) => void (pivot.rotation.z = bellSwing(rungFor))
}

// A paper kite stuck to the east window. The notch marks on the
// porch face get closer together near the top of the post.
function schoolDays(m: MeshFactory, root: TransformNode, front: number, lip: number) {
  const { marks: a, kite: k } = c.school
  const post = g.half - g.stripe
  const depth = lip + g.brow
  for (const sign of ends) {
    const width = g.brow + a.edge
    m.box(sign * post, a.boot * half, depth, width, a.boot, width, c.ink, root)
    m.box(sign * post, a.boot, depth, width + a.edge, a.ferrule, width + a.edge, c.brass, root)
  }
  for (const [i, [y, w, tilt]] of a.rows.entries()) {
    const x = post - (g.brow - w) * half
    const dye = a.paint[i % a.paint.length]
    m.box(x, y, depth - g.brow * half, w, a.brush, a.edge, dye, root, false).rotation.z = tilt
  }
  const z = front - k.facing
  m.box(k.x, k.y, z, k.w, k.rise, k.inset, c.red, root, false).rotation.z = k.turn
  for (let i = 1; i < k.tail.length; i++) {
    const [u, v] = k.tail[i - 1], [x, y] = k.tail[i]
    const strip = m.box(k.x + (u + x) * half, k.y - k.drop * half - (y + v) * half, z, Math.hypot(x - u, y - v), k.inset, k.inset, c.highlight, root, false)
    strip.rotation.z = Math.atan2(v - y, x - u)
  }
}

// A painted sunrise above the doors is visible through the gap in the houses.
export function sunrisePorch(m: MeshFactory, root: TransformNode, front: number) {
  const lip = front - g.projection
  schoolDays(m, root, front, lip)
  const y = g.foot, peak = y + g.height
  const pitch = Math.atan2(g.height, g.half)
  const span = Math.hypot(g.height, g.half)
  // The rakes end inside the wall, short of the classroom.
  const rakeEnd = front - g.projection - g.stripe * half
  const rakeDepth = front + g.bury - rakeEnd
  const face = m.surface('School sunrise', [-g.half, y, lip, g.half, y, lip, 0, peak, lip, -g.half, y, front, g.half, y, front, 0, peak, front], [...g.triangles], c.ink, root)
  m.shadows.addShadowCaster(face, false)
  for (const end of ends) {
    const rake = m.box(end * g.half * half, y + g.height * half, rakeEnd + rakeDepth * half, span + g.stripe, g.verge, rakeDepth, c.ivory, root)
    rake.rotation.z = -end * pitch
    const x = end * (g.half - g.stripe)
    m.box(x, y * half, lip + g.brow, g.brow, y, g.brow, c.ivory, root)
    for (const height of [g.brow, y - g.brow]) m.box(x, height, lip + g.brow, g.stripe, g.stripe, g.stripe, c.ochre, root)
  }
  m.box(0, y - g.verge * half, rakeEnd + rakeDepth * half, g.half / half, g.verge, rakeDepth, c.ochre, root)
  const sun = m.cylinder(0, y, lip - g.width, g.centre, g.centre, g.width, g.facets, c.ochre, root)
  sun.rotation.x = quarterTurnRadians
  for (let k = 0; k < g.rays; k++) {
    const angle = Math.PI * (k + 1) / (g.rays + 1)
    const x = g.radius * Math.cos(angle)
    const yRise = g.radius * Math.sin(angle)
    m.box(x, y + yRise, lip, g.span - g.radius, g.width, g.width, c.highlight, root).rotation.z = angle
  }
}

// Set the lettering into a narrow transom rather than losing the eaves
// behind a full-width panel. Keep its proportions as the camera moves.
export function civicName(m: MeshFactory, root: TransformNode, front: number, school: boolean) {
  const n = school ? c.school.name : c.clinic.name
  const tag = new DynamicTexture('Trade sign', { width: n.pixels[0], height: n.pixels[1] }, m.scene, true)
  const name = school ? joinery.placards.school : joinery.placards.clinic
  tag.drawText(name, null, n.baseline, n.font, n.ink, n.paint, true)
  const enamel = new StandardMaterial('Weather board', m.scene)
  enamel.diffuseTexture = tag
  enamel.specularColor.setAll(0)
  enamel.emissiveColor.setAll(n.letter)
  const x = n.width * half, y = n.height * half
  const z = front - n.depth - n.lip
  m.box(0, n.y, front - n.depth * half, n.width + n.rim, n.height + n.rim, n.depth, c.ivory, root)
  m.surface(name, [-x, n.y - y, z, x, n.y - y, z, x, n.y + y, z, -x, n.y + y, z], [...joinery.signIndices], enamel, root, [0, 0, 1, 0, 1, 1, 0, 1])
}

// Set the chalk hop in a strip of flags against the red school wall.
// Street-facing -Z. Stop short of the asphalt and turn the last chalk
// squares towards the gate, clear of the post pocket on the west.
export function schoolFlags(m: MeshFactory, root: TransformNode, front: number) {
  const f = c.school.forecourt
  const w = (f.right - f.left) / f.run
  for (let i = 0; i < f.run; i++) {
    const x = f.left + w * (i + half)
    const dye = m.paintSurface('stone', f.pavers[i % f.pavers.length])
    m.box(x, f.y - f.thickness * half, front - f.depth * half, w - f.gap, f.thickness, f.depth, dye, root)
  }
  for (const [i, [x, d]] of f.hop.entries()) {
    const hue = f.chalk[i % f.chalk.length]
    for (const sign of ends) {
      const offset = sign * f.size * half
      m.box(x + offset, f.y + f.height * half, front - d, f.lip, f.height, f.size * f.broken, hue, root, false)
      m.box(x, f.y + f.height * half, front - d + offset, f.size * f.broken, f.height, f.lip, hue, root, false)
    }
  }
}
