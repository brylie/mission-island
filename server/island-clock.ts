import { inCamp } from '../src/curiosity-sites.ts'
import { foldFloor } from '../src/sky-fold.ts'
import { repairMaterials } from '../src/materials-work.ts'
import { growthSeconds } from '../src/farm.ts'
import type { Snapshot } from '../src/protocol.ts'
import { calendarRate, canWaitForEvening, daylight, isNight, nextDawn, quickDay, summerDay, thisEvening, validPace, weatherAt } from '../src/weather.ts'
import { restockExtinguishers } from './extinguishers.ts'

const plantingRainThreshold = 0.35

export function hostPace(input: string | undefined, savedOrTrial: boolean) {
  if (!input) return savedOrTrial ? undefined : summerDay
  const minutes = Number(input)
  if (!validPace(minutes)) throw new Error(`MISSION_ISLAND_DAY_MINUTES needs a whole number from ${quickDay} to ${summerDay}.`)
  return minutes
}

export function setPace(state: Snapshot, former = quickDay, minutes = former) {
  if (!validPace(minutes)) throw new Error('Invalid day length')
  state.dayMinutes = minutes
  if (former === minutes) return
  const { readyAt } = state.materialsWork
  for (const material of repairMaterials) {
    const left = readyAt[material] - state.islandTime
    if (left > 0) readyAt[material] = state.islandTime + left * calendarRate(minutes) / calendarRate(former)
  }
}

function endOfEvening(hour: number) {
  return !isNight(hour) && !canWaitForEvening(hour)
}

export function advanceIsland(
  state: Pick<Snapshot, 'farm' | 'islandTime' | 'dayMinutes' | 'players' | 'weather' | 'items'>,
  growth: number[],
  tickSeconds: number,
  checkpoint?: () => void,
) {
  const before = state.islandTime
  const waitingForDusk = canWaitForEvening(state.weather.hour)
  state.islandTime += tickSeconds * calendarRate(state.dayMinutes)
  state.weather = weatherAt(state.islandTime)
  let skippedFrom: number | undefined
  const connectedCrew = state.players.filter((player) => player.connected)
  const night = isNight(state.weather.hour)
  const dusk = canWaitForEvening(state.weather.hour)
  // Campers can go straight on from the golden hour to dawn. Never turn
  // a pre-evening vote into a night skip as the two windows meet.
  const atCamp = endOfEvening(state.weather.hour) && connectedCrew.every((p) => foldFloor(p) !== undefined || inCamp(p))
  const windowChanged = waitingForDusk !== dusk
  if (!windowChanged && (night || dusk || atCamp) && connectedCrew.length && connectedCrew.every((player) => player.sleeping)) {
    skippedFrom = state.islandTime
    state.islandTime = (night || atCamp) ? nextDawn(state.islandTime) : thisEvening(state.islandTime)
    state.weather = weatherAt(state.islandTime)
  }
  restockExtinguishers(state, before)
  if (windowChanged || skippedFrom !== undefined) {
    for (const player of connectedCrew) player.sleeping = false
  }
  if (skippedFrom !== undefined) checkpoint?.()
  const sun = daylight(state.weather.hour)
  for (const [plot, stage] of state.farm.entries()) {
    if (stage === 'planted' && state.weather.rain > plantingRainThreshold) state.farm[plot] = 'watered'
    if (state.farm[plot] === 'watered') {
      growth[plot] += tickSeconds * sun
      if (growth[plot] >= growthSeconds) state.farm[plot] = 'ripe'
    }
  }
  return skippedFrom
}
