import { crewArmClothing } from './geometry/crew-clothing.ts'
import { swimShoulder } from './geometry/crew-swim-arm.ts'
import { craft } from './geometry/crew-craft.ts'

const p = craft.palm
export const palmRings = [[...crewArmClothing.forearm[0], swimShoulder.softness, 0], ...p.rings] as const
const stride = 3
const zAxis = 2
const halves = 2
const circle = halves * Math.PI
const opening = p.opening
const sectionAngle = Math.PI / p.sections
const angles = Array.from({ length: p.sections }, (_, i) => (halves * i - 1) * sectionAngle)
const cos = angles.map(Math.cos)
const sin = angles.map(Math.sin)
const thumbAngles = angles.map((_, i) => (halves * i - p.edge) * sectionAngle)
const thumbX = thumbAngles.map(Math.cos), thumbY = thumbAngles.map(Math.sin)

// Stitch the open edges together. The same indices close both sides of
// each web, so the fingers share their roots even at full extension.
function stitch(indices: number[], a: number[], b: number[], thumb = false) {
  for (let j = 0; j < b.length; j++) {
    if (thumb && j >= opening.first && j < opening.last) continue
    const next = (j + 1) % b.length
    indices.push(a[j], b[j], a[next], a[next], b[j], b[next])
  }
}

function digit(vertices: number[], indices: number[], web: number[], count: number) {
  const offset = vertices.length
  let row = web
  for (let k = 0; k < count; k++) {
    const loop = Array.from({ length: p.sections }, () => vertices.push(0, 0, 0) / stride - 1)
    stitch(indices, row, loop)
    row = loop
  }
  const tip = vertices.push(0, 0, 0) / stride - 1
  for (let j = 0; j < row.length; j++) indices.push(row[j], tip, row[(j + 1) % row.length])
  return offset
}

function heel(vertices: number[], indices: number[], weights: number[]) {
  const rows: number[][] = []
  for (const [k, [y, x, z, w, d, power, weight]] of palmRings.entries()) {
    const row: number[] = []
    for (let j = 0; j < p.sides; j++) {
      if (k > opening.top && k < opening.bottom && j > opening.first && j < opening.last) {
        row.push(-1)
        continue
      }
      const theta = circle * (j - p.edge) / p.sides
      const u = Math.cos(theta), v = Math.sin(theta)
      row.push(vertices.length / stride)
      weights.push(weight)
      if (k === palmRings.length - 1) {
        const column = j <= p.sections ? j : j <= p.sides - p.edge ? p.sides - p.edge - j : j - p.littleEdge
        const [back, palm, height, span] = p.web[column]
        vertices.push(j <= p.sections ? back : palm, height, span)
      }
      else {
        vertices.push(x + w * Math.sign(u) * Math.abs(u) ** power, y, z + d * Math.sign(v) * Math.abs(v) ** power)
      }
    }
    if (k) stitch(indices, rows[k - 1], row, k > opening.top && k <= opening.bottom)
    rows.push(row)
  }
  const { top, bottom, first, last } = opening
  const thumb = [...rows[top].slice(first, last + 1), rows[top + 1][last], ...rows[bottom].slice(first, last + 1).reverse(), rows[top + 1][first]]
  return { thumb, knuckles: rows[rows.length - 1] }
}

function fingers(vertices: number[], indices: number[], row: number[]) {
  // Around the little-finger edge, across three shared saddles, then
  // around the index. Each loop has two dorsal, four side, two palm
  // and four return edges.
  const bridges = [[row[0], ...row.slice(-p.edge).reverse()]]
  for (let i = 1; i < p.fingers.length; i++) {
    const j = halves * i
    const [back, inside, y, z] = p.web[j]
    const bridge = [row[j]]
    for (let k = 1; k < p.edge; k++) {
      const t = k / p.edge
      bridge.push(vertices.length / stride)
      vertices.push(back + (inside - back) * t, y + p.saddle * Math.sin(Math.PI * t), z)
    }
    bridge.push(row[p.sides - p.edge - j])
    bridges.push(bridge)
  }
  bridges.push(row.slice(p.sections - p.edge, p.sections + 1))
  return p.fingers.map((_, i) => {
    const j = halves * i + 1
    const loop = [row[j - 1], row[j], ...bridges[i + 1], row[p.sides - p.edge - j], ...bridges[i].slice(1).reverse()]
    return digit(vertices, indices, loop, p.pad.length)
  })
}

function finger(vertices: number[], offset: number, index: number, grip: number, fan: number) {
  const [baseX, baseY, baseZ, length, radius, drift, spread, bias] = p.fingers[index]
  const angle = drift + fan * spread
  const across = Math.sin(angle), down = Math.cos(angle)
  let x: number = baseX, y: number = baseY, z: number = baseZ, at = offset
  let previous = 0, flex = 0
  for (let k = 0; k <= p.pad.length; k++) {
    const tip = k === p.pad.length
    const [distance, relaxed, closed, thickness, width] = p.pad[tip ? k - 1 : k]
    const next = relaxed + bias * (1 - fan) + (closed - relaxed) * grip
    const middle = k ? (next + flex) / halves : next
    const end = tip ? 1 : distance
    const step = length * (end - previous)
    x -= step * Math.sin(middle) * down
    y -= step * Math.cos(middle) * down
    z += step * across
    previous = end
    flex = next
    if (tip) {
      vertices[at] = x
      vertices[at + 1] = y
      vertices[at + zAxis] = z
      break
    }
    const a = Math.cos(next), b = Math.sin(next)
    for (let j = 0; j < p.sections; j++) {
      const u = cos[j] * radius * thickness, v = sin[j] * radius * width
      vertices[at++] = x + a * u + b * across * v
      vertices[at++] = y - b * u + a * across * v
      vertices[at++] = z + down * v
    }
  }
}

