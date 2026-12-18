import type { ServerMessage, Snapshot } from './protocol'
import { restFrame, restPlace } from './rest'
import './rest.css'

export function createRestView() {
  let start = 0
  let before: Snapshot | undefined
  let layer: HTMLDivElement | undefined
  let input: AbortController | undefined
  const motion = matchMedia('(prefers-reduced-motion: reduce)')

  function clear() {
    input?.abort()
    layer?.remove()
    layer = before = input = undefined
  }

  function notice(message: ServerMessage, state: Snapshot | undefined, viewer: number) {
    if (message.type === 'welcome') clear()
    if (message.type !== 'rested' || !state || document.hidden) return
    const local = state.players.find((p) => p.connected && p.id === viewer)
    if (!local) return
    clear()
    // Solo and last-to-vote players may never receive a sleeping snapshot.
    before = { ...state, players: state.players.map((p) => p.connected ? { ...p, sleeping: true } : p) }
    start = performance.now()
    layer = document.createElement('div')
    layer.className = 'sleep-lids'
    layer.setAttribute('aria-hidden', 'true')
    if (!restPlace(state, local)) layer.append(document.createElement('i'))
    document.body.append(layer)
    input = new AbortController()
    window.addEventListener('keydown', (event) => {
      if (!event.repeat) clear()
    }, { capture: true, signal: input.signal })
    for (const event of ['pointerdown', 'wheel', 'blur']) {
      window.addEventListener(event, clear, { capture: true, signal: input.signal })
    }
  }

  function frame(current?: Snapshot) {
    if (!layer) return current
    const { closed, done, before: settling } = restFrame(performance.now() - start, motion.matches)
    if (done || document.hidden || !current) {
      clear()
      return current
    }
    layer.style.setProperty('--closed', String(closed))
    return settling ? before : current
  }

  return { notice, frame, clear }
}
