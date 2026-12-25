import { crewLamp, type LampGuest } from './room-lamp'
import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { createSurfaceMaterial } from '../materials'
import type { Snapshot } from '../protocol'
import { groundHeight } from '../terrain'
import { millDoor } from '../mill-hall'
import { underSupperLamp } from '../lamp-roofs'
import { nightLighting } from '../weather'
import { distance, type Point } from '../world'
import { assembly } from './garden-room'
import { lanternWater } from './geometry/lantern-site'
import { loftLook } from './geometry/boat-loft'
import { mill as f } from './geometry/old-mill'
import { soundboard } from './soundboard'
import { supper } from './supper'
import { grainFloor } from './mill-floor'
import { paintedStock } from './painted-stock'
import { banner } from './mill-banner'
import { fittings } from './mill-fittings'
import { millGathering } from './mill-gathering'
import { millLight } from './effects/mill-light'

const { hall } = lanternWater
const { heights: h, bay: b, window: w, roof: r, fixtures: a, light: l, spill: s } = f
const sides = [-1, 1]
const half = 0.5
const across = 2
const span = hall.w * half, end = hall.d * half
const front = -end, eaves = h.eaves, sill = h.threshold

function frame(m: MeshFactory, root: TransformNode) {
  const ash = m.paintSurface('stone', f.ashlar)
  const oak = m.paintSurface('wood', f.oak)
  const timber = m.paintSurface('wood', f.beams)
  const width = hall.w / b.boards
  const sideWidth = hall.d / b.boards
  const timberFaces = f.siding.map((tint) => createSurfaceMaterial(m.scene, 'wood', tint, f.lining))
  const tone = (i: number) => timberFaces[Math.floor(i * Math.PI) % timberFaces.length]
  grainFloor(m, root)
  const deck = f.deck
  for (let i = 0; i < deck.n; i++) {
    m.box(0, sill - deck.apron * half, front - deck.d / deck.n * (i + half), deck.w, deck.apron, deck.plank, oak, root)
  }
  for (let i = 0; i < b.boards; i++) {
    const x = width * (i + half) - span
    const z = sideWidth * (i + half) - end
    const rise = Math.abs(x) < b.shoulder
      ? h.ridge - Math.abs(x) / b.shoulder * (h.ridge - h.elbow)
      : eaves + (span - Math.abs(x)) / (span - b.shoulder) * (h.elbow - eaves)
    const door = Math.abs(x) < b.door ? b.rail : 0
    const edge = Math.abs(Math.abs(x) - w.x)
    if (edge < (w.w + width) * half) {
      const head = w.y + w.h * half, foot = w.y - w.h * half
      m.box(x, foot * half, front, width, foot, b.frame, tone(i), root)
      m.box(x, (rise + head) * half, front, width, rise - head, b.frame, tone(i), root)
      // The boards at the reveals are ripped to fit around the opening.
      const strip = edge + (width - w.w) * half
      if (strip > 0) {
        const side = Math.sign(x - Math.sign(x) * w.x)
        m.box(x + side * (width - strip) * half, w.y, front, strip, w.h, b.frame, tone(i), root)
      }
    }
    else m.box(x, (door + rise) * half, front, width, rise - door, b.frame, tone(i), root)
    m.box(x, rise * half, end, width, rise, b.frame, tone(i), root)
    for (const sign of sides) {
      m.box(sign * span, eaves * half, z, b.thickness, eaves, sideWidth, tone(i), root)
      m.box(sign * (span + b.reveal), eaves * half, z, b.stave, eaves, b.stave, timber, root)
    }
  }
  for (const side of sides) {
    const x = side * span
    m.box(x, 0, 0, b.scarf, h.base * across, hall.d, ash, root)
    m.box(x, h.girt, 0, b.post, b.post, hall.d, timber, root)
    m.box(side * (span + b.door) * half, 0, front, span - b.door, h.base * across, b.scarf, ash, root)
    for (const z of a.ends) {
      m.box(side * (span - b.thickness), eaves * half, z, b.post, eaves, b.post, timber, root)
      const run = span - b.thickness - b.wing
      const rise = eaves - h.girt
      m.box(side * (b.wing + run * half), h.girt + rise * half, z, b.post, Math.hypot(run, rise), b.post, oak, root).rotation.z = side * Math.atan2(run, rise)
    }
    for (const z of sides) m.box(x, eaves * half, z * end, b.post, eaves, b.post, f.joinery, root)
  }
  for (const z of a.ends) m.box(0, eaves - b.post, z, hall.w, b.post, b.post, timber, root)
}

