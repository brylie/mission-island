import type { CrewMember } from './crew.ts'
import type { ClientMessage } from '../src/protocol.ts'

const hornGapMs = 550
const switchGapMs = 350
const hornWindowMs = 240

export function roadSignal(member: CrewMember, signal: Extract<ClientMessage, { type: 'road-signal' }>['signal'], now: number) {
  const { player } = member
  if (!player.connected || player.sleeping || player.seat !== 'driver') return
  if (signal === 'horn') {
    if (now < (member.nextHorn ?? 0)) return
    member.nextHorn = now + hornGapMs
    player.horn = { at: now, chirp: Boolean(player.beacon) }
    return
  }
  if (player.vehicle !== 'pickup' || now < (member.nextSwitch ?? 0)) return
  member.nextSwitch = now + switchGapMs
  if (signal === 'lights' && player.beacon) delete player.beacon
  else player.beacon = { siren: signal === 'siren' && !player.beacon?.siren, elapsed: 0 }
}

// Short-lived taps and a host clock for the light bar. A client with a stale
// snapshot cannot keep playing a siren or animating the lenses on its own.
export function stepSignals({ player }: CrewMember, now: number, seconds: number) {
  if (player.horn && now - player.horn.at > hornWindowMs) delete player.horn
  if (player.beacon) player.beacon.elapsed += seconds
}
