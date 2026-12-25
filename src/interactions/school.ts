import { schoolBellRope as rope, schoolLessons as lessons } from '../assets/geometry/school-room.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { bellRungFor } from '../school-bell.ts'
import { roomAt, roomFor } from '../walk-in-rooms.ts'
import { distance } from '../world.ts'
import type { InteractionOption, InteractionPolicies } from './definition.ts'

export const schoolActions = {
  'ring-school': 'default',
  'read-lesson': 'default',
  'look-find': 'default',
} as const satisfies InteractionPolicies
export type SchoolAction = keyof typeof schoolActions

const school = roomFor('school')
const pull = { ...school.place({ x: rope.x, z: rope.z }), y: rope.grip }
const board = { ...school.place({ x: lessons.board.x, z: lessons.board.z }), y: lessons.board.y }
const finds = lessons.finds.things.map(({ z }) => ({ ...school.place({ x: lessons.finds.x, z }), y: lessons.finds.y }))

export const readyToRing = (state: Snapshot) => (bellRungFor(state) ?? rope.again) >= rope.again

// The bell belongs to everybody. The rope keeps its prompt while the bell swings,
// so a quick second press never sits the player on the next chair. The host waits.
export function schoolInteractions(state: Snapshot, player: Player): InteractionOption<SchoolAction>[] {
  if (roomAt(player) !== school || !player.grounded || player.casting) return []
  const options: InteractionOption<SchoolAction>[] = []
  if (distance(player, pull) <= rope.reach) {
    options.push({ action: 'ring-school', key: 'E', name: rope.name, label: readyToRing(state) ? rope.label : rope.waiting, at: pull, radius: rope.aim })
  }
  const things = lessons.finds.things.flatMap(({ name, label }, subject): InteractionOption<SchoolAction>[] =>
    distance(player, finds[subject]) > lessons.reach ? [] : [{ action: 'look-find', key: 'E', subject, name, label, at: finds[subject], radius: lessons.aim }])
  options.push(...things.sort((a, b) => distance(a.at!, player) - distance(b.at!, player)))
  return options
}

// Offered after the chairs, so somebody beside a desk sits down with a plain E.
export function lessonInteractions(player: Player): InteractionOption<SchoolAction>[] {
  const { name, label, reach, aim } = lessons.board
  if (roomAt(player) !== school || !player.grounded || player.casting || distance(player, board) > reach) return []
  return [{ action: 'read-lesson', key: 'E', name, label, at: board, radius: aim }]
}