function gambrel(m: MeshFactory, root: TransformNode) {
  const depth = hall.d + across * r.depth
  const panel = m.paintSurface('metal', f.zinc)
  function slope(x: number, y: number, dx: number, dy: number, side: number) {
    const angle = -side * Math.atan2(dy, dx)
    const length = Math.hypot(dx, dy) + r.face
    const cx = side * (x + dx * half), cy = y - dy * half
    m.box(cx, cy, 0, length, r.tin, depth, panel, root).rotation.z = angle
    for (const z of sides) m.box(cx, cy, z * depth * half, length, r.trim, r.face, f.joinery, root).rotation.z = angle
    for (let i = 0; i <= r.seams; i++) {
      const z = depth * (i / r.seams - half)
      m.box(cx, cy + r.tin * half, z, length, r.seam, r.seam, f.ink, root).rotation.z = angle
    }
  }
  for (const side of sides) {
    const reach = span - b.shoulder
    slope(0, h.ridge, b.shoulder, h.ridge - h.elbow, side)
    slope(b.shoulder, h.elbow, reach + b.overhang, (h.elbow - eaves) * (1 + b.overhang / reach), side)
    m.box(0, eaves, side * (end + r.face), hall.w, r.bind, r.bind, f.beams, root)
  }
  m.box(0, h.ridge, 0, r.cap, r.cap, depth, f.ink, root)
}

function lantern(m: MeshFactory) {
  const name = 'Mill lamp wicks'
  const material = m.scene.getMaterialByName(name)
  if (material instanceof StandardMaterial) return material
  const bulbs = new StandardMaterial(name, m.scene)
  bulbs.diffuseColor = Color3.FromHexString(f.candle.colour)
  bulbs.specularColor = Color3.Black()
  return bulbs
}

function lamp(m: MeshFactory, root: TransformNode, x: number, y: number, z: number) {
  m.cylinder(x, y, z, l.width, l.width, l.cage, l.angle, lantern(m), root)
  for (const side of sides) m.cylinder(x, y + side * l.cage * half, z, l.socket, l.cone, l.socket, l.angle, f.ink, root)
  m.cylinder(x, (eaves + y) * half, z, l.cable, l.cable, eaves - y, l.angle, f.beams, root)
}

function sash(m: MeshFactory, root: TransformNode, side: number) {
  const x = side * w.x, g = f.glass, base = w.y - w.h * half
  const pine = m.paintSurface('wood', f.joinery)
  const ledge = m.paintSurface('wood', f.plaster)
  for (const sign of sides) {
    m.box(x + sign * (w.w + w.frame) * half, w.y, front, w.frame, w.h + w.frame, g.jamb, pine, root)
    m.box(x, w.y + sign * (w.h + w.frame) * half, front, w.w + w.sill, w.frame, g.jamb, pine, root)
  }
  m.box(x, base, front, w.w + w.sill, w.frame, g.ledge, ledge, root)
  m.box(x, w.y, front, w.bar, w.h, g.bead, pine, root)
  for (const row of w.rows) m.box(x, w.y + row, front, w.w, w.bar, g.bead, pine, root)
  lamp(m, root, x - side * g.lampSide, g.lampHeight, front + g.lampSetback)
  const vase = x + side * g.ledge
  const at = front + w.depth
  const top = base + w.frame * half
  const ceramic = side < 0 ? f.paint : f.ink
  m.cylinder(vase, top + g.vessel, at, g.neck, g.vessel, g.vessel * across, l.angle, ceramic, root)
  for (const lean of sides) {
    m.cylinder(vase + lean * w.bar, top + g.vessel * across, at, a.stem, a.stem, g.stem, l.angle, f.beams, root).rotation.z = -lean * a.slack
    m.sphere(vase + lean * g.neck, top + g.vessel * across + g.stem * half, at, g.folio, g.neck, g.neck, side < 0 ? f.honey : f.linen, root)
  }
}

