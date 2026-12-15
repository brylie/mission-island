import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { MeshFactory } from '../island-meshes'
import { valueNoise } from '../math/noise'
import { createSurfaceMaterial } from '../materials'
import { seededRandom } from '../seeded-random'
import { waitingRoom } from './geometry/packet-office'
import { ferryTerminal } from '../world'
import { ferryYard, rampDeck, yardDrop } from '../worlds/starter/ferry-terminal'
import { ferryYardModel as model } from './geometry/ferry-terminal-model'
import { quay } from './geometry/quay'
import { facetBatch, type Corner } from './stone-facets'

const half = 0.5
const p = quay.paving
type Batch = ReturnType<typeof facetBatch>

function rgb(tone: string): Corner {
  const { r, g, b } = Color3.FromHexString(tone)
  return [r, g, b]
}

// Shade across joints on the way from the apron to the two old
// tracks. No additional blended planes in the path of a low camera.
function wear([x, , z]: Corner): Corner {
  const wobble = valueNoise(x, z, p.line, p.seed, p.reach, false)
  const tooth = valueNoise(x, z, p.repeat, p.seed, p.repeat, false)
  const centre = x < ferryYard.minX ? ferryTerminal.x : yardDrop.x
  const path = Math.abs(x - centre + (wobble - half) * p.reach)
  const worn = Math.max(0, 1 - Math.abs(path - p.wheel) / p.reach)
  const gain = p.light - p.rut * worn + (tooth - half) * p.wash + (wobble - half) * p.shift
  return [gain, gain, gain]
}

function course(bank: Batch, random: () => number, left: number, right: number, front: number, back: number, y: number, edge: boolean) {
  const shades = edge ? p.setts : p.hues
  const side = rgb(p.side)
  let west = left
  while (west < right) {
    const run = (edge ? p.length : p.width) + (random() - half) * p.drift
    const east = right - west - run < p.drift ? right : west + run
    const a = west + p.seam, b = east - p.seam
    const l = front + p.seam, r = back - p.seam
    const cap = p.nick * random(), chip = p.chip * random()
    const top: Corner[] = [[a + cap, y, l], [b - chip, y, l], [b, y, l + chip], [b, y, r - cap], [b - chip, y, r], [a + chip, y, r], [a, y, r - chip], [a, y, l + cap]]
    const dye = rgb(shades[Math.floor(random() * shades.length)])
    const middle: Corner = [(a + b) * half, y, (l + r) * half]
    for (const [k, pt] of top.entries()) {
      const next = top[(k + 1) % top.length]
      bank.face([pt, next, middle], dye)
      bank.face([next, pt, [pt[0], y - p.lip, pt[2]], [next[0], y - p.lip, next[2]]], side)
    }
    west = east
  }
}

function scuff(bank: Batch, random: () => number, x: number, z: number, length: number, vertical: boolean) {
  const y = model.pad.height + p.thin
  const dye = rgb(p.paint)
  const point = (a: number, w: number): Corner => vertical ? [x - w, y, z + a] : [x + a, y, z + w]
  for (let begin = p.start; begin + p.length < length; begin += p.length + p.gap) {
    const stride = p.length / p.chunks
    for (let i = 0; i < p.chunks; i++) {
      if (random() < p.bond) continue
      const start = begin + i * stride
      const end = start + stride
      const top = p.fleck * random()
      bank.face([point(start, -p.line), point(end, -top), point(end, top), point(start, p.line)], dye)
    }
  }
}

export function harbourPaving(m: MeshFactory) {
  const bank = facetBatch(p.repeat, wear)
  const random = seededRandom(p.seed)
  const { minX, maxX, minZ, maxZ } = ferryYard
  const depth = maxZ - minZ, width = maxX - minX
  m.box(minX + width * half, -p.under, minZ + depth * half, width, model.pad.height / half, depth, p.grout, undefined, false)
  let front = minZ
  for (const [i, d] of p.widths.entries()) {
    const back = i === p.widths.length - 1 ? maxZ : front + d
    course(bank, random, minX, maxX, front, back, model.pad.height, d < p.drift)
    front = back
  }
  const room = waitingRoom.site
  course(bank, random, room.x - room.w * half, room.x + room.w * half, room.z + room.d * half, minZ, model.pad.height, true)
  const { x, z, width: ramp } = ferryTerminal
  front = rampDeck.near
  for (const [i, d] of p.approach.entries()) {
    const back = i === p.approach.length - 1 ? z : front + d
    course(bank, random, x - ramp * half, x + ramp * half, front, back, p.rise, d < p.drift)
    front = back
  }
  const flags = bank.mesh(m, 'Old quay · dressed wheel tracks', createSurfaceMaterial(m.scene, 'concrete', p.flags.tint, p.flags))
  const line = facetBatch()
  const stroke = seededRandom(p.strokeSeed)
  for (const at of [minZ + p.start, maxZ - p.start]) scuff(line, stroke, minX, at, width, false)
  scuff(line, stroke, maxX - p.start, minZ, depth, true)
  line.mesh(m, 'Last season’s landing lines', m.paint('#ffffff'))
  return flags
}
