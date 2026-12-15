import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { coastalProfile } from './coastal-profiles'
import { assembly } from './garden-room'
import type { MeshFactory } from '../island-meshes'
import { fold, foldArt as f } from './geometry/sky-fold'
import { sailingShadow } from './sailing-shadow'
import { afterNight, cutoutOffset, emptyStage, sidesOfFold, type ShadowPlay } from '../sky-fold'
import { groundHeight } from '../terrain'
import { calendarRate, nightLighting } from '../weather'
import { distance } from '../world'
import type { WildlifeFrame } from '../wildlife'
import type { Snapshot } from '../protocol'
import { createTrail } from './routes'
import { westSails, westFooting } from '../west-track'
import { westWalk } from './geometry/west-track'
import { waySails } from './way-sails'
import { shelterStone } from './west-ledge'
import { smallRepairs, wornDeck } from './west-details'
import { westJoint as w } from './geometry/west-ledge'
import { createSurfaceMaterial } from '../materials'

const { half, cot: c, sail: s, lampStand: l, lightCue: cue } = f
const { deck: d, bed, board: b, screen, post, planks } = fold
const across = sidesOfFold.length
const widths = d.end - d.back
const footing = () => groundHeight(fold)

function shelter(m: MeshFactory, part: TransformNode) {
  shelterStone(m, part)
  smallRepairs(m, part)
  const edge = screen.w * half + s.jamb
  const head = screen.y + screen.h * half
  const lower = screen.y - screen.h * half
  const timber = m.paintSurface('wood', f.oak)
  for (const sign of sidesOfFold) {
    const top = s.lintel + s.end
    m.box(screen.x - s.jamb, top * half, sign * edge, s.end, top, s.jamb, timber, part)
    m.box(screen.x, screen.y, sign * screen.w * half, f.lip, screen.h, f.rim, f.rope, part)
  }
  for (const y of [head, lower]) {
    m.box(screen.x - f.lip, y, 0, s.jamb, s.jamb, screen.w + s.latch, timber, part)
    for (const z of s.eyes) m.box(screen.x + f.lip, y, z, f.lip, s.tab, f.rim, f.brass, part)
  }
}

function floor(m: MeshFactory, part: TransformNode) {
  wornDeck(m, part)
  const width = widths / d.plies
  const timber = [f.heart, f.pine].map((ink) => createSurfaceMaterial(m.scene, 'wood', ink, w.floor))
  for (let i = 0; i < d.plies; i++) {
    const x = d.back + (i + half) * width
    for (const side of sidesOfFold) m.cylinder(x, 0, side * (d.side - s.end), f.lip, f.lip, f.nail, f.parts, f.iron, part)
  }
  const sill = d.lower - d.top
  for (const z of [-d.side + s.end, 0, d.side - s.end]) {
    for (const x of [d.end - s.end, d.end + d.step - s.end]) {
      const drop = d.top - groundHeight({ x: x + fold.x, z: z + fold.z }) + footing() + s.end
      const top = x > d.end ? sill : -f.pin
      m.box(x, (top - drop) * half, z, s.end, drop + top, s.end, timber[0], part)
    }
    m.box(d.back + widths * half, sill, z, widths, s.end, s.end, timber[1], part)
  }
  m.box(d.end + d.step * half, sill - d.thick * half, 0, d.step, d.thick, d.side * across, timber[1], part)
  m.box(d.end - f.lip, sill + f.lip, 0, f.rim, s.end, d.side * across, timber[0], part)
}

function bedding(m: MeshFactory, part: TransformNode, index: number, sign: number) {
  const { x, w, d } = bed
  const z = bed.z * sign
  const { trim, colour } = planks[index]
  const timber = m.paintSurface('wood', f.oak)
  m.box(x, c.top - c.frame * half, z, w, c.frame, d, timber, part)
  for (const end of sidesOfFold) {
    m.box(x + end * c.toe, c.foot, z, c.frame, c.foot * across, c.width, timber, part)
  }
  const { puff, duvet, seam, pillow, mattress, waist, edge, curl } = f.cover
  const spread = (name: string, fabric: string, form: typeof duvet | typeof seam | typeof mattress, slide = 0) => {
    const cloth = coastalProfile(m, part, name, fabric, form, f.parts, puff)
    cloth.rotation.y = f.halfTurn
    cloth.position.set(x + slide, 0, z)
  }
  spread('Ticking', f.linen, mattress)
  spread('Folded quilt', trim, duvet)
  for (const seamX of c.welts) spread('Binding', colour, seam, seamX)
  const bolster = coastalProfile(m, part, 'Bolster', f.linen, pillow, f.parts, puff)
  bolster.position.set(x - c.toe, 0, z)
  for (const end of sidesOfFold) m.sphere(x - c.toe, edge, z + end * waist, c.frame, curl, f.nail, f.seam, part)
}

