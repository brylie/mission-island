import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { plotCentre, type patios } from '../garden-sites'
import { groundHeight } from '../terrain'
import { patio } from './geometry/yard'
import { assembly } from './garden-room'
import { cottageEmblem } from './paint-shop'
import { paintedStock } from './painted-stock'

type Site = typeof patios[number]
const half = 0.5
const signs = [-1, 1]
const { border: b, paving, emblem } = patio

function edging(m: MeshFactory, root: TransformNode, plot: Site, colour: string, fresh: boolean) {
  const x = plot.columns * plot.unit * half
  const z = plot.rows * plot.unit * half
  const inner = patio.pathColumns * plot.unit * half
  const y = b.height * half
  const gold = fresh ? emblem.gold : emblem.faded
  for (const sign of signs) {
    for (const edge of [inner, x]) {
      m.box(sign * edge, y, 0, b.width, b.height, z + z, emblem.worn, root)
      m.box(sign * edge, b.height, 0, b.inlay, b.gap, z + z, colour, root)
      for (const end of signs) {
        m.box(sign * edge, b.height, end * z, b.pegs, b.height, b.pegs, emblem.rim, root)
        m.box(sign * edge, b.height + y, end * z, b.width, b.gap, b.width, gold, root).rotation.y = Math.PI * half * half
      }
    }
    for (const end of signs) {
      const centre = sign * (x + inner) * half
      m.box(centre, y, end * z, x - inner, b.height, b.width, emblem.worn, root)
      m.box(centre, b.height, end * z, x - inner, b.gap, b.inlay, colour, root)
    }
  }
  const pitch = plot.rows * plot.unit / paving.count
  paving.tints.forEach((stone, i) => {
    m.box(0, paving.rise * half, (i + half) * pitch - z, paving.side, paving.rise, pitch - paving.gap, stone, root)
  })
}

function threshold(m: MeshFactory, plot: Site, fresh: boolean) {
  const amber = plot.motif === 'sunrise'
  const colour = fresh ? (amber ? emblem.amber : emblem.blue) : emblem.faded
  const { x, z } = plotCentre(plot)
  const y = groundHeight({ x, z })
  const frame = assembly(m, 'Patio edging', (root) => {
    edging(m, root, plot, colour, fresh)
    paintedStock(root, m.paint('#fffffd'))
  })
  frame.position.set(x, y, z)
  const mark = assembly(m, 'Cottage mark', (root) => {
    cottageEmblem(m, root, 0, 0, amber, fresh)
    paintedStock(root, m.paint('#fffffd'))
  })
  mark.parent = frame
  mark.scaling.set(emblem.scale, emblem.scale, emblem.relief)
  mark.rotation.x = Math.PI * half
  mark.position.set(0, paving.rise, plot.front.z - z)
  for (const mesh of frame.getChildMeshes()) m.shadows.removeShadowCaster(mesh, false)
  return frame
}

export function patioMark(m: MeshFactory, plot: Site) {
  const original = threshold(m, plot, false)
  let painted: TransformNode | undefined
  let bright = false
  return (fresh: boolean) => {
    if (fresh === bright) return
    bright = fresh
    original.setEnabled(!fresh)
    painted ??= threshold(m, plot, true)
    painted.setEnabled(fresh)
  }
}
