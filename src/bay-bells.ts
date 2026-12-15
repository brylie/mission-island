import { bay } from './assets/geometry/bay-bells.ts'
import type { InteractionOption } from './interactions/definition.ts'
import type { Player, Snapshot } from './protocol.ts'
import { calendarRate } from './weather.ts'
import { distance, type Point } from './world.ts'

export type BayState = Pick<Snapshot, 'bellFloats' | 'players' | 'skiff' | 'dayMinutes' | 'islandTime' | 'ferryRepair'>

export interface BellCall { bell: number, by: number, at: number }
export interface BellNote extends BellCall {
  paddle: boolean
  tandem?: number
  guided?: number
}
export interface HomeTune {
  signal?: BellCall
  notes: BellNote[]
  refrain?: BellNote[]
  // The first complete tune stays at the loft, the newest one sails.
  first?: BellNote[]
}

const count = bay.stations.length
export function lastBell(tune?: HomeTune) {
  return tune?.notes.at(-1) ?? tune?.refrain?.at(-1)
}

export function song(notes: BellNote[]) {
  return notes.map(({ bell }) => bay.stations[bell].name).join(' · ')
}

const floatReach = 0.79
// The host moves the float as the bow reaches it. Pull it gently back
// toward its anchor between ticks. Use the previous lateral position to
// stay on the same side during a passage directly over the anchor.
export function settleBuoy(site: Point, state: BayState, previous = site) {
  const { spring, tie, bow, stern, slack } = bay.mooring
  const centre = { x: previous.x + (site.x - previous.x) * spring, z: previous.z + (site.z - previous.z) * spring }
  for (const p of state.players) {
    const nudge = bay.nudge * Math.max(0, 1 - (p.under ?? 0) / floatReach)
    if (!p.connected || !p.swimming || distance(centre, p) >= nudge) continue
    const theta = Math.atan2(centre.x - p.x, centre.z - p.z)
    centre.x = p.x + Math.sin(theta) * nudge
    centre.z = p.z + Math.cos(theta) * nudge
  }
  const boat = state.skiff
  const dx = centre.x - boat.x, dz = centre.z - boat.z
  const sin = Math.sin(boat.heading), cos = Math.cos(boat.heading)
  const length = dx * sin + dz * cos
  const beam = dx * cos - dz * sin
  const limit = length > 0 ? bow : stern
  const proximity = Math.max(0, Math.min(1, 1 + (limit - Math.abs(length)) / slack))
  const side = beam < -tie ? -1 : 1
  const offset = side * Math.max(0, bay.clearance * proximity - side * beam)
  centre.x += offset * cos
  centre.z -= offset * sin
  return centre
}

export function buoyPosition(index: number, state: BayState) {
  return state.bellFloats?.[index] ?? bay.stations[index]
}

export function signalPads(tune: HomeTune | undefined, player: Player): InteractionOption<'ferry-call'>[] {
  const options: InteractionOption<'ferry-call'>[] = []
  bay.stations.forEach(({ boardX: x, name }, bell) => {
    const at = { x, z: bay.deckZ, y: bay.plateY }
    if (distance(at, player) > bay.reach || tune?.notes.some((n) => n.bell === bell)) return
    if (tune?.signal?.bell === bell) return
    options.push({ action: 'ferry-call', key: 'E', name: name + ' bell', subject: bell, at, radius: bay.plateRadius, label: 'Light ' + name + ' for a swimmer or skiff' })
  })
  return options.sort((a, b) => distance(a.at!, player) - distance(b.at!, player))
}

export function bellGuide(tune?: HomeTune) {
  if (tune?.signal) return bay.stations[tune.signal.bell].name + ' is lit. Paddle or swim close to it to add a harmony.'
  if (tune?.notes.length) {
    const remaining = bay.stations.filter((_, i) => !tune.notes.some(({ bell }) => bell === i))
    return 'Hear ' + remaining.map(({ name }) => name).join(' and ') + ' by passing close. A friend on the ramp can light a bell.'
  }
  if (tune?.refrain) return 'Listen at the loft for your first tune. Try the bells in a different order whenever you like.'
  return 'Ring the three sea bells in any order. Swim or paddle close. A friend on the last plank can light the way.'
}

// One continuous shipping lane beyond the swimming and paddling boundary.
// The clock here counts real motion seconds, just like the rotating vanes.
export function packetPosition(seconds: number) {
  const f = bay.ferry
  const t = seconds * f.rate
  const dx = Math.cos(t) * f.width
  const dz = -Math.sin(t) * f.depth
  return { x: f.x + f.width * Math.sin(t), z: f.z + f.depth * Math.cos(t), yaw: Math.atan2(dz, -dx) }
}

export function bellPlayer(state: Pick<Snapshot, 'players'>, slot: number) {
  return state.players.find((player) => player.id === slot)?.name || 'Crew ' + (slot + 1)
}

function validCall(call: BellCall, start: number, now: number) {
  return call && Number.isInteger(call.bell) && call.bell >= 0 && call.bell < count && (call.by === 0 || call.by === 1)
    && Number.isFinite(call.at) && call.at >= start && call.at <= now
}

function validNotes(notes: BellNote[], start: number, now: number) {
  return Array.isArray(notes) && notes.length <= count && notes.every((n, i) => validCall(n, i ? notes[i - 1].at : start, now)
    && typeof n.paddle === 'boolean' && (n.tandem === undefined || (n.paddle && n.tandem === 1 - n.by))
    && (n.guided === undefined || n.guided === 0 || n.guided === 1))
  && new Set(notes.map((n) => n.bell)).size === notes.length
}

export function validTune(value: unknown, restoredAt: unknown, now: number): value is HomeTune | undefined {
  if (value === undefined) return true
  if (typeof restoredAt !== 'number' || typeof value !== 'object' || value === null) return false
  const { signal, first, refrain, notes } = value as HomeTune
  if (!validNotes(notes, restoredAt, now) || notes.length === count) return false
  if (signal !== undefined && (!validCall(signal, restoredAt, now) || notes.some((n) => n.bell === signal.bell))) return false
  if (first === undefined && refrain === undefined) return true
  return Boolean(first && refrain && validNotes(first, restoredAt, now) && first.length === count
    && validNotes(refrain, restoredAt, now) && refrain.length === count && first[count - 1].at <= refrain[count - 1].at
    && (!notes.length || notes[0].at >= refrain[count - 1].at))
}

const replySeconds = 8.5
const harbourReach = 62

// Give a nearby crew a little room to see and hear the ship, even on a
// long day. Someone on a job elsewhere keeps their usual card and mix.
export function welcoming(state: Pick<BayState, 'islandTime' | 'dayMinutes' | 'ferryRepair'>, listener?: Point) {
  const end = state.ferryRepair?.tune?.refrain?.at(-1)?.at
  return Boolean(listener && end !== undefined && state.islandTime >= end
    && state.islandTime - end < replySeconds * calendarRate(state.dayMinutes)
    && distance(listener, bay.stations[0]) < harbourReach)
}
