import { ferryTune, pianoKeys, pianoMelodies } from './assets/audio/ferry-tune.ts'
import type { Snapshot } from './protocol.ts'
import { calendarRate } from './weather.ts'

export function pianoPlaying(state: Snapshot, room: number) {
  const last = state.music?.[room]
  return last && state.islandTime - last.at < ferryTune.seconds * calendarRate(state.dayMinutes)
}

export function startMelody(state: Snapshot, room: number) {
  if (pianoPlaying(state, room)) return
  const music = state.music ??= {}
  const last = music[room]
  music[room] = { at: state.islandTime, melody: last ? (last.melody + 1) % pianoMelodies.length : room }
}

export function pianoSubject(room: number, note: number) {
  return room * pianoKeys.length + note
}

export function pianoStrike(subject: number) {
  return { room: Math.floor(subject / pianoKeys.length), note: subject % pianoKeys.length }
}
