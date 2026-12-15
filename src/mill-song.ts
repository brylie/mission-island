import { countryside } from './assets/audio/countryside.ts'
import { millStrings } from './assets/geometry/mill-strings.ts'

const pressures = 2
const strings = countryside.string
const { play, table } = millStrings
const clamp = (x: number) => Math.min(1, Math.max(0, x))

// The screen is part of the old counting desk. Approach it from behind
// so the musician can enter or leave before the next strain.
export function atTheTable(hour: number) {
  const arrive = strings.start - hour
  const leave = hour - strings.end
  const gap = Math.max(0, arrive, leave)
  if (gap > play.arrival) return
  const turn = clamp(gap / play.pause)
  const blend = clamp((gap - play.pause) / (play.arrival - play.pause))
  const x = table.x + blend * (play.screen - table.x)
  return { x, turn, leaving: leave > 0, blend }
}

// The two listeners and the player's hands read the same moving score.
// The long pause at the end of each strain is part of the arrangement.
export function supperScore(time: number, hour: number) {
  if (hour < strings.start || hour >= strings.end) return
  const verse = Math.floor(time / strings.gap)
  const melody = strings.melodies[verse % strings.melodies.length]
  const elapsed = time - verse * strings.gap
  const pulse = elapsed / strings.tempo
  const beat = Math.floor(pulse)
  const note = melody.find(([at]) => at === beat)
  const lead = (elapsed - strings.gap) / strings.tempo
  const next = strings.melodies[(verse + 1) % strings.melodies.length]
  const pressure = (verse + beat) % pressures
  return { tick: verse * strings.gap + beat, pressure, note: note?.[1], pulse, melody, lead, next }
}

const halfBeat = 0.5
const reach = 1.5
const liftAt = 0.23
const release = 0.83

// One hand damps the last note as the other plucks its neighbour.
// Choose strings by side so the arms cannot cross.
export function pickingHand(score: NonNullable<ReturnType<typeof supperScore>>, upper: boolean) {
  const smoothTop = 3
  const twice = 2
  let prior = -reach
  let row: number = upper ? strings.hz.length - 1 : 0
  let next = Infinity
  let future = row
  const advance = score.lead > -reach
  const pulse = advance ? score.lead : score.pulse
  const rest = row
  if (advance) prior -= reach
  for (const [at, index] of advance ? score.next : score.melody) {
    if ((index >= Math.floor(strings.hz.length * halfBeat)) !== upper) continue
    if (at > pulse) {
      next = at
      future = index
      break
    }
    prior = at
    row = index
  }
  const elapsed = pulse - prior, ahead = next - pulse
  const gliss = Math.max(0, 1 - ahead / Math.min(reach, next - prior))
  const position = row + (future - row) * gliss * gliss * (smoothTop - twice * gliss)
  const press = Math.max(0, 1 - Math.min(ahead / halfBeat, elapsed / liftAt))
  const pull = Math.max(0, Math.min(1, elapsed / liftAt, (release - elapsed) / (release - liftAt)))
  const motion = Math.max(0, 1 - Math.min(elapsed, ahead) / reach)
  return { position: rest + (position - rest) * (1 - clamp(Math.min(elapsed, ahead) - reach)), press, pull, motion }
}
