import { loft, loftFloor } from './assets/geometry/boat-loft.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './interactions/definition.ts'
import type { Player, Snapshot } from './protocol.ts'
import { nextDawn } from './weather.ts'
import { distance } from './world.ts'

const { x, z, line, berth, marks, davit: d } = loft
const half = 0.5
export const sides = [-1, 1] as const
export const loftDeck = { ...loftFloor.ground, x, z: z + loftFloor.ground.z }
const loftWall = { x, z, ...loft.wall }
export const berths = sides.map((sign) => ({ ...berth, x: x + sign * berth.offset, z: z + berth.z }))
export const cleats = sides.map((sign) => ({ x: x + sign * line.x, z: z + line.z }))
export const loftFootprints = [loftWall, ...berths]

// Measure from the available edge of the mattress. A radial test at the
// centre makes both footboards unreachable behind their own colliders.
export function besideBerth(player: Pick<Player, 'x' | 'z'>, bed: Pick<typeof berths[number], 'x' | 'z'> & { w: number, d: number, reach: number }) {
  const dx = Math.max(0, Math.abs(player.x - bed.x) - bed.w * half)
  const dz = Math.max(0, Math.abs(player.z - bed.z) - bed.d * half)
  return Math.hypot(dx, dz) < bed.reach - bed.w * half
}

export function onLine(player: Pick<Player, 'x'>, at: { x: number }) {
  return Math.abs(player.x - at.x) <= line.thumb
}

export interface Lantern {
  rung: number
  flags: number[]
  // Each catch keeps a handprint from both sides of the hull.
  hands: number[][]
  voyages: number
  first?: number
  passenger?: 'aboard' | 'landed' | 'home'
}
export interface Line {
  height: number
  speed: number
  paid: number
  last?: number
  owner?: number
  strike?: number
}
export interface Rig {
  lines: Line[]
  still: number
  chime?: number
  landing?: number
}
export const newLantern = (): Lantern => ({ rung: 0, flags: [0, 1], hands: [], voyages: 0 })
export const rigActions = {
  'take-line': 'default',
  'tie-line': 'default',
  'choose-flag': 'default',
  'launch-again': 'default',
  'lower-boat': 'default',
} as const satisfies InteractionPolicies
export type RigAction = keyof typeof rigActions

export const buttonVisit = {
  after: 'loft:crossing',
  label: 'Next dawn',
  ready: (lantern: Lantern, clock: number) => lantern.rung === marks.length && lantern.first !== undefined && clock >= nextDawn(lantern.first),
}

export function onCabin(lantern: Lantern, clock: number) {
  return lantern.passenger === 'aboard' || (!lantern.passenger && buttonVisit.ready(lantern, clock))
}

export function lights(lantern: Lantern) {
  return lantern.passenger === 'aboard' ? loft.lower : marks
}

export function createRig(rung: number, passenger?: Lantern['passenger']): Rig {
  const lines = sides.map((_, i) => {
    const corner = passenger === 'aboard' && rung === 0 ? marks.length : rung
    const comingDown = passenger === 'aboard' ? rung > 0 : passenger === 'landed'
    const height = (comingDown ? loft.lower : marks)[corner - 1]?.[i] ?? d.base
    return { height, speed: 0, paid: height }
  })
  return { lines, still: 0 }
}

export function aligned(end: Line, target: number) {
  return Math.abs(end.height - target) <= d.play
}

export function tension(end: Line, index: number, player: Player) {
  return end.paid + (distance(player, cleats[index]) - d.minReach) * d.travel
}

export function lineInHand(rig: Rig | undefined, id: number) {
  return rig?.lines.findIndex((end) => end.owner === id) ?? -1
}

function instruction(rig: Rig, index: number, lantern: Lantern) {
  const targets = lights(lantern)[lantern.rung], end = rig.lines[index]
  const other = 1 - index
  if (aligned(end, targets[index])) {
    if (aligned(rig.lines[other], targets[other])) return 'Hold steady together'
    return rig.lines[other].owner === undefined ? 'Ready, try the other end' : 'Steady! Watch the other end'
  }
  return end.height > targets[index] ? 'Walk closer to lower' : 'Step back to lift'
}

export function rigInteractions(state: Snapshot, player: Player): InteractionOption<RigAction>[] {
  const rig = state.rig
  if (!rig || !state.greenLife || !player.grounded || player.truckSurface || player.onBed || player.casting) return []
  const index = lineInHand(rig, player.id)
  const lantern = state.greenLife.lantern ?? newLantern()
  const { rung, flags } = lantern
  if (index >= 0) return [{
    action: 'tie-line',
    subject: index,
    key: 'E',
    name: 'Weather Boat',
    label: instruction(rig, index, lantern) + ' · Tie off',
  }]
  if (distance(player, loft) > line.release || player.z >= z) return []
  const options: InteractionOption<RigAction>[] = []
  const finished = rung === marks.length
  for (const [i, at] of cleats.entries()) {
    if (rig.lines[i].owner !== undefined || distance(player, at) > line.reach) continue
    const name = loft.knots[i]
    const next = loft.flags[(flags[i] + 1) % loft.flags.length].name
    const label = finished ? 'Fly ' + next : 'Take ' + name.toLowerCase() + ' line'
    options.push({ action: finished ? 'choose-flag' : 'take-line', subject: i, key: 'E', name: 'Weather Boat', label, at: aimedAt(at, line.h), radius: line.thumb })
  }
  const center = { x, z: z + line.z }
  if (finished && Math.abs(player.x - x) < line.x * half && distance(player, center) <= line.reach) {
    const kitten = onCabin(lantern, state.islandTime)
    options.unshift({ action: kitten ? 'lower-boat' : 'launch-again', key: 'E', name: 'Weather Boat', label: kitten ? 'Help the kitten down' : 'Sail it again', at: aimedAt(center, line.h), radius: line.thumb })
  }
  return options.sort((a, b) => distance(a.at!, player) - distance(b.at!, player))
}