// Glass is added after batching so the transparent panes never enter
// the opaque shadow pass or merge across the doorway.
function glazing(m: MeshFactory, root: TransformNode) {
  const g = f.glass
  const material = new StandardMaterial('Hand-blown mill glass', m.scene)
  material.diffuseColor = Color3.FromHexString(g.clear)
  material.specularColor = Color3.FromHexString(g.lustre)
  material.alpha = g.transparency
  const tint = Color3.FromHexString(f.honey)
  for (const sign of sides) {
    m.box(sign * w.x, w.y, front, w.w, w.h, g.thickness, material, root, false)
  }
  return (level: number) => {
    tint.scaleToRef(g.warmth * level, material.emissiveColor)
    material.alpha = g.transparency + level * g.reflection
  }
}

function doors(m: MeshFactory, root: TransformNode) {
  const rail = front - b.post
  const oak = m.paintSurface('wood', f.oak)
  const paint = m.paintSurface('wood', f.paint)
  const face = rail - b.thickness
  m.box(0, b.rail, rail, hall.w - w.w, b.frame, b.frame, f.ink, root)
  for (const side of sides) {
    const x = side * b.slide
    m.box(x, b.rail * half, rail, b.slab, b.rail, b.thickness, paint, root)
    for (const edge of sides) {
      const jamb = x + edge * (b.slab - b.frame) * half
      m.box(jamb, b.rail * half, face, b.frame, b.rail, b.thickness, oak, root)
      m.cylinder(jamb, b.rail, face, b.post, b.post, b.thickness, l.angle, f.zinc, root).rotation.x = Math.PI * half
    }
    for (const level of [sill, b.rail * half, b.rail - b.post]) {
      m.box(x, level + b.frame * half, face, b.slab, b.frame, b.thickness, oak, root)
    }
    for (const sign of sides) {
      m.box(x, b.rail * (half + sign * half * half), face, b.thickness, b.slab + b.scarf, b.thickness, oak, root).rotation.z = sign * side * Math.PI * half * half
    }
    lamp(m, root, side * l.x, l.y, front - l.offset)
    sash(m, root, side)
  }
  // An old wheel above the sliding doors. Echo the spokes in the hall clock.
  for (const [diameter, z, tone] of [[a.crest, rail, f.ink], [a.medallion, face, f.paint], [a.hub, face - b.post, f.plaster]] as const) {
    m.cylinder(0, a.crestY, z, diameter, diameter, b.frame, a.spokes, tone, root).rotation.x = Math.PI * half
  }
  for (let i = 0; i < a.spokes * half; i++) {
    m.box(0, a.crestY, face - b.thickness, a.spoke, a.medallion, a.spoke, f.plaster, root).rotation.z = Math.PI * across * i / a.spokes
  }
}

function gathering(m: MeshFactory, root: TransformNode) {
  const oak = createSurfaceMaterial(m.scene, 'wood', f.oak, f.lining)
  const paint = createSurfaceMaterial(m.scene, 'wood', f.paint, f.lining)
  m.box(0, eaves - b.post, a.z, hall.w, b.post, b.post, f.beams, root)
  m.box(0, a.rise, a.z, ...a.table, oak, root)
  m.box(0, a.seat, a.apron, ...a.bench, paint, root)
  for (const sign of sides) {
    m.box(sign * a.feet, a.rise * half, a.z, a.leg, a.rise, a.table[across], f.beams, root)
    m.box(sign * (a.feet - a.leg), a.seat * half, a.apron, a.leg, a.seat, a.bench[across], f.beams, root)
    lamp(m, root, sign * b.slide, l.pendant, a.z)
  }
  const counters = new TransformNode('The counting desk', m.scene)
  counters.parent = root
  soundboard(m, counters)
  millGathering(m, counters)
  banner(m, counters)
  fittings(m, counters)
  paintedStock(counters)
}

