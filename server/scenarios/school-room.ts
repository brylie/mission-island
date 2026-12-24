import { secondsAtIslandHour } from '../../src/residents/schedule.ts'
import { roomFor } from '../../src/walk-in-rooms.ts'
import { standAt, type Scenario } from './scenario.ts'

const lessonHour = 9
const besideDoor = 0.41
const outsideM = 1.3

// Both crewmates stand on the flags under the painted sunrise, door open ahead.
export const schoolRoomScenario: Scenario = {
  id: 'school-bell',
  title: 'Seabrook · Ring the school bell',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.mission = 'complete'
    state.fire = 0
    state.islandTime = secondsAtIslandHour(lessonHour)
  },
  placePlayer(player) {
    const { building, place } = roomFor('school')
    standAt(player, place({ x: player.id ? besideDoor : -besideDoor, z: -building.d / (1 + 1) - outsideM }), 0)
  },
}
