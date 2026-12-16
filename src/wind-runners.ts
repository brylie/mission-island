import { windBirds as g } from './assets/geometry/wind-birds.ts'
import { smoothstep } from './math/smoothstep.ts'
import type { WalkJournal, WheelTurn } from './walks.ts'

const turn = Math.PI + Math.PI
const runOut = 3

export const bothTurning = (book: WalkJournal) => Boolean(book.wheels?.every(Boolean))
export const freeWheels = (book?: WalkJournal) => book?.wheels?.filter(Boolean).length ?? 0

export function readyToTurn(wheel: WheelTurn | null | undefined, now: number, rate: number) {
  return !wheel || now - wheel.spinAt >= g.settle * rate
}

// A push adds two complete turns to the ordinary wind motion. When
// another player gives it a push later, the phase stays continuous.
export function windRunner(index: number, wheel: WheelTurn | null | undefined, time: number, rate: number) {
  const { side, speed } = g.hands[index]
  const drift = (t: number) => t + g.sway * Math.sin(t * g.gust)
  const elapsed = wheel ? Math.max(0, time - wheel.freeAt / rate) : 0
  const spin = wheel ? Math.max(0, time - wheel.spinAt / rate) : g.settle
  const remaining = Math.max(0, 1 - spin / g.settle)
  const extra = wheel ? (1 - remaining ** runOut) * g.turns * turn : 0
  const angle = side * (speed * (drift(time) - drift(time - elapsed)) + extra)
  return { angle, energy: remaining, tilt: Math.sin(time + index) * g.calm + Math.sin(angle) * g.blink }
}

export function sunriseShow(wheels: WalkJournal['wheels'], time: number, rate: number) {
  if (!wheels?.[0] || !wheels[1]) return 0
  const since = time - Math.max(wheels[0].freeAt, wheels[1].freeAt) / rate
  return smoothstep((since - g.delay) / g.reveal)
}
