import { teaService } from '../assets/geometry/tea-room.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { roomAt, roomFor, roomSeats } from '../walk-in-rooms.ts'
import { motionTime } from '../weather.ts'
import { distance } from '../world.ts'
import { heldItem } from './cargo.ts'
import type { InteractionOption, InteractionPolicies } from './definition.ts'

export const teaActions = {
  'pour-tea': 'default',
  'sip-tea': 'default',
  'read-cups': 'default',
} as const satisfies InteractionPolicies
export type TeaAction = keyof typeof teaActions

export interface Cup {
  blend: number
  sips: number
  // Motion time, so a pause or a long night cannot replay a sip.
  sippedAt?: number
  // Held up for a friend at the table since this moment.
  raisedAt?: number
}

const { blends, tins, crewCups } = teaService
const tableSeats = new Map(roomSeats.map((seat) => [seat.id, seat]))
const teaRoom = roomFor('tea')
const caddies = blends.map(({ x }) => ({ ...teaRoom.place({ x, z: tins.z }), y: tins.y + teaService.lift }))
const hooks = { ...teaRoom.place({ x: crewCups.x, z: crewCups.z }), y: crewCups.y }
export const sipSeconds = 1.4

export function inTeaRoom(player: Player) {
  return roomAt(player) === teaRoom
}

export function readyToSip(state: Snapshot, { sippedAt }: Cup) {
  return sippedAt === undefined || motionTime(state) - sippedAt >= sipSeconds
}

export const cupHeldUp = (cup?: Cup) => cup?.raisedAt !== undefined && (cup.sippedAt === undefined || cup.sippedAt < cup.raisedAt)

// A friend at the same table who still has tea to drink.
export function sharingTable(state: Snapshot, player: Player) {
  const seat = tableSeats.get(player.sitting ?? -1)
  if (!seat) return
  return state.players.find((other) => {
    const chair = tableSeats.get(other.sitting ?? -1)
    return other !== player && other.connected && chair?.table === seat.table && Boolean(other.tea?.sips)
  })
}

// The counter serves itself, so nobody waits for a shopkeeper and both crew
// members can pour at once. The host checks these targets again.
export function teaInteractions(state: Snapshot, player: Player): InteractionOption<TeaAction>[] {
  if (!inTeaRoom(player)) return []
  const { tea } = player
  if (player.sitting !== undefined) {
    if (!tea?.sips) return []
    const friend = sharingTable(state, player)
    const label = cupHeldUp(tea) ? 'Drink without waiting' : !friend ? 'Take a sip' : cupHeldUp(friend.tea) ? 'Join the toast' : 'Raise a cup together'
    return [{ action: 'sip-tea', key: 'E', name: blends[tea.blend].name, label }]
  }
  if (!player.grounded || player.casting || heldItem(state, player)) return []
  const options: InteractionOption<TeaAction>[] = []
  if (!tea) {
    for (const [subject, at] of caddies.entries()) {
      if (distance(player, at) > teaService.reach) continue
      options.push({ action: 'pour-tea', key: 'E', subject, name: blends[subject].name, label: blends[subject].label, at, radius: teaService.aim })
    }
    options.sort((a, b) => distance(a.at!, player) - distance(b.at!, player))
  }
  // With a tray in hand the next step is a chair.
  if (!tea && distance(player, hooks) <= crewCups.reach) options.push({ action: 'read-cups', key: 'E', name: 'Five cups', label: 'Look at the five cups', at: hooks, radius: crewCups.aim })
  return options
}

// What to do next with a cup, when nothing in reach can be used.
export function teaHint({ tea, sitting }: Player) {
  if (!tea) return ''
  if (sitting === undefined) return 'Carry your tea to a chair'
  return tea.sips ? '' : 'Empty cup · move to stand up'
}
