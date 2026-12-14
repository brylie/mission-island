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
  title: 'The silver page · Ask Tove at Seabrook Hall',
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
