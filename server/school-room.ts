import { schoolLessons } from '../src/assets/geometry/school-room.ts'
import { readyToRing, type SchoolAction } from '../src/interactions/school.ts'
import type { Snapshot } from '../src/protocol.ts'
import { motionTime } from '../src/weather.ts'
import type { InteractionHandlers } from './interactions.ts'

export function schoolRoomHandlers(state: Snapshot): InteractionHandlers<SchoolAction> {
  return {
    // One time on the host, so both screens swing and sound the same bell.
    'ring-school'() {
      if (readyToRing(state)) state.schoolBell = motionTime(state)
    },
    'read-lesson': (member) => member.notify?.({ type: 'green-news', text: schoolLessons.board.note }),
    'look-find'(member, subject) {
      const find = schoolLessons.finds.things[subject]
      if (find) member.notify?.({ type: 'green-news', text: find.note })
    },
  }
}
