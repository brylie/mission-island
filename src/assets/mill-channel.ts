import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { rillShader } from './effects/rill'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { mossBank, waterLead as w } from './geometry/moss-bank'
import { assembly } from './garden-room'
import type { MeshFactory } from '../island-meshes'
import { distance, type Point } from '../world'
import { groundHeight } from '../terrain'

const half = 0.5
const across = [-1, 1]
const { glass, plank, overlap, mouth, water, sides } = w
const corners = [...glass.corners]
const ends = [0, 1]
type Seat = Point & { y: number }
export const above = (at: Point, up: number) => ({ ...at, y: groundHeight(at) + up })
const blend = (from: number, to: number, t: number) => from + (to - from) * t
function between(a: Seat, b: Seat, t: number) {
  return { x: blend(a.x, b.x, t), y: blend(a.y, b.y, t), z: blend(a.z, b.z, t) }
}

function zinc(m: MeshFactory, root: TransformNode) {
  m.box(0, -plank * half, 0, mouth, plank, 1, m.paintSurface('wood', w.pine), root)
  const offset = (mouth + plank) * half
  for (const sign of across) {
    m.box(sign * offset, sides * half, 0, plank, sides + plank, 1, m.paintSurface('wood', w.weather), root)
    m.box(sign * offset, sides, 0, plank, water, 1, w.line, root)
  }
  for (const end of ends) {
    const z = end ? half - overlap : overlap - half
    m.box(0, -plank, z, mouth + plank + plank, water, overlap, w.iron, root)
    for (const sign of across)
      m.box(sign * (offset + plank * half), sides * half, z, water, sides + plank + plank, overlap, w.iron, root)
  }
}

function ribbon(m: MeshFactory, node: TransformNode, ink: ShaderMaterial, kind: number, width: number, long: number, drop = false) {
  const edge = width * half, v = long * half
  const p = drop
    ? [-edge, v, 0, edge, v, 0, edge, -v, 0, -edge, -v, 0]
    : [-edge, 0, -v, edge, 0, -v, edge, 0, v, -edge, 0, v]
  const u = kind + kind, r = u + 1
  const strip = m.surface('Moving silver', p, corners, ink, node, [u, 0, r, 0, r, 1, u, 1])
  strip.receiveShadows = false
  return strip
}

function plankRun(m: MeshFactory, island: TransformNode, ink: ShaderMaterial, kind: number) {
  const parent = assembly(m, 'Split cedar gutter', (root) => zinc(m, root))
  parent.parent = island
  const shine = ribbon(m, parent, ink, kind, mouth, 1)
  return (a: Seat, b: Seat, wet: boolean) => {
    const d = distance(a, b)
    const middle = between(a, b, half)
    parent.position.set(middle.x, middle.y, middle.z)
    parent.scaling.z = Math.hypot(d, b.y - a.y)
    parent.rotation.set(Math.atan2(a.y - b.y, d), Math.atan2(b.x - a.x, b.z - a.z), 0)
    shine.position.y = wet ? water : w.path.gum
  }
}

function spill(m: MeshFactory, island: TransformNode, ink: ShaderMaterial) {
  const root = new TransformNode('Run over the lip', m.scene)
  root.parent = island
  const jet = (rotation: number) => {
    const line = ribbon(m, root, ink, glass.jet, glass.breadth, 1, true)
    line.rotation.y = rotation
  }
  jet(0)
  jet(Math.PI * half)
  const rings = ribbon(m, root, ink, glass.rings, glass.span, glass.span)
  rings.position.y = -half
  const beads = Array.from({ length: glass.count }, () => m.sphere(0, 0, 0, glass.size, glass.size, glass.size, w.rim, root, false, glass.folds))
  return (at: Seat, level: number, live: boolean, t: number) => {
    root.setEnabled(live)
    if (!live) return
    const length = at.y - level + water
    root.position.set(at.x, level + length * half, at.z)
    root.scaling.y = length
    for (const [i, bead] of beads.entries()) {
      const along = (i / glass.count + t * (glass.speed + i * glass.stagger)) % 1
      const angle = i * glass.roll + Math.floor(i / glass.count + t * (glass.speed + i * glass.stagger))
      const height = glass.height * along * (1 - along)
      const offset = glass.width * along
      bead.position.set(Math.sin(angle) * offset, -half + height / length, Math.cos(angle) * offset)
      bead.scaling.setAll(glass.size * (1 - along))
      bead.scaling.y /= length
    }
  }
}

export function feeders(m: MeshFactory, island: TransformNode) {
  const ink = new ShaderMaterial('Spring water', m.scene, rillShader, {
    attributes: ['position', 'uv'],
    uniforms: ['worldViewProjection', 'clock', 'light', 'damp'],
    needAlphaBlending: true,
  })
  ink.backFaceCulling = false
  ink.disableDepthWrite = true
  island.onDisposeObservable.addOnce(() => ink.dispose())
  const from = above(mossBank.head, w.source)
  const [a, b] = mossBank.runs.map(({ joint, foot }) => ({
    lip: above(joint, w.lip),
    basin: above(joint, w.basin),
    end: above(foot, w.foot),
  }))
  const top = plankRun(m, island, ink, 0), low = plankRun(m, island, ink, 1)
  const lip = spill(m, island, ink), spring = spill(m, island, ink)
  return (source: number, slide: number, linked: boolean, t: number, light: number, damp: number) => {
    ink.setFloat('clock', t).setFloat('light', light).setFloat('damp', linked ? glass.flowing : damp)
    const to = between(a.lip, b.lip, source)
    const basin = between(a.basin, b.basin, slide)
    const foot = between(a.end, b.end, slide)
    top(from, to, true)
    low(basin, foot, linked)
    lip(to, linked ? basin.y + water + w.path.gum : groundHeight(to) + glass.pad, true, t)
    spring(foot, groundHeight(foot) + glass.pad + w.carpet.min, linked, t)
  }
}