function lamp(m: MeshFactory, part: TransformNode, i: number, side: number) {
  const z = side * post.z
  const { x, h } = post
  m.cylinder(x, f.lip * half, z, l.foot, l.lens, f.lip, f.parts, f.brass, part)
  m.cylinder(x, h * half, z, l.upright, l.foot, h, f.parts, f.iron, part)
  m.cylinder(x, h, z, l.hood, l.foot, l.cup, f.parts, f.brass, part)
  m.cylinder(x, h + l.cup + l.glass, z, l.foot, l.hood, l.cup, f.parts, f.brass, part)
  const y = h + l.cup * half + l.glass * half
  m.cylinder(x, y, z, l.lens, l.lens, l.glass, f.parts, m.paint(planks[i].colour, true), part, false)
  const neck = x - l.lens * half
  m.cylinder(neck, y, z, l.window, l.tube, l.mount, f.parts, f.brass, part).rotation.z = f.halfTurn
  m.cylinder(neck - l.mount * half, y, z, l.window, l.window, f.pin, f.parts, m.paint(f.light, true), part, false).rotation.z = f.halfTurn
  for (const sign of sidesOfFold) m.cylinder(x, y, z + sign * l.lens * half, f.pin, f.pin, l.glass, f.parts, f.iron, part)
}

function rocker(m: MeshFactory, i: number) {
  const { colour, trim, x, z, centre } = planks[i]
  const board = assembly(m, 'Weather key', (part) => {
    m.box(0, -b.h * half, 0, b.w, b.h, b.d, createSurfaceMaterial(m.scene, 'wood', trim, w.floor), part)
    for (const sign of sidesOfFold) {
      m.box(0, f.nail, sign * (b.d * half - c.frame), b.w, f.nail, f.lip, colour, part)
      m.box(centre - x + sign * b.balance, f.nail, 0, f.lip, f.nail, b.d, f.seam, part)
    }
    m.box(centre - x, f.nail, 0, c.frame, f.nail, c.frame, colour, part).rotation.y = f.halfTurn * half
  })
  board.position.set(x, f.rim, z)
  return board
}

function build(m: MeshFactory) {
  const house = assembly(m, 'The night sail', (part) => {
    floor(m, part)
    shelter(m, part)
    sidesOfFold.forEach((side, i) => {
      bedding(m, part, i, side)
      lamp(m, part, i, side)
    })
  })
  const shadow = sailingShadow(m, house)
  const boards = planks.map((_, i) => rocker(m, i))
  for (const board of boards) board.parent = house
  house.position.set(fold.x, footing() + d.top, fold.z)
  const light = new PointLight('Warmth in the rock', new Vector3(fold.x + cue.x, footing() + cue.y, fold.z), m.scene)
  light.includedOnlyMeshes = house.getChildMeshes()
  light.diffuse = Color3.FromHexString(f.light)
  light.range = cue.range
  return { house, shadow, boards, light }
}

function project(hut: ReturnType<typeof build>, show: ShadowPlay, now: number, rate: number, frame: WildlifeFrame) {
  const { shadow, boards, light } = hut
  const dark = nightLighting(frame.weather.hour)
  light.intensity = cue.start + cue.night * dark
  const joined = show.joined !== undefined
  const [a, b] = boards.map((board, i) => {
    const shift = cutoutOffset(show, i, now, rate)
    board.rotation.z = -shift * fold.board.tilt
    return shift
  })
  shadow(a, b, show.artist, joined, afterNight(show, now), dark)
}

export function westCamp(m: MeshFactory) {
  let hut: ReturnType<typeof build> | undefined
  let markers: TransformNode | undefined
  const blank = emptyStage()
  return (frame: WildlifeFrame, state?: Snapshot) => {
    const nearTrail = westSails.some((p) => Math.abs(frame.camera.x - p.x) < westWalk.range && distance(frame.camera, p) < westWalk.range)
    if (nearTrail && !markers) {
      markers = assembly(m, 'Sails on the west walk', (part) => waySails(m, part))
      for (const [from, to] of westWalk.runs) {
        const thread = westFooting.slice(from, to + 1)
        const trail = createTrail(m, 'Scuffed earth', thread, westWalk.tread, 'desire', groundHeight)
        trail.parent = markers
      }
    }
    markers?.setEnabled(nearTrail)
    const visible = distance(frame.camera, fold) < fold.limit
    if (!hut && !visible) return
    hut ??= build(m)
    hut.house.setEnabled(visible)
    hut.light.setEnabled(visible)
    const preview = frame.camp
    if (visible) project(hut, state?.greenLife?.fold ?? preview?.show ?? blank, state?.islandTime ?? preview?.time ?? 0, calendarRate(state?.dayMinutes), frame)
  }
}
