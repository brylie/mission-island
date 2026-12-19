import type { ClientMessage, Player, Snapshot } from './protocol'

const roadKeys = new Map<string, 'horn' | 'lights' | 'siren'>([['KeyQ', 'horn'], ['KeyZ', 'lights'], ['KeyX', 'siren']])

export function signalKey(event: KeyboardEvent, canvas: HTMLCanvasElement, state: Snapshot | undefined, id: number, send: (action: ClientMessage) => void) {
  const signal = roadKeys.get(event.code)
  if (!signal || event.defaultPrevented || event.repeat) return
  const target = event.target as HTMLElement | null
  if (target !== canvas && target !== canvas.ownerDocument.body
    && (target?.tagName !== 'BUTTON' || target.isContentEditable || target.closest('dialog'))) return
  const driver = state?.players.find((player) => player.id === id && player.seat === 'driver')
  if (!driver || (signal !== 'horn' && driver.vehicle !== 'pickup')) return
  event.preventDefault()
  send({ type: 'road-signal', signal })
}

const signalDurationMs = 2200

function cabDriver(players: Player[], rider: Player) {
  return players.find((player) => player.connected && player.seat === 'driver' && player.vehicle === rider.vehicle)
}

function switchLabel(beacon: Player['beacon']) {
  if (!beacon) return 'Lights off · Siren off'
  return beacon.siren ? 'Lights on · Siren on' : 'Lights on · Siren off'
}

// Compare host snapshots so both seats hear the same news, even with sound off.
export function signalFeedback(state: Snapshot, previous: Snapshot | undefined, id: number) {
  const rider = state.players.find((player) => player.id === id && player.connected)
  if (rider?.seat !== 'driver' && rider?.seat !== 'passenger') return
  const driver = cabDriver(state.players, rider)
  const earlier = previous?.players.find((player) => player.id === id)
  const before = previous && earlier?.seat === rider.seat && earlier.vehicle === rider.vehicle ? cabDriver(previous.players, rider) : undefined
  const { horn, beacon } = driver ?? {}
  const tap = horn && horn.at !== before?.horn?.at ? (horn.chirp ? 'Chirp' : 'Horn') : ''
  const changed = beacon?.siren !== before?.beacon?.siren
  if (!tap && !changed) return
  const label = [tap, changed || beacon ? switchLabel(beacon) : ''].filter(Boolean).join(' · ')
  return { key: '', label, until: performance.now() + signalDurationMs }
}
