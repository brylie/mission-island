import { groundHeight } from '../terrain.ts'
import { woodland } from '../worlds/starter/layout/wildlife.ts'
import { distance, offset, type Pose } from '../world.ts'
import { smoothstep } from '../math/smoothstep.ts'
import type { BirdTree, FlightPoint } from '../woodland-sites.ts'

const wing = 0.43
const turn = 0.37
const launch = 0.78
const near = 1.48
const half = 0.5
const reach = 1.66
const glide = 0.24
const minimum = 0.97
const rise = 0.35
const { birds: b } = woodland

type Grip = FlightPoint & Pose

function shoulder(seat: Grip, climbs: boolean, trees: BirdTree[]) {
  if (climbs) return offset(seat, 0, -launch)
  const roost = trees.find((tree) => !distance(tree.perch, seat))
  if (!roost) return offset(seat, 0, launch)
  const heading = Math.atan2(seat.x - roost.plant.x, seat.z - roost.plant.z)
  return offset({ ...seat, heading }, 0, launch)
}

// A short tangent clear of the trunk leaves room to open the wings. If
// another seat lies behind that trunk, take the shorter side round it.
function crossing(a: Grip, c: Grip, climbs: boolean, trees: BirdTree[]) {
  const way = [shoulder(a, climbs, trees), shoulder(c, climbs, trees)]
  for (const { plant, stem } of trees) {
    const radius = stem[1].radius + wing
    const above = Math.min(a.y + distance(plant, a) * rise, c.y + distance(plant, c) * rise)
    const here = stem.reduce((best, part) => Math.abs(part.y - above) < Math.abs(best.y - above) ? part : best)
    for (let i = 1; i < way.length; i++) {
      const u = way[i - 1], v = way[i]
      const d = distance(u, v)
      if (!d) continue
      const x = (v.x - u.x) / d, z = (v.z - u.z) / d
      const along = (here.x - u.x) * x + (here.z - u.z) * z
      const gap = (here.x - u.x) * z - (here.z - u.z) * x
      if (along <= 0 || along >= d || Math.abs(gap) >= radius) continue
      const step = (gap < 0 ? 1 : -1) * radius * reach
      way.splice(i, 0, { x: here.x + z * step, z: here.z - x * step })
      break
    }
  }
  return [a, ...way, c]
}

function turnTo(a: number, b: number, ratio: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * smoothstep(ratio)
}

export function throughTrees(a: Grip, c: Grip, climbs: boolean, trees: BirdTree[]) {
  const route = crossing(a, c, climbs, trees)
  const segments = route.slice(1).map((end, i) => {
    const start = route[i]
    const course = Math.atan2(end.x - start.x, end.z - start.z)
    return { start, end, course, length: distance(start, end) }
  }).filter((part) => part.length > 0)
  if (segments.length > 1) {
    const last = segments.length - 1
    segments[0].course = segments[1].course
    segments[last].course = segments[last - 1].course
  }
  const takeOff = segments[0].course
  const touchDown = segments[segments.length - 1].course
  const depart = turnTo(takeOff, a.heading, 1) - takeOff
  const arrive = turnTo(touchDown, c.heading, 1) - touchDown
  const length = segments.reduce((s, part) => s + part.length, 0)
  const speed = climbs ? b.flutter : b.glide
  const duration = Math.max(minimum, Math.hypot(length, c.y - a.y) / speed)
  const arc = Math.min(b.swoop, rise * length)
  // A leaning trunk on an uphill face can put the feet below the
  // cruising floor. Ease the height rule to meet the actual foothold.
  const leaving = Math.max(0, groundHeight(a) + b.approach - a.y)
  const landing = Math.max(0, groundHeight(c) + b.approach - c.y)
  function sample(age: number) {
    const t = Math.min(1, age / duration)
    const at = t * length
    let along = at
    let i = 0
    while (along > segments[i].length && i < segments.length - 1) along -= segments[i++].length
    const { start, end, course, length: span } = segments[i]
    const mix = (x: number, z: number) => x + (z - x) * along / span
    const x = mix(start.x, end.x), z = mix(start.z, end.z)
    const lower = leaving * (1 - smoothstep(age / glide)) + landing * (1 - smoothstep((duration - age) / glide))
    const y = Math.max(groundHeight({ x, z }) + b.approach - lower, a.y + (c.y - a.y) * t + arc * Math.sin(Math.PI * t))
    const offsetTurn = Math.min(near, span * half)
    const incoming = turnTo(segments[i - 1]?.course ?? course, course, half + half * along / offsetTurn)
    const tangent = turnTo(incoming, segments[i + 1]?.course ?? course, half + half * (along - span) / offsetTurn)
    const heading = tangent + depart * (1 - smoothstep(age / turn)) + arrive * (1 - smoothstep((duration - age) / turn))
    const spread = smoothstep(Math.min(age, duration - age) / glide)
    return { x, y, z, heading, spread, speed }
  }
  return { sample, duration }
}
