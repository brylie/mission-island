import { windfish as w } from './assets/geometry/windfish.ts'
import { finsReady } from './diving.ts'
import type { InteractionOption, InteractionPolicies } from './interactions/definition.ts'
import type { Player, Snapshot } from './protocol.ts'
import { distance, type Point } from './world.ts'
import { calendarRate } from './weather.ts'

export const fishActions = {
  'take-fish-line': 'default',
  'slip-fish-line': 'default',
} as const satisfies InteractionPolicies
export type FishAction = keyof typeof fishActions
export type Bridle = 0 | 1
export const bridles = [0, 1] as const
export interface WindDrum {
  paid: number
  by?: number
  name?: string
  boat?: boolean
}
export interface Windfish {
  ends: [WindDrum, WindDrum]
  shared?: boolean
  up?: number
  told?: number
}

// The drums stay where the crew left them, but a grip is only live until
// release, role change, loss of a connection or a fresh host.
export interface Grip {
  by: number
  from: 'boat' | 'surface' | 'deep'
  travel: number
  start: number
}
export type Sheets = [Grip | null, Grip | null]
export function bareFish(): Windfish {
  return { ends: [{ paid: 0 }, { paid: 0 }] }
}

export function fairlead(side: Bridle) {
  const ring = w.lines[side]
  return { x: w.site.x + ring.x, z: w.site.z + ring.z }
}

export function windlass(player: Player) {
  if (player.sleeping || !player.connected || player.casting) return
  if (player.seat === 'port' || player.seat === 'starboard') return 'boat'
  if (player.seat || !player.swimming) return
  return (player.under ?? 0) >= w.reach.drop ? 'deep' : 'surface'
}

export function towPoint(state: Snapshot, player: Player) {
  return player.seat ? state.skiff : player
}

function fishBite(state: Snapshot, player: Player, side: Bridle) {
  const mode = windlass(player)
  if (mode === 'boat' && Math.abs(state.skiff.speed) > w.reach.maxSpeed) return false
  if (!mode || (mode === 'deep') !== (side === 0)) return false
  const to = distance(towPoint(state, player), fairlead(side))
  return to < (mode === 'boat' ? w.reach.boat : side ? w.reach.float : w.reach.diver)
}

export function fishOption(state: Snapshot, player: Player): InteractionOption<FishAction> | undefined {
  if (!finsReady(state)) return
  const tale = state.greenLife?.windfish
  if (tale?.up !== undefined) return
  for (const side of bridles) {
    const held = state.sheets?.[side]
    if (held?.by !== player.id) continue
    const action = held.from === 'boat' ? 'Paddle away' : w.lines[side].job
    return { action: 'slip-fish-line', subject: side, key: 'E', name: w.lines[side].label, label: action + ' · let go' }
  }
  for (const side of bridles) {
    if (state.sheets?.[side] || tale?.ends[side].paid === 1 || !fishBite(state, player, side)) continue
    return { action: 'take-fish-line', subject: side, key: 'E', name: w.lines[side].label, label: w.lines[side].take }
  }
}

// An eye follows the nose of the swimmer or the centre of the hull. The
// drum has a ratchet. Coming closer creates slack instead of reversing it.
export function layOut(grip: Grip, anchor: Point, at: Point, dt: number) {
  const length = distance(anchor, at)
  const travel = Math.min(Math.max(0, length - grip.start), w.haul.speed * dt)
  grip.start = Math.max(grip.start, length)
  grip.travel += travel
  return travel
}

export function flying(tale: Windfish | undefined, at: number, minutes?: number) {
  if (tale?.up === undefined) return 0
  return Math.min(1, Math.max(0, (at - tale.up) / calendarRate(minutes) / w.haul.rise))
}
