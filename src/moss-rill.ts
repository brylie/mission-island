import { mossBank as site } from './assets/geometry/moss-bank.ts'
import { daySeconds } from './weather.ts'
import { smoothstep } from './math/smoothstep.ts'

export type Branch = 0 | 1
export interface Rill {
  source: Branch
  cradle: Branch
  moved: number
  turned: [number, number]
  lined?: number
  wet: [number, number]
  crew: [number | null, number | null]
}

export function bareRill(): Rill {
  return { source: 0, cradle: 1, moved: 0, turned: [0, 0], wet: [0, 0], crew: [null, null] }
}

export function bedAge(state: Rill, side: number, now: number) {
  const running = state.source === side && state.cradle === side
  return state.wet[side] + (running ? Math.max(0, now - state.moved) : 0)
}

export function mossGrowth(wet: number) {
  const age = wet / daySeconds
  return {
    wash: smoothstep(age / site.shoots),
    green: smoothstep((age - site.shoots) / (site.green - site.shoots)),
    ready: age >= site.firstTrip,
  }
}

export function turnRill(state: Rill, knob: Branch, worker: number, now: number) {
  const wet = bedAge(state, state.source, now)
  state.wet[state.source] = wet
  state.moved = now
  state.turned[knob] = now
  state.crew[knob] = worker
  const key = knob ? 'cradle' : 'source'
  state[key] = state[key] ? 0 : 1
  return state.cradle === state.source ? site.runs[state.source] : undefined
}
