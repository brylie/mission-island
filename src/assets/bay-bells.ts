import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { buoyPosition, lastBell, type BayState, type HomeTune } from '../bay-bells'
import type { MeshFactory } from '../island-meshes'
import { quarterTurnRadians } from '../math/angles'
import { ferryServiceRestored } from '../ferry-repair'
import { waterLevel } from '../terrain'
import { calendarRate, motionTime } from '../weather'
import { distance, type Point } from '../world'
import { assembly } from './garden-room'
import { bay, bellForm as f, kestrel as k } from './geometry/bay-bells'
import { insignia } from './bell-insignia'
import { passingFerry } from './kestrel'

const coast = { x: bay.stations[1].boardX, z: bay.deckZ }
const across = [-1, 1]

function deckPad(m: MeshFactory, bell: number) {
  const { boardX, dye } = bay.stations[bell]
  const plate = new TransformNode('Call plate', m.scene)
  m.box(0, 0, 0, ...f.plate, k.teak, plate)
  m.box(0, f.enamel, 0, ...f.insert, k.shade, plate)
  const mark = insignia(m, plate, bell, f.paint, dye)
  mark.rotation.x = -quarterTurnRadians
  mark.position.y = f.inlay
  plate.position.set(boardX, bay.plateY, bay.deckZ)
  return plate
}

function marker(m: MeshFactory, bell: number) {
  const { name, dye } = bay.stations[bell]
  const pole = assembly(m, name + ' buoy', (root) => {
    m.cylinder(0, 0, 0, ...f.skirt, f.sides, dye, root)
    m.cylinder(0, f.rim, 0, ...f.flange, f.sides, k.shade, root)
    m.cylinder(0, f.cap, 0, ...f.crown, f.sides, k.cream, root)
    for (const sign of across) m.cylinder(sign * f.arm, f.height, 0, ...f.post, f.sides, k.shade, root)
    m.cylinder(0, f.tip, 0, ...f.roof, f.sides, dye, root)
    m.cylinder(0, f.socket, 0, ...f.shaft, f.sides, k.teak, root)
    m.cylinder(0, f.hang, 0, ...f.bell, f.sides, k.trim, root)
    m.cylinder(0, f.note, 0, ...f.lip, f.sides, k.trim, root)
    for (const s of across) {
      m.cylinder(0, f.candle + s * f.mantel, 0, ...f.sill, f.sides, k.shade, root, false)
      m.cylinder(s * f.pane, f.candle, 0, ...f.strap, f.sides, k.teak, root, false)
    }
    m.sphere(0, f.chime, 0, ...f.ring, k.rust, root)
  })
  const badge = new TransformNode(name + ' topmark', m.scene)
  badge.parent = pole
  badge.position.y = f.rimHeight
  const outline = insignia(m, badge, bell, f.marker * f.outline, k.shade)
  outline.position.z = f.post[0]
  const mark = insignia(m, badge, bell, f.marker, dye)
  mark.position.z = outline.position.z + f.enamel
  const lantern = m.cylinder(0, f.candle, 0, ...f.lantern, f.sides, m.paint(k.gleam, true), pole, false)
  const flare = m.cylinder(0, f.candle, 0, ...f.flare, f.sides, m.paint(k.lights.hue, true), pole, false)
  return { pole, badge, lantern, flare }
}

function motion(index: number, model: ReturnType<typeof marker>, state: BayState | undefined, time: number, tune: HomeTune | undefined, age: number) {
  const { pole, badge, lantern, flare } = model
  const site = bay.stations[index]
  const sway = Math.sin(time * f.rate + index)
  const centre = state ? buoyPosition(index, state) : site
  const struck = lastBell(tune)?.bell === index && age >= 0 && age < f.flash
  const lit = tune?.signal?.bell === index
  const playing = Boolean(tune?.notes.some((n) => n.bell === index))
  const strike = struck ? Math.sin(age * f.turn) * (1 - age / f.flash) : 0
  const pulse = lit ? 1 + f.pulse * Math.sin(time * f.turn) : 1
  pole.position.set(centre.x, waterLevel + f.sway * sway, centre.z)
  pole.rotation.z = f.sway * sway + strike * f.dip
  badge.scaling.setAll(pulse)
  flare.setEnabled(lit || struck)
  lantern.setEnabled(playing && !struck)
}

export function bayBells(m: MeshFactory) {
  const vessel = passingFerry(m)
  let marks: ReturnType<typeof stations> | undefined
  function stations() {
    return bay.stations.map((_, i) => ({ ...marker(m, i), plate: deckPad(m, i) }))
  }
  return (camera: Point, light: number, state?: BayState) => {
    if (!state || !ferryServiceRestored(state)) {
      vessel(camera, 0, light, -1, undefined, true)
      marks?.forEach(({ pole, plate }) => {
        pole.setEnabled(false)
        plate.setEnabled(false)
      })
      return
    }
    const time = motionTime(state)
    const tune = state.ferryRepair.tune
    const age = (at?: number) => at === undefined ? -1 : (state.islandTime - at) / calendarRate(state.dayMinutes)
    vessel(camera, time, light, age(tune?.refrain?.at(-1)?.at), tune)
    const active = distance(camera, coast) < f.end
    if (active) marks ??= stations()
    marks?.forEach((model, i) => {
      model.pole.setEnabled(active)
      model.plate.setEnabled(active)
      if (!active) return
      motion(i, model, state, time, tune, age(lastBell(tune)?.at))
      model.badge.rotation.y = Math.atan2(camera.x - model.pole.position.x, camera.z - model.pole.position.z)
    })
  }
}
