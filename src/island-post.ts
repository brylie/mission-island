import { firstPrint } from './residents/penny-favors.ts'
import { brassModel, brassPockets } from './assets/geometry/seabrook-post.ts'
import { ferryServiceRestored } from './ferry-repair.ts'
import { heldItem } from './interactions/cargo.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './interactions/definition.ts'
import type { Player, Snapshot } from './protocol.ts'
import { daySeconds } from './weather.ts'
import { distance } from './world.ts'
import { rounds } from './worlds/starter/residents/rounds.ts'

const radius = 0.51
const reach = 2.5
export const handoffLimit = 2
const first = 'weather'
export const printRound = {
  id: 'shipyard',
  after: firstPrint.id,
  ready: ({ greenLife }: Snapshot) => greenLife?.penny?.print !== undefined && !greenLife.post?.stamped,
} as const
const ordinary = [first, 'tea', 'garden', 'sail'] as const
const restored = ['reunion', 'garden', 'tea', first, 'sail'] as const

export function needsFerry(id: string) {
  return restored.some((key) => key === id) && !ordinary.some((key) => key === id)
}
export const postPay = 6

export interface Postbook {
  count: number
  stamped?: true
  completedDay?: number
  last?: keyof typeof rounds
  active?: { id: keyof typeof rounds, collected: number[] }
}

// The partners have already handed the letter over even if they haven't
// taken the reply back to the hall. The last drawing stays while another
// errand is under way. This uses exactly the pages in old and new saves.
export function currentDrawing(post?: Postbook) {
  const active = post?.active
  return active && active.collected.length >= handoffLimit ? active.id : post?.last
}

export const posting = {
  'start-round': 'default',
  'carry-letter': 'default',
} as const satisfies InteractionPolicies
export type PostAction = keyof typeof posting

export function postDay(state: Pick<Snapshot, 'islandTime'>) {
  return Math.floor(state.islandTime / daySeconds)
}

export function nextRound(state: Snapshot) {
  const post = state.greenLife?.post
  if (post?.active) return post.active.id
  if (post?.completedDay === postDay(state)) return
  if (printRound.ready(state)) return printRound.id
  const routes = ferryServiceRestored(state) ? restored : ordinary
  const index = (post?.count ?? 0) % routes.length
  return routes[index] === post?.last ? routes[(index + 1) % routes.length] : routes[index]
}

export function postGuide(state: Snapshot) {
  const active = state.greenLife?.post?.active
  if (!active) return
  const route = rounds[active.id]
  const step = active.collected.length
  const previous = step ? route.replies[step - 1] + ' ' : ''
  const target = route.stops[step] ?? 'post'
  const next = step >= handoffLimit ? 'File the reply at the clock hall.' : `Find the brass pocket at ${brassPockets[target].name}.`
  return { title: route.title, detail: route.letter, next: previous + next, target }
}

export function postInteractions(state: Snapshot, player: Player): InteractionOption<PostAction>[] {
  if (!state.greenLife || !player.grounded || player.truckSurface || player.onBed || heldItem(state, player)) return []
  const active = postGuide(state)
  const target = active?.target ?? 'post'
  const pocket = brassPockets[target]
  if (distance(player, pocket) > reach) return []
  const id = nextRound(state)
  if (!id) return []
  const index = state.greenLife.post?.active?.collected.length ?? 0
  const reply = id === printRound.id ? 'Stamp the reply with Penny' : 'File the reply'
  const label = active ? (index >= handoffLimit ? reply : 'Exchange letters') : `Take the post · ${rounds[id].title}`
  const subject = (state.greenLife.post?.count ?? 0) * (handoffLimit + 1) + index
  return [{ action: active ? 'carry-letter' : 'start-round', key: 'E', subject, favor: id, label, name: 'Village post', at: aimedAt(pocket, brassModel.y), radius }]
}

function validStamp({ stamped, count, active, last }: Postbook, printed: boolean) {
  if (!Number.isSafeInteger(count) || count < 0 || (last === printRound.id && !stamped)) return false
  if (active?.id === printRound.id) return printed && !stamped
  return stamped === undefined || (printed && stamped === true && count > 0)
}

export function validPost(value: unknown, now: number, printed = false) {
  if (value === undefined) return true
  if (!value || typeof value !== 'object') return false
  const { count, completedDay, active, last } = value as Postbook
  if (count > postDay({ islandTime: now }) + 1) return false
  if (!validStamp(value as Postbook, printed)) return false
  if (count === 0 && (completedDay !== undefined || last !== undefined)) return false
  if (count && (typeof last !== 'string' || !Object.hasOwn(rounds, last) || typeof completedDay !== 'number'
    || !Number.isInteger(completedDay) || completedDay < count - 1 || completedDay > postDay({ islandTime: now }))) return false
  return active === undefined || Boolean(active && typeof active.id === 'string' && Object.hasOwn(rounds, active.id)
    && Array.isArray(active.collected) && active.collected.length <= handoffLimit && active.collected.every((id) => id === 0 || id === 1))
}
