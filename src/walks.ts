import { platforms as p } from './assets/geometry/curiosity.ts'
import { sill } from './assets/geometry/strand-walk.ts'
import type { Walk } from './curiosity-sites.ts'
import { smoothstep } from './math/smoothstep.ts'
import { shellglassTideAt } from './shellglass-tide.ts'
import { solarAngle } from './weather.ts'
import { gustAt } from './wind.ts'

// Small shared scrapbook, independent of jobs, earnings and species counts.
export interface WheelTurn { by: number, freeAt: number, spinAt: number }

export interface WalkJournal {
  wheels?: [WheelTurn | null, WheelTurn | null]
  windStory?: true
  heard: Walk[]
  visited: Walk[]
  replies?: Walk[]
  schoolBoat?: true
  ribbons: number[]
  swingAt?: number
  star?: true
  bloom?: true
}

export function swingAngle(seconds: number) {
  const { sweep, friction, pulse } = p.house
  return seconds > 0 && Number.isFinite(seconds) ? Math.sin(seconds * pulse) * sweep * Math.exp(-friction * seconds) : 0
}

const twilight = 0.195
const half = 0.5
export const bloomAt = (hour: number) => smoothstep(half - Math.sin(solarAngle(hour)) / twilight)

// Require all five tips to clear even the top of the little wash. The
// visible star and the journal action use this same decision on both tides.
const washCrest = sill.radius[1] - sill.lap + sill.ebb
const tipHeight = sill.starHeight + sill.taper
export function tideWindow(clock: number) {
  const { level } = shellglassTideAt(clock)
  return { level, revealed: level + washCrest < tipHeight }
}

// The same breeze drives the visible vanes and the sound, even if a player mutes it.
const wander = 0.117
const bend = 0.34
const windStep = 1.53
const harmonic = 0.409
const breath = 0.32
const focus = 6
export function stoneSong(time: number, rain: number, pipe: number) {
  const direction = time * wander + Math.sin(time * harmonic) * bend
  const peak = half + half * Math.cos(direction - pipe * windStep)
  return peak ** focus * (breath + (1 - breath) * gustAt(time, rain))
}
