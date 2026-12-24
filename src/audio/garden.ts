import { teaService } from '../assets/geometry/tea-room.ts'
import { westBends } from '../west-walk.ts'
import { signals } from '../assets/geometry/west-signals.ts'
import { headwaters as bend } from '../assets/geometry/headwaters.ts'
import { succession } from '../green-life.ts'
import { groundHeight } from '../terrain.ts'
import { scars } from '../fire-ground.ts'
import { folded, nook } from '../simulation/brush-shelter.ts'
import { shelfSounds as s } from '../assets/audio/garden.ts'
import type { Snapshot } from '../protocol.ts'
import { visitingSeat } from '../garden-guest.ts'
import { cushionFor } from '../sitting.ts'
import { distance } from '../world.ts'
import { motionTime } from '../weather.ts'
import { belonging, catalogue, flatWeave, layout, type Arrangement, type Garden, type PieceKey } from '../yard.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { fittingCue, type YardVoice } from './garden-recipes.ts'

function material(id: PieceKey) {
  if (flatWeave(id)) return 'linen'
  return id === 'cup' || id === 'bowl' || id === 'petals' ? 'cups' : 'wood'
}

function tap(engine: AudioEngine, listener: Point3, position: Point3, kind: YardVoice, variant: number) {
  const away = distance(position, listener)
  if (away < s.reach) engine.play(fittingCue(kind, variant, away), { position })
}

function hearGuest(engine: AudioEngine, listener: Point3, state: Snapshot, last: Snapshot) {
  const guest = visitingSeat(state)
  if (guest && !visitingSeat(last)) tap(engine, listener, { ...guest, y: guest.top }, 'settle', guest.id)
}

// A dry shuffle at the loose end, then the wood settles on the ground.
// Identical phase crossings for both listeners, including on the long clock.
function hearBrush(engine: AudioEngine, listener: Point3, state: Snapshot, last: Snapshot) {
  if (!state.events?.lastFire || !last.events) return
  for (const { id, site, refuge } of scars(state.events)) {
    if (!refuge) continue
    const age = folded(refuge, state.islandTime, state.dayMinutes)
    if (age === 1 && folded(refuge, last.islandTime, state.dayMinutes) === 1) continue
    const bed = nook(site, refuge.side)
    if (distance(bed, listener) > s.reach) continue
    const position = { x: bed.x, z: bed.z, y: groundHeight(bed) }
    const before = scars(last.events).find((event) => event.id === id)?.refuge
    if (before?.at !== refuge.at) tap(engine, listener, position, 'brush', id)
    if (age === 1) tap(engine, listener, position, 'wood', id)
  }
}

function hearKnots(engine: AudioEngine, listener: Point3, state: Snapshot, last: Snapshot) {
  const prior = last.greenLife?.west
  if (!prior) return
  for (const [i, strip] of (state.greenLife?.west?.strips ?? []).entries()) {
    if (strip === null || prior.strips[i] === strip) continue
    const spot = westBends[i].spots[strip]
    tap(engine, listener, { ...spot, y: groundHeight(spot) + signals.ring.y }, 'linen', i)
  }
}

// Hear the two pieces separately, even if they move in the same frame.
// The loose branch lands where the roll ends. Never queue a timer over a
// pause or a return to the island.
function hearBend(engine: AudioEngine, listener: Point3, state: Snapshot, last: Snapshot, landing?: number) {
  const now = state.greenLife?.verge
  const before = last.greenLife?.verge
  if (state.winch && !last.winch && engine.state() === 'running') tap(engine, listener, { ...bend.branch, y: groundHeight(bend.branch) }, 'brush', state.winch.epoch)
  if (!now || (landing === undefined && before?.branch === now.branch && before?.grate === now.grate)) return
  if (engine.state() !== 'running') return
  const { epoch } = succession(state.islandTime)
  if (now.grate === epoch && before?.grate !== epoch) {
    tap(engine, listener, { ...bend.grate, y: groundHeight(bend.grate) + bend.lift }, 'litter', epoch)
  }
  if (now.branch !== epoch) return
  const time = motionTime(state)
  if (before?.branch !== epoch && !last.winch) {
    tap(engine, listener, { ...bend.branch, y: groundHeight(bend.branch) }, 'brush', epoch)
    return time + bend.motion.turn
  }
  if (before?.branch === epoch && (landing === undefined || time < landing)) return landing
  tap(engine, listener, { ...bend.pile, y: groundHeight(bend.pile) }, 'bough', epoch)
}

// Listen only to committed edits, never to the ghost under a pointer.
// Suppress reconstruction after a clock jump, joining or starting audio.
// Pouring and setting a cup back down use the tableware voices. Both crews hear
// them from the counter or the chair where they happen.
function hearTea(engine: AudioEngine, listener: Point3, state: Snapshot, before: Snapshot) {
  for (const p of state.players) {
    const last = before.players?.find(({ id }) => id === p.id)
    if (p.connected && last?.tea?.sips !== p.tea?.sips) tap(engine, listener, { x: p.x, z: p.z, y: p.y + teaService.tins.y }, 'cups', p.tea?.blend ?? 0)
  }
}

export function gardenSounds(engine: AudioEngine) {
  let previous: Snapshot | undefined
  let landing: number | undefined
  return (listener: Point3, state: Snapshot) => {
    const last = previous
    previous = state
    if (!last || !state.players) return
    const elapsed = motionTime(state) - motionTime(last)
    if (elapsed < 0 || elapsed > s.hush) {
      landing = undefined
      return
    }
    landing = hearBend(engine, listener, state, last, landing)
    hearKnots(engine, listener, state, last)
    hearGuest(engine, listener, state, last)
    hearBrush(engine, listener, state, last)
    hearTea(engine, listener, state, last)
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
