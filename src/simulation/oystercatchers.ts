import { blend, clamp, hash } from '../math/noise.ts'
import { smoothstep } from '../math/smoothstep.ts'
import type { Player } from '../protocol.ts'
import { groundHeight } from '../terrain.ts'
import { daylight } from '../weather.ts'
import { distance, type Point } from '../world.ts'
import { coastalForagers, strand as s } from '../worlds/starter/layout/wildlife.ts'
import { strandPoint, strandsNear, type Strand } from './strand.ts'

const { walker, gait } = coastalForagers
const sides = 2
const laneEnd = s.segments * s.pace

export function strandFlock(strip: Strand) {
  if (hash(strip.key, 0, s.seed) < 1 - s.occupied) return 0
  return hash(strip.key, 1, s.seed) < s.pair ? sides : 1
}

// Stop to probe, move a few paces, then turn towards the wash. Each
// destination is an address on the contour, not a straight chord through it.
function stroll(strip: Strand, time: number, index: number, side: number) {
  const phase = hash(strip.key, index, s.seed + 1)
  const beat = (time / s.cycle + phase) * (1 + phase * s.paceBias)
  const turn = Math.floor(beat)
  const t = beat - turn
  const stop = (n: number) => side * s.offset + (hash(strip.key + index, n, s.seed) * sides - 1) * s.excursion
  const from = stop(turn), to = stop(turn + 1)
  const walking = 1 - s.wait
  const along = blend(from, to, smoothstep(t / walking))
  const step = Math.min(smoothstep(t / s.turns), smoothstep((walking - t) / s.turns))
  return { along, step, stride: clamp(Math.abs(to - from) * step / (walking * s.cycle * gait.walkSpeed)), phase, sign: Math.sign(to - from) }
}

function forage(strip: Strand, index: number, pair: boolean, time: number, visitors: readonly Visitor[]) {
  const side = index ? 1 : -1
  const walk = stroll(strip, time, index, pair ? side : 0)
  const base = strandPoint(strip, walk.along)
  const floor = groundHeight(base)
  let wary = 0, flee = 0
  for (const p of visitors) {
    // Keep a walker present through takeoff and landing. A glider
    // high overhead has no effect, even when directly above the bird.
    const d = Math.hypot(distance(p, base), (p.y ?? floor) - floor)
    wary = Math.max(wary, smoothstep((s.watch - d) / (s.watch - walker.alertRange)))
    flee = Math.max(flee, smoothstep(1 - d / s.watch))
  }
  // A passing walker should cause a short sidestep. Pulling a bird to
  // the end of its run made it skate metres in a fraction of a second.
  const along = walk.along + side * Math.min(s.sidestep, laneEnd - side * walk.along) * flee
  const point = strandPoint(strip, along, s.nudge * flee)
  const normal = Math.atan2(-strip.inward.x, -strip.inward.z)
  const look = Math.sin(time * s.turns + walk.phase * Math.PI) * s.easterly
  const step = blend(look, -walk.sign * s.seaward, walk.step)
  const heading = normal + blend(step, -side * s.check, wary)
  const activity = wary > s.reluctance ? 'alert' : walk.stride > s.pause ? 'walking' : 'probing'
  return {
    ...point,
    y: groundHeight(point),
    heading,
    activity,
    key: strip.key,
    first: !index,
    id: 'shore-' + strip.key + '/' + index,
    home: { x: strip.x, z: strip.z },
    phase: walk.phase * s.cycle,
    stride: walk.stride * (1 - flee),
  }
}

// No new snapshot or wandering timer. Both clients, the host's sighting
// check and the map use the same pose at the same clock and visitor positions.
type Visitor = Point & Partial<Pick<Player, 'connected' | 'y' | 'sleeping' | 'seat'>>
export function shorebirds(at: Point, time: number, hour: number, players: readonly Visitor[]) {
  if (daylight(hour) < s.flightLight) return []
  const visitors = players.filter((p) => p.connected !== false && !p.sleeping && !p.seat)
  const birds = []
  for (const strip of strandsNear(at)) {
    const count = strandFlock(strip)
    for (let i = 0; i < count; i++) birds.push(forage(strip, i, count > 1, time, visitors))
  }
  return birds
}
