import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import type { FerryRepair } from '../ferry-repair'
import { bay } from './geometry/bay-bells'
import { signalFrame as f, waitingRoom as t } from './geometry/packet-office'
import { insignia } from './bell-insignia'

const half = 0.5
const across = [-1, 1]
const edge = t.site.d * half
const centre = (bay.stations.length - 1) * half
const height = (side: number) => side > 0 ? f.front : f.back
const column = (index: number, side: number) => side * (centre - index) * f.step

// A set of oars hangs on the seaward side of the old mail room. Leave the
// upper rail free for the signal discs, readable from the water.
export function oars(m: MeshFactory, root: TransformNode) {
  const z = -edge - f.oars.offset
  const p = f.oars
  for (const sign of across) {
    const x = sign * p.rack
    m.box(x, p.y, z + p.stand, p.width, p.rise, p.post, t.frame, root)
    for (const side of across) {
      const y = p.y + side * p.gap
      m.box(x, y, z, p.width, p.post, p.depth, t.brass, root)
      m.box(x, y, z - p.depth * half, p.width, p.width, p.post, t.cream, root)
    }
    const y = p.y + sign * p.gap + (p.shaft + p.post) * half
    m.cylinder(0, y, z, p.shaft, p.shaft, p.length, p.sides, t.shelf.face, root).rotation.z = Math.PI * half
    const blade = sign * (p.length - p.throat) * half
    m.cylinder(blade, y, z, p.chord, p.shaft, p.throat, p.sides, t.cream, root).rotation.z = -sign * Math.PI * half
    for (const [i, tone] of [t.cream, t.hatch, t.cream, sign > 0 ? t.ochre : t.hatch].entries()) {
      const centreX = sign * (p.length * half + (i + half) * p.stripe)
      const board = m.box(centreX, y, z, p.stripe, p.chord, p.post, tone, root)
      board.scaling.y = p.breadth[i]
    }
  }
}

export function rails(m: MeshFactory, root: TransformNode) {
  for (const side of across) {
    const z = side * (edge + f.depth * half)
    const y = height(side)
    m.box(0, y, z, f.width, f.height, f.depth, t.hatch, root)
    for (const sign of across) {
      m.box(0, y + sign * f.height * half, z, f.width + f.trim, f.trim, f.lip, t.gold, root)
      const dx = (f.width - f.trim) * half
      m.box(sign * dx, y, z, f.trim, f.height, f.lip, t.gold, root)
      m.cylinder(sign * f.pin, y, z, f.rivet, f.rivet, f.lip, f.facets, t.cream, root).rotation.x = half * Math.PI
    }
    for (const index of bay.stations.keys()) {
      m.cylinder(column(index, side), y, z, f.medal, f.medal, f.lip, f.facets, t.ink, root).rotation.x = half * Math.PI
    }
  }
}

// The first tune faces home, the latest one the sea. Even without colour
// the three silhouettes read in playing order from either approach.
export function signalRack(m: MeshFactory, room: TransformNode) {
  const faces = across.map((side) => bay.stations.map(({ dye }, i) => {
    const badge = insignia(m, room, i, f.diameter, dye)
    if (side < 0) badge.rotation.y = Math.PI
    badge.position.set(0, height(side), side * (edge + f.lip))
    return badge
  }))
  return ({ tune }: FerryRepair) => {
    for (const [k, side] of across.entries()) {
      const phrase = side > 0 ? tune?.first : tune?.refrain
      for (const [bell, badge] of faces[k].entries()) {
        const index = phrase?.findIndex((note) => note.bell === bell) ?? -1
        badge.setEnabled(index >= 0)
        if (index >= 0) badge.position.x = column(index, side)
      }
    }
  }
}
