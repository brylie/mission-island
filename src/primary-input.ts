import type { ClientMessage } from './protocol.ts'

type PrimaryInput = 'mouse' | 'KeyG' | 'KeyE'

// Only the button that started the windup may release it. Losing focus
// cancels it, even when the prompt has changed since the press.
export function createPrimaryInput(live: () => boolean, sendInput: () => void, send: (message: ClientMessage) => void, aimHeading: () => number | undefined) {
  let active: PrimaryInput | undefined

  function finish(phase: 'release' | 'cancel') {
    if (!active) return
    active = undefined
    if (live()) send({ type: 'primary', phase, aim: aimHeading() })
  }

  return {
    start(input: PrimaryInput) {
      if (!live() || active) return
      active = input
      sendInput()
      send({ type: 'primary', phase: 'start' })
    },
    release(input: string) {
      if (active === input) finish('release')
    },
    cancel: () => finish('cancel'),
    releaseHint: () => active === 'KeyE' ? 'Release E' : active === 'KeyG' ? 'Release G' : 'Release left click',
  }
}
