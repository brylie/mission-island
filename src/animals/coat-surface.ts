import type { AnimalJoint, AnimalModel } from './animal-catalog.ts'
import type { CoatBinding, CoatSection, CoatRecipe, Marking } from './coat-recipe.ts'
import { subdivide } from '../math/subdivision.ts'
import { smoothstep } from '../math/smoothstep.ts'

const ringSize = 16
const radius = 2
const sides = 2
const half = ringSize / sides
const outer = 1
const inner = outer - radius - radius
const fullTurn = Math.PI + Math.PI
const underside = -0.57
const feather = 0.21
const stride = 3
const skinLimit = 4
const slot = 6
const red = 65536
const green = 256
const channel = 255
const radix = 16
const weightFloor = 0.00001
const wrap = (i: number) => (i + ringSize) % ringSize
const across = Array.from({ length: ringSize }, (_, i) => i)

function pigment(hex: string) {
  const value = Number.parseInt(hex.slice(1), radix)
  return [Math.floor(value / red), Math.floor(value / green) % green, value % green]
}

function sleeve(station: number, sign: number, rows: number[][]) {
  const loop: number[] = []
  function corner(a: number, b: number) {
    loop.push(rows[station + a][wrap(sign > 0 ? b : half - b)])
  }
  // Start at the outside of the shoulder, advance towards the head,
  // then under the ribs and back up the flank.
  for (let i = 0; i < radius; i++) corner(i, outer)
  for (let i = outer; i > inner; i--) corner(radius, i)
  for (let i = radius; i > -radius; i--) corner(i, inner)
  for (let i = inner; i < outer; i++) corner(-radius, i)
  for (let i = -radius; i < 0; i++) corner(i, outer)
  return loop
}

function channels(joints: Readonly<Record<string, AnimalJoint>>, binding: CoatBinding, side: string, order: string[]) {
  const [a, b, weight] = typeof binding === 'string' ? [binding, binding, 0] : binding
  const values = Array<number>(order.length).fill(0)
  const index = (name: string) => {
    const key = joints[name]?.mirrored ? name + '.' + side : name
    const slot = order.indexOf(key)
    if (slot < 0) throw new Error('Missing coat joint ' + key)
    return slot
  }
  values[index(a)] += 1 - weight
  values[index(b)] += weight
  return values
}

// Punch two matching openings for each pair of legs, then share their
// edge loops. A knee can bend without pulling a ball out of a socket.
function cage(model: AnimalModel, coat: CoatRecipe, order: string[]) {
  const vertices: number[][] = [], faces: number[][] = []
  function section(ring: CoatSection, side: string, sign: number, x: number, dy: number, dz: number) {
    const [y, z, width, depth, pitch, joints, dye = 'coat', pale = dye, seam = underside] = ring
    const weights = channels(model.joints, joints, side, order)
    const back = pigment(model.paint[dye]), belly = pigment(model.paint[pale])
    return across.map((i) => {
      const angle = fullTurn * i / ringSize
      const axis = Math.sin(angle), rise = depth * axis
      const blend = smoothstep((seam - axis + feather) / (feather + feather))
      const colour = back.map((c, j) => (c + (belly[j] - c) * blend) / channel)
      return vertices.push([
        sign * (x + width * Math.cos(angle)),
        dy + y + rise * Math.cos(pitch),
        dz + z - rise * Math.sin(pitch),
        ...colour,
        ...weights,
      ]) - 1
    })
  }
  function sew(from: number[], to: number[], sign: number, cut: boolean) {
    for (const i of across) {
      const next = wrap(i + 1)
      if (cut && (i >= wrap(inner) || i < outer || (i >= half - outer && i < half - inner))) continue
      const face = [from[i], to[i], to[next], from[next]]
      faces.push(sign > 0 ? face : face.reverse())
    }
  }
  const spine = coat.spine.map((s) => section(s, '', 1, 0, model.joints.body.pivot[1], 0))
  const limbs = Object.values(coat.limbs)
  for (let i = 1; i < spine.length; i++) {
    sew(spine[i - 1], spine[i], 1, limbs.some(({ station }) => i > station - radius && i <= station + radius))
  }
  faces.push(spine[0], spine.at(-1)!.slice().reverse())
  for (const [leg, { station, sections }] of Object.entries(coat.limbs)) {
    const [x, , z] = model.joints[model.legs[leg].upper].pivot
    for (const sign of [-1, 1]) {
      let row = sleeve(station, sign, spine)
      for (const shape of sections) {
        const next = section(shape, sign < 0 ? 'left' : 'right', sign, x, 0, z)
        sew(row, next, sign, false)
        row = next
      }
      faces.push(sign > 0 ? row.slice().reverse() : row)
    }
  }
  // Discard the interior of each opening, including its unused vertices.
  const used = [...new Set(faces.flat())]
  const index = new Map(used.map((id, i) => [id, i]))
  return subdivide(used.map((id) => vertices[id]), faces.map((face) => face.map((id) => index.get(id)!)))
}

