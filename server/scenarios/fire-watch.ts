import { secondsAtIslandHour } from '../../src/residents/schedule.ts'
import { fireSite } from '../../src/wildfire.ts'
import { headwaters } from '../../src/assets/geometry/headwaters.ts'
import { fireWatchEntrance, fireWatches } from '../../src/fire-watch.ts'
import { deckWatchers } from '../../src/playtest-places.ts'
import { daySeconds, summerDay, weatherAt } from '../../src/weather.ts'
import { extinguisherStations, offset } from '../../src/world.ts'
import { igniteFire } from '../wildfire.ts'
import { standAt, type Scenario } from './scenario.ts'

// 10:00 on the third morning, which stays dry all day.
const dryDay = 2
const fourHoursAfterDawnSeconds = 80
const morningSeconds = daySeconds * dryDay + fourHoursAfterDawnSeconds
const scenarioSeed = 4096
const stationSetbackM = 1.3
const crewSpacingM = 1.1
const fireWatchStation = extinguisherStations.find((station) => station.id === 'fire-watch') ?? extinguisherStations[0]

export const fireWatchScenario: Scenario = {
  id: 'fire-watch',
  title: 'Fire watch · Smoke reported',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.islandTime = morningSeconds
    state.weather = weatherAt(state.islandTime)
    Object.assign(state, { mission: 'complete', fire: 0 })
    state.events = { seed: scenarioSeed, nextFireAt: null, fire: null, firesOut: 0 }
    igniteFire(state.events, state.islandTime, { site: 'meadow-slope', size: 'patch' })
  },
  // The first crewmate stands at the foot of the tower stairs; the second waits by its fire station.
  placePlayer(player) {
    if (player.id === 0) standAt(player, fireWatchEntrance, 0)
    else standAt(player, offset({ ...fireWatchStation, heading: fireWatchStation.heading }, crewSpacingM, stationSetbackM), fireWatchStation.heading + Math.PI)
  },
}

const dryAfternoon = 15
// Both the quick clock and the long summer day give the crew a first
// pair through the north window shortly after they join.
const lateWatch = 23.5
const westfell = deckWatchers(fireWatches.find((site) => site.id === 'westfell')!)

export const headwatersScenario: Scenario = {
  id: 'headwaters',
  title: 'Headwaters · After the storm',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.islandTime = dryDay * daySeconds + secondsAtIslandHour(dryAfternoon)
    state.weather = weatherAt(state.islandTime)
    Object.assign(state, { mission: 'complete', fire: 0 })
    Object.assign(state.vehicles.pickup, headwaters.pickup)
  },
  placePlayer(player) {
    standAt(player, player.id === 0 ? headwaters.start : headwaters.partner)
  },
}

export const nightWatchScenario: Scenario = {
  id: 'night-watch',
  title: 'Westfell · Shooting stars',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.dayMinutes = summerDay
    state.islandTime = dryDay * daySeconds + secondsAtIslandHour(lateWatch)
    state.weather = weatherAt(state.islandTime)
    Object.assign(state, { mission: 'complete', fire: 0 })
  },
  placePlayer(player) {
    standAt(player, player.id === 0 ? westfell.point : westfell.partner)
  },
}

const glade = fireSite('pinewoods-glade')
const sideApproach = 1.68
const shoulder = 0.34
const earlyEvening = 17.18
const second = 2

export const returnScenario: Scenario = {
  id: 'returning-light',
  title: 'Pinewoods · The day after',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.islandTime = daySeconds + secondsAtIslandHour(earlyEvening)
    state.weather = weatherAt(state.islandTime)
    Object.assign(state, { mission: 'complete', fire: 0 })
    state.events = {
      seed: scenarioSeed,
      nextFireAt: null,
      fire: null,
      firesOut: second,
      earlier: [{ id: 1, site: glade.id, endedAt: fourHoursAfterDawnSeconds, size: 'blaze', burned: glade.hotspots.map((_, i) => i), outcome: 'rained-out' }],
      lastFire: { id: second, site: 'meadow-slope', endedAt: morningSeconds - daySeconds, size: 'spot', burned: [0], outcome: 'extinguished' },
    }
  },
  placePlayer(player) {
    const side = player.id ? 1 : -1
    standAt(player, { x: glade.x + shoulder, z: glade.z + sideApproach * side }, Math.atan2(0, -side))
  },
}
