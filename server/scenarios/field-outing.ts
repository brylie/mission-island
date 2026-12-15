import { recordEntry } from '../../src/journal/journal.ts'
import { goldfinch } from '../../src/assets/geometry/goldfinch.ts'
import { ines, firstConcert } from '../../src/worlds/starter/residents/ines.ts'
import { firstPassage } from '../../src/residents/penny-favors.ts'
import { keepFavor } from '../../src/residents/trust.ts'
import { kit } from '../../src/worlds/starter/residents/kit.ts'
import { pitches } from '../../src/playgrounds.ts'
import { lanternWater as pond } from '../../src/assets/geometry/lantern-site.ts'
import { cleats } from '../../src/boat-loft.ts'
import { firstGreen } from '../../src/green-life.ts'
import { newMoon, roseMoon } from '../../src/lantern-moon.ts'
import { daySeconds, summerDay } from '../../src/weather.ts'
import { tove } from '../../src/worlds/starter/residents/tove.ts'
import { mara } from '../../src/worlds/starter/residents/mara.ts'
import { standAt, type Scenario } from './scenario.ts'

const fieldOutingSeconds = 30
const firstCrewLateralM = -0.4
const secondCrewLateralM = 0.45
const crewDockSetbackM = 1.65

export const fieldOutingScenario: Scenario = {
  id: 'field-outing',
  title: 'Field outing · Mara’s clues at the fishing dock',
  island: 'Juniper Island',
  prepareWorld(state) {
    // 07:30 gives the crew a dry first visit before the late-morning shower.
    state.islandTime = fieldOutingSeconds
  },
  placePlayer(player) {
    const { work } = mara.schedule
    standAt(player, { x: work.x + (player.id === 0 ? firstCrewLateralM : secondCrewLateralM), z: work.z + crewDockSetbackM }, Math.PI)
  },
}

const readingHour = 80
const librarySetback = 1.25
export const juniperScenario: Scenario = {
  id: 'juniper',
  title: 'Juniper · The silver page',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.islandTime = readingHour
    state.mission = 'complete'
    state.fire = 0
  },
  placePlayer(player) {
    const { work } = tove.schedule
    standAt(player, { x: work.x + (player.id === 0 ? firstCrewLateralM : secondCrewLateralM), z: work.z - librarySetback })
  },
}

const coveMorning = 58
const middleShadeX = 33.5
const seaEdge = -38
const swimmersApart = 1.95
const skiffEast = 45.5
const skiffSouth = -48.25
const coveSkiff = { x: skiffEast, z: skiffSouth, heading: Math.PI }
export const kelpMorning: Scenario = {
  id: 'kelp',
  title: 'Through the kelp · Driftwood with fins',
  island: 'Juniper Island',
  prepareWorld(state) {
    juniperScenario.prepareWorld!(state)
    state.islandTime = coveMorning
    Object.assign(state.skiff, coveSkiff)
    for (const id of ['tove-silver', 'tove-return']) {
      const loan = tove.favors.find((favor) => favor.id === id)
      if (loan) keepFavor(state, tove, loan)
    }
    for (const id of ['sight:school', 'sight:kelp']) {
      recordEntry(state.journal, id, { t: fieldOutingSeconds, at: 'Driftwood Beach' })
    }
  },
  placePlayer(player) {
    standAt(player, { z: seaEdge, x: middleShadeX + player.id * swimmersApart }, Math.PI)
  },
}

export const marketSong: Scenario = {
  id: 'goldfinch',
  title: 'Two Left Boots · Music for market day',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.islandTime = readingHour
    state.mission = 'complete'
    state.fire = 0
  },
  placePlayer(player) {
    const { work } = ines.schedule
    standAt(player, { x: work.x + (player.id === 0 ? firstCrewLateralM : secondCrewLateralM), z: work.z + librarySetback })
    player.heading = Math.PI
  },
}

const crankSide = 0.79
const musicSetback = 1.36
export const encore: Scenario = {
  id: 'encore',
  title: 'Two Left Boots · One handle each',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.islandTime = daySeconds + readingHour
    state.mission = 'complete'
    state.fire = 0
    const life = state.greenLife ??= firstGreen()
    const hand = { id: 0, name: 'Lou' }
    life.song = { told: 0, found: hand, hands: [hand], along: goldfinch.stage, across: 0, free: fieldOutingSeconds, home: readingHour }
    keepFavor(state, ines, firstConcert)
  },
  placePlayer(player) {
    const { x, z } = goldfinch.market
    standAt(player, { x: x + (player.id ? crankSide : -crankSide), z: z + musicSetback })
    player.heading = Math.PI
  },
}

const workshopApproach = 1.42
export const shipyard: Scenario = {
  id: 'shipyard',
  title: 'Penny Post · A print for the crew',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.islandTime = daySeconds + readingHour
    const life = state.greenLife ??= firstGreen()
    life.penny = {
      runs: 1,
      asked: 0,
      found: 1,
      loan: 0,
      repair: { by: 1, kind: 'sail', at: fieldOutingSeconds },
      first: { launched: 1, met: 0, afloat: true, arrived: readingHour },
      reply: readingHour,
    }
    keepFavor(state, mara, firstPassage)
  },
  placePlayer(player) {
    const { work } = kit.schedule
    standAt(player, { x: work.x + (player.id === 0 ? firstCrewLateralM : secondCrewLateralM), z: work.z - workshopApproach })
  },
}

const loftSetback = 3.37
const catches = 3
export const loftScenario: Scenario = {
  id: 'loft',
  title: 'The Weather Boat · A little passenger',
  island: 'Juniper Island',
  prepareWorld(state) {
    juniperScenario.prepareWorld!(state)
    state.islandTime += daySeconds
    const life = state.greenLife ??= firstGreen()
    life.lantern = { rung: catches, flags: [0, 1], hands: [[1, 0], [1, 0], [0, 1]], voyages: 1, first: readingHour }
  },
  placePlayer(player) {
    const { x, z } = cleats[player.id]
    standAt(player, { x, z: z - loftSetback })
  },
}

const nights = [
  ['pearl', 'Pearl moon', 0],
  ['starlight', 'New moon', newMoon],
  ['rose', 'Rose Moon', roseMoon],
] as const
const moonriseSeconds = 281
const towardsValley = 0.15
const dockPoint = 255.91

export const lanternScenarios: Scenario[] = nights.map(([id, title, night]) => ({
  id,
  title: 'Lantern Water · ' + title,
  island: 'Juniper Island',
  prepareWorld(state) {
    juniperScenario.prepareWorld!(state)
    state.dayMinutes = summerDay
    state.islandTime = daySeconds * night + moonriseSeconds
  },
  placePlayer(player) {
    standAt(player, { x: pond.deck.x + (player.id === 0 ? firstCrewLateralM : secondCrewLateralM), z: dockPoint }, towardsValley)
  },
}))

const partnerGap = 2.58
export const schoolyard: Scenario = {
  id: 'schoolyard',
  title: 'Seabrook · A game after school',
  island: 'Juniper Island',
  prepareWorld(state) {
    juniperScenario.prepareWorld!(state)
  },
  placePlayer(player) {
    const { x, z } = pitches.hoops
    standAt(player, { x: x + player.id * partnerGap, z }, 0)
  },
}
