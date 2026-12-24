import { secondsAtIslandHour } from '../../src/residents/schedule.ts'
import { walkInRooms } from '../../src/walk-in-rooms.ts'
import { standAt, type Scenario } from './scenario.ts'

const teaHour = 16
const besideDoor = 0.41
const outsideM = 1.8

// Both crewmates stand on the path to Tide Tea with the door open ahead.
export const teaRoomScenario: Scenario = {
  id: 'tide-tea',
  title: 'Seabrook · A cup together at Tide Tea',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.mission = 'complete'
    state.fire = 0
    state.islandTime = secondsAtIslandHour(teaHour)
  },
  placePlayer(player) {
    const { building, place } = walkInRooms[0]
    standAt(player, place({ x: player.id ? besideDoor : -besideDoor, z: -building.d / (1 + 1) - outsideM }), 0)
  },
}