// Broken, directional strokes in the undeformed coat. The hair follows
// the skin when the animal moves. No texture fetch or per-frame noise.
const down = 1.74
const flankSlope = 0.39
const firstBand = 36
const secondBand = 71
const along = 12
const bend = 5
const grain = 0.046
const gloss = 0.027
const warmth = 0.83
const cool = 0.74
function brush(row: number[], height: number) {
  const [x, y, z, r, g, b] = row
  const crest = Math.min(1, y / height)
  const slope = (y + Math.abs(x) * flankSlope) / height
  const lay = slope * crest - z * (1 - crest)
  const fall = Math.cos(z * bend + down * slope)
  const stroke = Math.sin(lay * firstBand + fall - z * along)
  const strokes = grain * stroke + gloss * Math.cos(secondBand * lay + stroke - z * bend + x * along)
  return [r * (1 + strokes * warmth), g * (1 + strokes), b * (1 + strokes * cool)]
}

// A broken surface for thick fleece. Displace only the torso above the
// knees, in bind space. Shared seam vertices deform with the skeleton.
const curlY = 28
const curlZ = 43
const curlX = 41
const fluff = 0.0065
const crease = 0.095
const throat = 0.476
const lock = 0.17
const hairline = 0.364
const depth = 0.24
const hip = 0.328
const skirt = 0.388
const nextLock = 1.51
function fleece(row: number[], height: number) {
  const [x, y, z] = row
  const weight = smoothstep((y - skirt) / lock) * smoothstep((throat - z) / lock)
  const twist = Math.cos(z * curlZ + nextLock * Math.sin(y * curlY))
  const tuft = Math.sin(y * curlY + x * curlX) * twist * weight
  row[0] += fluff * tuft * x / depth
  row[1] += fluff * tuft * (y - height) / depth
  row[2] += fluff * tuft * (z - hip) / hairline * Math.max(0, -z)
  return 1 + crease * (tuft - weight)
}

const border = 0.43
function stencil(model: AnimalModel, patch: Marking) {
  const { at, radii, pitch = 0, taper = 0, bothSides, paint } = patch
  const sin = Math.sin(pitch), cos = Math.cos(pitch)
  const dye = pigment(model.paint[paint]).map((v) => v / channel)
  return (row: number[]) => {
    const y = row[1] - at[1], z = row[2] - at[2]
    const dx = ((bothSides ? Math.abs(row[0]) : row[0]) - at[0] - taper * z) / radii[0]
    const dy = (y * cos + z * sin) / radii[1]
    const dz = (z * cos - y * sin) / radii[2]
    const weight = smoothstep((1 - dx * dx - dy * dy - dz * dz) / border)
    if (weight) dye.forEach((value, i) => {
      row[i + stride] += (value - row[i + stride]) * weight
    })
  }
}

export function coatSurface(model: AnimalModel, coat: CoatRecipe, order: string[]) {
  const { rows, triangles } = cage(model, coat, order)
  const positions: number[] = [], colours: number[] = [], weights: number[] = [], bones: number[] = []
  const marks = coat.markings?.map((mark) => stencil(model, mark))
  for (const row of rows) {
    if (marks) for (const apply of marks) apply(row)
    const tone = coat.fleece ? fleece(row, model.joints.body.pivot[1]) : 1
    positions.push(...row.slice(0, stride))
    colours.push(...brush(row, model.joints.body.pivot[1]).map((v) => v * tone), 1)
    const active = row.slice(slot).map((w, j) => ({ w, j })).filter(({ w }) => w > weightFloor)
    active.sort((a, b) => b.w - a.w)
    const sum = active.slice(0, skinLimit).reduce((s, entry) => s + entry.w, 0)
    for (let i = 0; i < skinLimit; i++) {
      weights.push((active[i]?.w ?? 0) / sum)
      bones.push(active[i]?.j ?? 0)
    }
  }
  return { positions, colours, weights, bones, triangles }
}