function doorway(m: MeshFactory) {
  const material = new ShaderMaterial('Through the open doors', m.scene, millLight, {
    attributes: ['position', 'uv'],
    uniforms: ['worldViewProjection', 'flame', 'sash', 'lightAt', 'bars', 'walkerA', 'walkerB'],
    needAlphaBlending: true,
  })
  const g = f.glass
  material.setVector4('sash', new Vector4(w.x, w.y, w.w * half, w.h * half))
  material.setVector3('lightAt', new Vector3(w.x - g.lampSide, g.lampHeight, g.lampSetback))
  material.setVector3('bars', new Vector3(w.bar, w.rows[across], g.paneLux))
  material.disableDepthWrite = true
  material.backFaceCulling = false
  const points: number[] = [], indices: number[] = [], uv: number[] = []
  for (let i = 0; i <= s.count; i++) {
    for (let j = 0; j <= s.count; j++) {
      const u = s.w * (j / s.count - half), d = i * (s.depth + s.inside) / s.count - s.inside
      const x = hall.x + u, z = millDoor.z - d
      const deck = d < 0 || (d < f.deck.d && Math.abs(u) < f.deck.w * half)
      points.push(x, Math.max(groundHeight({ x, z }) + s.lift, deck ? hall.y + sill + s.deckLift : -Infinity), z)
      uv.push(u, d)
      const k = i * (s.count + 1) + j
      if (i && j) indices.push(k, k - 1, k - s.count - 1, k - s.count - 1, k - 1, k - s.count - across)
    }
  }
  const light = m.surface('Mill threshold', points, indices, material, undefined, uv)
  const first = Vector3.Zero(), second = Vector3.Zero()
  function place(slot: number, position: Vector3, players?: Snapshot['players']) {
    const actor = players?.[slot]
    return actor?.connected
      ? position.set(actor.x - hall.x, actor.y - hall.y, millDoor.z - actor.z)
      : position.set(0, -s.depth, 0)
  }
  return (value: number, players?: Snapshot['players']) => {
    light.setEnabled(value > s.cutoff)
    if (value <= s.cutoff) return
    material.setFloat('flame', value)
    material.setVector3('walkerA', place(0, first, players))
    material.setVector3('walkerB', place(1, second, players))
  }
}

const berthGlow = 0.68
const loftFadeStart = 12
const loftFadeDepth = 8

export function oldMill(m: MeshFactory, loft: TransformNode) {
  const room = assembly(m, 'Old corn mill', (root) => {
    frame(m, root)
    gambrel(m, root)
    doors(m, root)
    gathering(m, root)
  })
  const panes = glazing(m, room)
  room.position.set(hall.x, hall.y, hall.z)
  const glow = doorway(m)
  // These rooms are further apart than their entire viewing ranges. Share the
  // crew's warm light slot and keep its mesh list stable on the walk between them.
  const supperAt = new Vector3(hall.x, hall.y + s.above, hall.z)
  const bunksAt = loft.position.add(new Vector3(0, loftLook.beds.cageY, loftLook.beds.lampZ))
  const lampLight = new PointLight('Supper light', supperAt.clone(), m.scene)
  lampLight.includedOnlyMeshes = room.getChildMeshes().concat(loft.getChildMeshes())
  lampLight.diffuse = Color3.FromHexString(f.heart)
  lampLight.range = hall.w
  const wicks = lantern(m)
  const session = supper(m, (artist) => lampLight.includedOnlyMeshes.push(...artist.root.getChildMeshes()))
  const shareLight = crewLamp(lampLight, underSupperLamp)
  return (camera: Point, hour: number, time: number, players?: Snapshot['players'], figures?: LampGuest[]) => {
    const close = distance(camera, hall) < f.view
    const level = close ? nightLighting(hour) : 0
    room.setEnabled(close)
    session(time, hour, close)
    const nearLoft = close ? 0 : Math.max(0, 1 - Math.max(0, distance(camera, loft.position) - loftFadeStart) / loftFadeDepth)
    shareLight(close || nearLoft > 0, figures)
    lampLight.position.copyFrom(nearLoft ? bunksAt : supperAt)
    lampLight.intensity = nearLoft ? berthGlow * nearLoft * nightLighting(hour) : s.gain * level
    panes(level)
    lampLight.diffuse.scaleToRef(level * f.candle.gain, wicks.emissiveColor)
    glow(level, players)
  }
}
