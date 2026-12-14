import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { MeshFactory } from '../island-meshes'
import type { Room } from '../green-life'
import { gathering, greenModel, houseStock } from './geometry/green-life'

const half = 0.5
const across = [-1, 1]
const { finishes: f, berth: b, piano: keys } = greenModel
const { floor, piano, settle } = gathering

// Call at the origin, before attaching the group. Batch a finish only
// across matching vertex layouts. Cut stone shares its material with
// weathered facets that carry an extra colour channel.
export function assembly(m: MeshFactory, name: string, draw: (root: TransformNode) => void) {
  const root = new TransformNode(name, m.scene)
  draw(root)
  const batches = new Map<string, Mesh[]>()
  for (const mesh of root.getChildMeshes()) {
    if (!(mesh instanceof Mesh) || !mesh.material) continue
    const key = mesh.material.uniqueId + '/' + mesh.getVerticesDataKinds().sort().join('/')
    const list = batches.get(key) ?? []
    list.push(mesh)
    batches.set(key, list)
  }
  for (const group of batches.values()) {
    if (group.length <= 1) continue
    for (const part of group) m.shadows.removeShadowCaster(part, false)
    const mesh = Mesh.MergeMeshes(group, true, true)
    if (!mesh) continue
    mesh.parent = root
    mesh.receiveShadows = true
    m.shadows.addShadowCaster(mesh, false)
  }
  return root
}

export function settleFrame(m: MeshFactory, root: TransformNode, width: number, colour: string) {
  const { legInset, timber, seat, rail, apron } = greenModel.bench
  const depth = settle.d
  for (const side of across) {
    const x = side * (width * half - legInset)
    for (const end of across) {
      const height = end > 0 ? seat : rail
      m.box(x, height * half, end * (depth - timber) * half, timber, height, timber, colour, root)
    }
    m.box(x, seat - apron, 0, timber, apron, depth, f.dark, root)
  }
}

export function benchBoard(m: MeshFactory, root: TransformNode, width: number, back: boolean, colour: string) {
  const { timberH, seat, rail, apron, tilt } = greenModel.bench
  if (back) m.box(0, rail, -settle.d * half, width, timberH, apron, colour, root).rotation.x = tilt
  else m.box(0, seat, 0, width, apron, settle.d, colour, root)
}

function furniture(m: MeshFactory, root: TransformNode, owned: Room['owned']) {
  const chair = assembly(m, 'Settle', (part) => {
    settleFrame(m, part, settle.w, f.dark)
    for (const back of [false, true]) benchBoard(m, part, settle.w, back, f.wood)
    if (owned.includes('seat')) {
      const { pads, seat, apron } = greenModel.bench
      m.box(0, seat + (apron + pads) * half, 0, settle.w - apron, pads, settle.d - apron, f.cushion, part)
      for (const side of across) m.box(side * settle.w * half, seat + pads, 0, apron, pads, settle.d, f.dark, part)
    }
  })
  chair.parent = root
  chair.position.set(settle.x, floor.h, settle.z)
  const music = assembly(m, 'Piano', (part) => {
    const [width, h] = keys.case
    if (!owned.includes('piano')) {
      m.box(0, h * half, 0, ...keys.case, f.wood, part)
      for (const side of across) {
        m.box(side * width * half * half, h * half, keys.key.z, width * half - keys.keyGap, h - keys.rim, keys.rim, f.spruce, part)
        m.box(side * keys.rim, h * half, keys.key.z + keys.rim, keys.rim, keys.heel, keys.rim, f.brass, part)
      }
      return
    }
    m.box(0, h * half, 0, ...keys.case, f.dark, part)
    m.box(0, h, 0, ...keys.lid, f.wood, part)
    m.box(0, keys.keyHeight - keys.keyBed[1] * half, keys.rim, ...keys.keyBed, f.dark, part)
    m.box(0, h - keys.heel, keys.key.z, ...keys.emblem, f.gold, part)
    for (const side of across) m.box(side * (piano.w - keys.heel) * half, keys.keyHeight * half, keys.key.z, keys.rim, keys.keyHeight, keys.rim, f.wood, part)
    const step = keys.keyboard / keys.whites
    for (let i = 0; i < keys.whites; i++) {
      const x = (i + half) * step - keys.keyboard * half
      m.box(x, keys.keyHeight, keys.key.z, step - keys.keyGap, keys.key.height, keys.key.depth, f.cream, part)
      if (keys.blacks.some((index) => i % keys.group === index)) {
        m.box(x + step * half, keys.keyHeight + keys.fall, keys.key.z, step * keys.semitone, keys.key.height, keys.key.depth * keys.semitone, f.shadow, part)
      }
    }
  })
  music.parent = root
  music.position.set(piano.x, floor.h, piano.z)
}

