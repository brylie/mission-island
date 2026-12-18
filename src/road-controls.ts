import type { ClientMessage, Snapshot } from './protocol'

const roadKeys = new Map<string, 'horn' | 'lights' | 'siren'>([['KeyQ', 'horn'], ['KeyZ', 'lights'], ['KeyX', 'siren']])

export function signalKey(event: KeyboardEvent, canvas: HTMLCanvasElement, state: Snapshot | undefined, id: number, send: (action: ClientMessage) => void) {
  const signal = roadKeys.get(event.code)
  if (!signal || event.defaultPrevented || event.repeat || (event.target !== canvas && event.target !== document.body)) return
  const driver = state?.players.find((player) => player.id === id && player.seat === 'driver')
  if (!driver || (signal !== 'horn' && driver.vehicle !== 'pickup')) return
  event.preventDefault()
  send({ type: 'road-signal', signal })
}