// Orient each thumb section across the curved path of its pad.
// Holding the reference across the nail prevents rolling at opposition.
function thumbPad(vertices: number[], offset: number, path: number[], grip: number, spread: number) {
  for (let k = 0; k < p.thumb.length; k++) {
    const row = p.thumb[k]
    for (let j = 0; j < stride; j++) {
      path[k * stride + j] = row[j] + grip * (row[j + stride] - row[j]) + spread * (row[j + halves * stride] - row[j])
    }
  }
  let at = offset
  for (let k = 0; k < p.thumb.length; k++) {
    const i = k * stride
    const a = Math.max(0, i - stride), b = Math.min(path.length - stride, i + stride)
    const dx = path[b] - path[a], dy = path[b + 1] - path[a + 1], dz = path[b + zAxis] - path[a + zAxis]
    const scale = 1 / Math.hypot(dx, dy, dz)
    const tx = dx * scale, ty = dy * scale, tz = dz * scale
    const h = p.thumbSlope
    const length = Math.hypot(h * ty, tz - h * tx, ty)
    const ux = -h * ty / length, uy = (h * tx - tz) / length, uz = ty / length
    const radius = p.thumb[k][p.thumbSize]
    for (let j = 0; j < p.sections; j++) {
      const u = -thumbX[j] * radius, v = -thumbY[j] * radius
      vertices[at++] = path[i] + u * ux + v * (ty * uz - tz * uy)
      vertices[at++] = path[i + 1] + u * uy + v * (tz * ux - tx * uz)
      vertices[at++] = path[i + zAxis] + u * uz + v * (tx * uy - ty * ux)
    }
    if (k === p.thumb.length - 1) {
      vertices[at++] = path[i] + tx * p.thumbTip
      vertices[at++] = path[i + 1] + ty * p.thumbTip
      vertices[at++] = path[i + zAxis] + tz * p.thumbTip
    }
  }
}

// Ease the heel into the mobile thumb mound. Cache the small one-ring
// neighbourhood once, then relax the junction after both parts turn.
function thumbWeb(vertices: number[], indices: number[], thumb: number[], start: number) {
  const rim = thumb.concat(Array.from({ length: p.sections * halves }, (_, i) => start / stride + i))
  const lookup = new Map(rim.map((v, i) => [v, i]))
  const neighbours: number[][] = rim.map(() => [])
  for (let i = 0; i < indices.length; i += stride) {
    for (let j = 0; j < stride; j++) {
      const row = lookup.get(indices[i + j])
      if (row !== undefined) neighbours[row].push(indices[i + (j + 1) % stride] * stride)
    }
  }
  const next = new Float32Array(rim.length * stride)
  return () => {
    for (let pass = 0; pass < p.smooth; pass++) {
      for (let i = 0; i < rim.length; i++) {
        const row = neighbours[i]
        for (let j = 0; j < stride; j++) {
          let sum = 0
          for (let k = 0; k < row.length; k++) sum += vertices[row[k] + j]
          const v = vertices[rim[i] * stride + j]
          next[i * stride + j] = v + p.ease * (sum / row.length - v)
        }
      }
      for (let i = 0; i < rim.length; i++) {
        for (let j = 0; j < stride; j++) vertices[rim[i] * stride + j] = next[i * stride + j]
      }
    }
  }
}

export function handSurface(side: number) {
  const vertices: number[] = [], indices: number[] = [], weights: number[] = []
  const { thumb, knuckles } = heel(vertices, indices, weights)
  const starts = fingers(vertices, indices, knuckles)
  const thenar = digit(vertices, indices, thumb, p.thumb.length)
  const ease = thumbWeb(vertices, indices, thumb, thenar)
  const path = new Array<number>(p.thumb.length * stride)
  const rest = vertices.slice(0, starts[0])
  if (side < 0) indices.reverse()

  function pose(grip: number, spread: number, point: number, turn: number, bend: number) {
    for (let i = 0; i < rest.length; i++) vertices[i] = rest[i]
    for (let i = 0; i < starts.length; i++) {
      const curl = i === starts.length - 1 ? grip * (1 - point) : grip + (1 - grip) * point * p.pointCurl
      finger(vertices, starts[i], i, curl, spread * (1 - curl))
    }
    thumbPad(vertices, thenar, path, grip, spread * (1 - grip))
    const [px, py, pz] = p.pivot
    let previous = -1, a = 1, b = 0, c = 1, d = 0
    for (let i = 0; i < vertices.length; i += stride) {
      const weight = weights[i / stride] ?? 1
      if (weight !== previous) {
        previous = weight
        a = Math.cos(bend * weight)
        b = Math.sin(bend * weight)
        c = Math.cos(turn * weight)
        d = Math.sin(turn * weight)
      }
      const x = vertices[i] - px, y = vertices[i + 1] - py, z = vertices[i + zAxis] - pz
      const curled = a * x + b * y
      vertices[i] = side * (px + c * curled + d * z)
      vertices[i + 1] = py - b * x + a * y
      vertices[i + zAxis] = pz - d * curled + c * z
    }
    ease()
  }
  pose(0, 0, 0, 0, 0)
  return { vertices, indices, pose }
}
