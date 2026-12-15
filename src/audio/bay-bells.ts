import { quaySounds } from '../assets/audio/quay.ts'
import { quayPlayer, quayVoice } from './quay.ts'
import { kestrelSound as s } from '../assets/audio/bay-bells.ts'
import { bay } from '../assets/geometry/bay-bells.ts'
import { loft } from '../assets/geometry/boat-loft.ts'
import { buoyPosition, lastBell, welcoming, packetPosition, type BayState, type BellCall } from '../bay-bells.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import { calendarRate, motionTime } from '../weather.ts'
import { distance } from '../world.ts'
import { addMode, finish, recipeRate, samples } from './dsp.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import type { Rendered } from './recipes.ts'

// Locally leave space in the soundscape for the exchanges. The same
// automation runs on both sides of the bay and in the landscape preview.
export function harbourMix(listener: Point3, state: BayState | undefined, cover: number) {
  const score = state?.ferryRepair?.tune
  const at = Math.max(score?.signal?.at ?? -Infinity, lastBell(score)?.at ?? -Infinity)
  const near = state && (welcoming(state, listener) || (
    (state.islandTime - at) < s.phrase * calendarRate(state.dayMinutes)
    && distance(bay.stations[1], listener) < s.attenuation
  ))
  return { lee: near ? Math.max(s.room, cover) : cover, birds: near ? s.chorus : 1 }
}

function reed(pitch: number) {
  const out = samples(s.length)
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / recipeRate
    const lilt = Math.sin(t * turn * s.roll)
    const pressure = 1 - Math.exp(-t / s.rise)
    const env = pressure * Math.exp(-Math.max(0, t - s.sustain) / s.tail) * (1 + s.breath * lilt)
    phase += turn * pitch * (1 - s.bend * (1 - pressure) + s.drift * lilt) / recipeRate
    for (const [multiple, level] of s.pipes) out[i] += level * Math.sin(phase * multiple) * env
  }
  return finish(out)
}

export function harbourVoice(index: number) {
  if (index >= quaySounds.first) return quayVoice(index)
  const hz = s.pitches[(index - s.first) % s.pitches.length]
  if (index >= s.flute) return reed(hz)
  const out = samples(s.length)
  for (const [ratio, decay, gain] of index >= s.harmony ? s.brass : s.copper) {
    addMode(out, hz * ratio, decay, gain)
    addMode(out, hz * ratio, decay, gain * s.back, s.clapper)
  }
  return finish(out)
}

// The short radius is the apparent distance of a loud ship signal.
// Keep the bearing. Roll down the level independently of the usual
// near-field panner so it remains soft on both sides of the bay.
export function baySounds(engine: AudioEngine, cue: (index: number) => Rendered) {
  const dock = quayPlayer(engine, cue, s.harmony)
  let previous = -1, signalled = -1
  let atHome = false, started = false
  return (listener: Point3, state: BayState, actor = listener) => {
    dock(listener, state)
    const score = state.ferryRepair?.tune
    const now = engine.now()
    const recent = (at: number) => started && (state.islandTime - at) <= s.age * calendarRate(state.dayMinutes)
    function emit(voice: number, position: Point3, gain: number, delay = 0) {
      engine.play(cue(voice), { bus: 'ambience', position, at: now + delay, gain })
    }
    function answer({ bell }: BellCall, i: number) {
      const vessel = packetPosition(motionTime(state))
      const range = distance(listener, vessel)
      if (range > bay.ferry.soundReach) return
      const scale = Math.min(1, s.horizon / Math.max(1, range))
      const x = listener.x + scale * (vessel.x - listener.x)
      const z = listener.z + scale * (vessel.z - listener.z)
      const y = listener.y + scale * (s.head - listener.y)
      emit(s.flute + bell, { x, y, z }, s.whistle * Math.min(1, (bay.ferry.soundReach - range) / s.attenuation), s.answer + i * s.pulse)
    }
    function shore() {
      const call = score?.signal
      if (call && call.at > signalled && recent(call.at)) {
        const site = buoyPosition(call.bell, state)
        const pier = { x: bay.stations[call.bell].boardX, z: bay.deckZ, y: bay.plateY }
        if (distance(listener, pier) < s.attenuation) emit(s.harmony + call.bell, pier, s.rim)
        if (distance(listener, site) < s.attenuation) emit(s.harmony + call.bell, { x: site.x, z: site.z, y: s.near }, s.echo, s.echoDelay)
      }
      signalled = call?.at ?? -1
    }
    function water() {
      for (const note of [...score?.refrain ?? [], ...score?.notes ?? []]) {
        if (note.at <= previous || !recent(note.at)) continue
        const { x, z } = buoyPosition(note.bell, state)
        if (distance(listener, { x, z }) < s.attenuation) {
          emit(s.first + note.bell, { x, z, y: s.near }, s.ring)
          if (note.guided !== undefined) emit(s.harmony + note.bell, { x, z, y: s.near }, s.echo, s.echoDelay)
        }
      }
      const end = score?.refrain?.at(-1)?.at
      if (end !== undefined && end > previous && recent(end)) score?.refrain?.forEach(answer)
      previous = Math.max(end ?? -1, score?.notes.at(-1)?.at ?? -1)
    }
    function home() {
      const range = distance(actor, loft)
      if (!atHome && range < s.shelf) {
        atHome = true
        if (started) score?.first?.forEach(({ bell }, i) => void emit(s.first + bell, { x: loft.x, z: loft.z, y: loft.wall.h }, s.home, i * s.trace))
      }
      if (range > s.release) atHome = false
    }
    if (score) {
      shore()
      water()
      home()
    }
    started = true
  }
}
