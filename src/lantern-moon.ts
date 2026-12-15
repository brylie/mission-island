import { almanac as sky } from './assets/recipes/lantern-moon.ts'
import { smoothstep } from './math/smoothstep.ts'
import { daySeconds, hoursPerDay, solarAngle } from './weather.ts'

const half = 0.5
const phases = sky.phases.length
const fullTurn = Math.PI + Math.PI
export const newMoon = sky.phases.indexOf('New moon')
export const roseMoon = phases
export const almanacLength = phases * sky.cycles
export const islandNight = (clock: number) => Math.floor(clock / daySeconds) % almanacLength

export function moonName(night: number) {
  return night % almanacLength === phases ? 'Rose Moon' : sky.phases[night % phases]
}

export function berthAlmanac(clock: number) {
  const night = islandNight(clock)
  const tomorrow = moonName(night + 1)
  if (tomorrow === 'Rose Moon') return 'Rose Moon tomorrow'
  if (tomorrow === 'New moon') return 'Starlight tomorrow'
  return moonName(night)
}

// The calendar advances at dawn, keeping a single phase through midnight.
// This is a compressed island clock. Aim its rising arc down the mill valley.
export function lanternMoon(night: number, hour: number, rain: number) {
  const stage = night % phases
  const age = (stage / phases + half) % 1
  const phase = fullTurn * age
  const arc = solarAngle(hour - hoursPerDay * age)
  const high = Math.sin(arc), along = Math.cos(arc)
  const bearing = sky.east
  const tilt = sky.tilt
  const x = Math.sin(bearing) * along - Math.cos(bearing) * Math.sin(tilt) * high
  const y = Math.cos(tilt) * high
  const z = Math.cos(bearing) * along + Math.sin(bearing) * Math.sin(tilt) * high
  const lit = (1 - Math.cos(phase)) * half
  const strength = lit === 0 ? 0 : smoothstep(y / sky.firstLight) * (1 - rain * sky.veil)
  const rose = night % almanacLength === phases
  const light = strength * lit * smoothstep((sky.firstLight - Math.sin(solarAngle(hour))) / sky.firstLight)
  return { x, y, z, phase, lit, strength, light, tint: rose ? sky.rose : sky.pearl }
}
