import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { distance, ferryTerminal, type Point } from '../world'
import { rope } from './boat-loft'
import { loft } from './geometry/boat-loft'
import { ferryGantryModel as head } from './geometry/ferry-terminal-model'
import { waitingRoom as t } from './geometry/packet-office'
import { regatta as r } from './geometry/quay'
import { assembly } from './garden-room'
import { paintedStock } from './painted-stock'

const half = 0.5
const across = [-1, 1]
const first = new Vector3(ferryTerminal.x + head.uprights.x, r.west, ferryTerminal.z + head.offsetZ)
const last = new Vector3(t.site.x + r.officeX, r.east, t.site.z + r.officeZ)

function hang(k: number) {
  const ratio = k / r.count
  const p = Vector3.Lerp(first, last, ratio)
  p.y -= r.droop * Math.sin(Math.PI * ratio)
  return p
}

function standard(m: MeshFactory, root: TransformNode) {
  const { x, y, z } = last
  const collar = t.roof.base + t.roof.fall * half
  const height = y - r.foot
  m.cylinder(x, y - height * half, z, r.post, r.cap, height, r.facets, r.wood, root)
  m.cylinder(x, collar, z, r.gilded, r.crown, r.crown, r.facets, r.sleeve, root)
  for (const point of [first, last]) {
    m.cylinder(point.x, point.y, point.z, r.cap, r.cap, r.crown, r.facets, r.sleeve, root)
    m.sphere(point.x, point.y + r.top, point.z, r.finial, r.finial, r.finial, r.sun, root)
  }
  for (const side of across) {
    const cleat = new Vector3(x - r.foot, collar + side * r.drift, z + side * r.lead)
    rope(m, root, t.tar, r.tie)(last, cleat)
    m.cylinder(cleat.x, cleat.y, cleat.z, r.cap, r.gilded, r.crown, r.facets, t.ink, root)
  }
}

// A strip cut from each player's choice in the loft. Caps are tied to
// fixed eyes on a slung line. The free ends catch a gust in succession.
function colours(m: MeshFactory, root: TransformNode, glass: StandardMaterial) {
  standard(m, root)
  for (let k = 0; k < r.count; k++) {
    const a = hang(k), b = hang(k + 1)
    rope(m, root, t.tar, r.tie)(a, b)
    if (k % r.interval === 0 && k > 0) {
      m.cylinder(a.x, a.y, a.z, r.top, r.width, r.width, r.facets, r.sleeve, root)
      m.sphere(a.x, a.y - r.length * half, a.z, r.width, r.length, r.width, glass, root, false)
    }
  }
  paintedStock(root)
}

const firstIndex = 0
const secondIndex = 1
const leftIndex = 2
const rightIndex = 3
const tailIndex = 4
const hem = [firstIndex, secondIndex, leftIndex, secondIndex, rightIndex, leftIndex, leftIndex, rightIndex, tailIndex]
const reverse = [...hem].reverse()
const stride = 3

function flagMesh(m: MeshFactory, root: TransformNode, slot: number) {
  const points: number[] = [], faces: number[] = []
  const hems: { centre: Vector3, position: number, k: number }[] = []
  for (let k = slot; k < r.count; k += across.length) {
    const a = hang(k), b = hang(k + 1)
    const start = points.length / stride
    const centre = Vector3.Center(a, b)
    for (const i of [...hem, ...reverse]) faces.push(start + i)
    for (const ratio of [r.tilt, 1 - r.tilt]) {
      const pin = Vector3.Lerp(a, b, ratio)
      points.push(pin.x, pin.y, pin.z)
    }
    const position = points.length
    for (const ratio of [r.corner, -r.corner, 0]) points.push(centre.x, centre.y - r.long, centre.z + ratio)
    hems.push({ centre, position, k })
  }
  const mesh = m.surface('Cottage ribbon', points, faces, t.cream, root)
  const data = Float32Array.from(points)
  const normals = Float32Array.from(points.map((_, i) => (i + 1) % stride === 0 ? 1 : 0))
  mesh.setVerticesData(VertexBuffer.NormalKind, normals)
  mesh.setVerticesData(VertexBuffer.PositionKind, data, true)
  let lastDye = ''
  return (time: number, flags: readonly number[]) => {
    const dye = loft.flags[flags[slot]]?.dye ?? r.white
    if (dye !== lastDye) mesh.material = m.paint(dye)
    lastDye = dye
    for (const { centre: at, position, k } of hems) {
      const puff = Math.sin(time * r.breath - k * r.speed)
      const curl = Math.sin(time * r.flap - k) * r.flutter
      let i = position
      for (const side of across) {
        data[i++] = at.x + side * r.bow + r.sag
        data[i++] = at.y - r.billow + curl * side
        data[i++] = at.z + r.bow * puff + side * r.seam
      }
      data[i++] = at.x + r.tilt + curl
      data[i++] = at.y - r.long + puff * puff * r.sag
      data[i] = at.z + r.wave * puff + curl
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, data)
  }
}

export function harbourColours(m: MeshFactory) {
  const lamp = new StandardMaterial('Porcelain bulbs', m.scene)
  lamp.diffuseColor = Color3.FromHexString(r.flame)
  lamp.emissiveColor.setAll(r.low)
  const bulb = Color3.FromHexString(r.on)
  const line = assembly(m, 'Ferry opening', (root) => colours(m, root, lamp))
  const pose = across.map((_, i) => flagMesh(m, line, i))
  return (open: boolean, flags: readonly number[], time: number, light: number, camera: Point) => {
    const show = open && distance(camera, t.site) < r.range
    if (show !== line.isEnabled()) line.setEnabled(show)
    if (!show) return
    bulb.scaleToRef(r.low + r.bright * light, lamp.emissiveColor)
    for (const flap of pose) flap(time, flags)
  }
}