function finishes(m: MeshFactory, root: TransformNode, room: Room) {
  const wall = m.paintSurface('wood', houseStock.find(({ id }) => id === room.wall)!.colour)
  const land = m.paint(houseStock.find(({ id }) => id === room.floor)!.colour)
  const step = floor.w / b.uprights
  m.box(0, b.rise * half, b.panelDepth * half, floor.w, b.rise, b.panelDepth, f.dark, root)
  for (let i = 0; i < b.uprights; i++) m.box((i + half) * step - floor.w * half, b.rise * half, b.panelDepth, step - b.joint, b.rise, b.reveal, wall, root)
  for (const rise of b.rails) m.box(0, rise, b.panelDepth, floor.w, b.rafter, b.rafter, f.cream, root)
  m.box(0, floor.h * half - b.tileLip, floor.z, floor.w, floor.h, floor.d, f.shadow, root)
  const tiled = room.floor === 'chess'
  const columns = tiled ? b.tiles : b.boards, rows = tiled ? b.tiles : 1
  const width = floor.w / columns, length = floor.d / rows
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const pale = tiled && (i + j) % across.length === 0
    m.box((i + half) * width - floor.w * half, floor.h - b.tileLip * half, (j + half) * length, width - b.joint, b.tileLip, length - b.joint, pale ? f.cream : land, root)
  }
  for (let i = 0; i <= b.joists; i++) {
    m.box(floor.w * (i / b.joists - half), b.shade, floor.z, b.rafter, b.rafter, floor.d + b.overhang, f.dark, root).rotation.x = -b.slope
  }
  for (const side of across) {
    const x = side * floor.w * half
    m.box(x, b.shade * half, floor.d, b.edge, b.shade, b.edge, f.spruce, root)
    m.box(x, b.rise * half, floor.d, b.edge + b.rafter, b.rise, b.edge + b.rafter, f.dark, root)
    for (const rise of b.rails) m.box(x, rise, floor.d, b.edge + b.edge, b.rafter, b.edge + b.edge, f.cream, root)
    m.box(x, b.shade * half, b.panelDepth, b.edge, b.shade, b.edge, f.spruce, root)
    m.box(x, b.shade - b.edge, b.window.width * half, b.rafter, b.rafter, b.window.width, f.spruce, root).rotation.x = b.window.border
  }
  m.box(0, b.shade - b.rafter, floor.d, floor.w + b.edge, b.rafter, b.rafter, f.spruce, root)
}

export function memento(m: MeshFactory, root: TransformNode, boat: boolean) {
  const { height, depth, sizes, mast, chimney, sail, width, tilt, plane, fin } = greenModel.keepsake
  const x = boat ? -width : width
  m.box(x, height, depth, ...sizes, boat ? f.gold : f.silver, root)
  if (boat) {
    m.box(x, height + plane, depth, ...mast, f.brass, root)
    m.box(x + fin, height + plane, depth, ...sail, f.cream, root).rotation.z = tilt
    m.box(x - fin, height + fin, depth, ...chimney, f.berry, root)
  }
  else {
    for (const side of across) m.box(x + depth, height + side * fin * half, depth, fin, fin, plane, f.blue, root).rotation.z = side * tilt
    m.box(x - plane, height, depth + fin, mast[0], mast[0], mast[2], f.shadow, root)
  }
}

export function gardenRoomModel(m: MeshFactory, room: Room, silver: boolean, boat: boolean) {
  const root = assembly(m, 'Garden room', (part) => {
    finishes(m, part, room)
    if (silver) memento(m, part, false)
    if (boat) memento(m, part, true)
  })
  furniture(m, root, room.owned)
  return root
}
