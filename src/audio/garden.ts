import { shelfSounds as s } from '../assets/audio/garden.ts'
import type { Snapshot } from '../protocol.ts'
import { visitingSeat } from '../garden-guest.ts'
import { cushionFor } from '../sitting.ts'
import { distance } from '../world.ts'
import { motionTime } from '../weather.ts'
import { belonging, catalogue, flatWeave, layout, type Arrangement, type Garden, type PieceKey } from '../yard.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { recipeRate } from './dsp.ts'
import type { YardVoice } from './garden-recipes.ts'

function material(id: PieceKey) {
  if (flatWeave(id)) return 'linen'
  return id === 'cup' || id === 'bowl' || id === 'petals' ? 'cups' : 'wood'
}

function tap(engine: AudioEngine, listener: Point3, position: Point3, kind: YardVoice, variant: number) {
  const away = distance(position, listener)
  if (away > s.reach) return
  const seed = variant % s.variants.length
  const key = 'fitting/' + kind + '/' + seed
  const gain = s[kind].gain * (1 - away / s.reach)
  engine.play({ key, job: { family: 'fitting', traits: { kind }, seed }, gain, rate: recipeRate }, { position })
}

function hearGuest(engine: AudioEngine, listener: Point3, state: Snapshot, last: Snapshot) {
  const guest = visitingSeat(state)
  if (guest && !visitingSeat(last)) tap(engine, listener, { ...guest, y: guest.top }, 'settle', guest.id)
}

// Listen only to committed edits, never to the ghost under a pointer.
// Suppress reconstruction after a clock jump, joining or starting audio.
export function gardenSounds(engine: AudioEngine) {
  let previous: Snapshot | undefined
  return (listener: Point3, state: Snapshot) => {
    const last = previous
    previous = state
    if (!last || !state.players) return
    const elapsed = motionTime(state) - motionTime(last)
    if (elapsed < 0 || elapsed > s.hush) return
    hearGuest(engine, listener, state, last)
    for (const p of state.players) {
      if (p.sitting === undefined || last.players?.some((q) => p.id === q.id && p.sitting === q.sitting)) continue
      const spot = cushionFor(state, p.sitting)
      if (spot) tap(engine, listener, { ...spot, y: spot.top }, 'settle', p.sitting)
    }
    for (const piece of state.greenLife?.garden?.pieces ?? []) {
      const prior = belonging(last.greenLife?.garden, piece.id)
      if (prior?.version === piece.version) continue
      const at = piece.at ?? prior?.at
      if (at) knock(engine, listener, piece.id, at, piece.version + piece.by)
    }
  }
}

function knock(engine: AudioEngine, listener: Point3, id: PieceKey, at: Arrangement, seed: number) {
  const p = layout(catalogue(id)!, at)
  tap(engine, listener, { x: p.x, z: p.z, y: p.h }, material(id), seed)
}

// In the studio only the last piece is under study. Compare grid
// positions, as the preview has no host issuing revision numbers.
export function auditionPiece(engine: AudioEngine) {
  let previous: string | undefined
  return (listener: Point3, garden?: Garden) => {
    const piece = garden?.pieces.at(-1)
    if (!piece?.at) return
    const { col, row, turn, colour } = piece.at
    const now = [piece.id, col, row, turn, colour].join('/')
    if (now !== previous) knock(engine, listener, piece.id, piece.at, row + col)
    previous = now
  }
}
