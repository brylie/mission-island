import { finsFavor, finsReady } from './diving.ts'
import type { Input, Snapshot } from './protocol.ts'

type Crew = Pick<Snapshot, 'residents' | 'journal'>
const downKey = (code: string) => code === 'ShiftLeft' || code === 'ShiftRight'
const depthKey = (code: string) => downKey(code) || code === 'Space'

function finsHint(state: Crew, recording = false) {
  if (!state.journal.entries['sight:kelp']?.first) {
    return recording ? 'Show Tove for diving fins' : 'To dive, get Tove’s fins · E record kelp, then show Tove'
  }
  return state.residents.tove?.active === finsFavor
    ? 'Show Tove the kelp note for diving fins'
    : 'For diving fins, agree to help Tove, then show the kelp note'
}

export function maskReadout(state: Crew, surfacing = false, recording = false) {
  const move = ' · WASD swim · Arrows look'
  if (!finsReady(state)) return finsHint(state, recording) + move + ' · V mask off'
  return (surfacing ? 'Surfacing · Shift cancels' : 'Hold Shift to dive · Hold Space to rise · V surface') + move
}

// Keep a held key captured through mask removal, so repeats cannot start a sprint on shore.
export function maskControls() {
  const held = new Set<string>()
  const captured = new Set<string>()
  let surfacing = false
  return {
    press(code: string, state: Crew, say: (text: string) => void) {
      if (!depthKey(code)) return false
      captured.add(code)
      if (!finsReady(state)) say(finsHint(state))
      else {
        if (downKey(code)) surfacing = false
        held.add(code)
      }
      return true
    },
    release(code: string) {
      held.delete(code)
      return captured.delete(code)
    },
    blockRepeat(code: string, repeat: boolean) {
      // Blur can lose a keyup. A fresh press always belongs to the new view.
      if (!repeat) captured.delete(code)
      return repeat && captured.has(code)
    },
    surface(depth = 0) {
      surfacing = depth > 0
      return surfacing
    },
    get surfacing() { return surfacing },
    command(state: Crew): NonNullable<Input['mask']> {
      if (!finsReady(state)) return 'glide'
      if (surfacing) return 'glide'
      const down = held.has('ShiftLeft') || held.has('ShiftRight')
      const up = held.has('Space')
      return down === up ? 'hold' : down ? 'dive' : 'glide'
    },
    reset() {
      held.clear()
      surfacing = false
    },
  }
}
