import { secondsAtIslandHour } from '../../src/residents/schedule.ts'
import { daySeconds, summerDay, weatherAt } from '../../src/weather.ts'
import { westTrack } from '../../src/storylines/west-track.ts'
import { westKit, westLength, westPine, westShelter } from '../../src/west-walk.ts'
import { clearedWest } from '../west-walk.ts'
import { standAt, type Scenario } from './scenario.ts'

const morning = 10
const dusk = 20
const followDistanceM = 9
const approachM = 1.65
const spacingM = 0.65
const westward = Math.atan2(-1, 0)

function walk(id: 'west-markers' | 'west-call' | 'west-finish', title: string): Scenario {
  const beginning = id === 'west-markers'
  const finish = id === 'west-finish'
  return {
    id,
    title,
    island: 'Juniper Island',
    prepareWorld(state) {
      state.dayMinutes = summerDay
      const hour = beginning ? morning : Math.max(westTrack.from, Math.min(dusk, westTrack.until - 1))
      state.islandTime = westTrack.dawns * daySeconds + secondsAtIslandHour(hour)
      state.weather = weatherAt(state.islandTime)
      Object.assign(state, { mission: 'complete', fire: 0 })
      const life = state.greenLife!
      life.verge = { branch: 0, grate: 0 }
      const west = life.west = clearedWest(0)
      if (!beginning) Object.assign(west, { kit: true, strips: [1, 0], markedAt: secondsAtIslandHour(morning) })
      if (finish) west.outing = { guiding: true, practice: false, along: westLength(west.strips) - followDistanceM }
    },
    placePlayer(player) {
      const start = beginning ? westKit : finish ? westShelter : westPine
      const x = start.x + (finish ? followDistanceM : approachM)
      const z = start.z + (player.id ? spacingM : -spacingM)
      standAt(player, { x, z }, westward)
    },
  }
}

export const westScenarios = [
  walk('west-markers', 'West track · Kit’s bundle'),
  walk('west-call', 'West track · Jo calls at dusk'),
  walk('west-finish', 'West track · Last steps to shelter'),
]
