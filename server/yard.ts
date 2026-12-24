import { teaTime } from './garden-guest.ts'
import { newBook, choose, openSail } from '../src/sailbloom.ts'
import type { CrewCommand } from './commands.ts'
import type { Snapshot } from '../src/protocol.ts'
import { available, belonging, shelfFor, type Decision } from '../src/yard.ts'
import { plotFor } from '../src/garden-sites.ts'
import { changeProblem } from '../src/yard-space.ts'
import { interactions } from '../src/interaction-options.ts'
import type { CrewMember } from './crew.ts'

function arrange(state: Snapshot, member: CrewMember, decision: Decision, home?: number) {
  const { player } = member
  const { id, version, at } = decision
  const life = state.greenLife
  const plot = plotFor(home)
  const item = shelfFor(plot).find((p) => p.id === id)
  if (!life || !item || !available(life, item, home)) return false
  const problem = changeProblem(state, decision, plot)
  if (problem) {
    member.notify?.({ type: 'yard-result', text: problem, saved: false })
    return false
  }
  const garden = home === undefined ? (life.garden ??= { pieces: [] }) : (life.rooms[home].patio ??= { pieces: [] })
  const entry = belonging(garden, id)
  const next = { id, by: player.id, version: version + 1, at, packed: at ? undefined : entry?.at ?? undefined }
  if (entry) Object.assign(entry, next)
  else garden.pieces.push(next)
  member.notify?.({ type: 'yard-result', text: at ? 'Placed ' + item.name : 'Put away ' + item.name, saved: true })
  return true
}

export function placeOrPlant(state: Snapshot, member: CrewMember, message: Extract<CrewCommand, { type: 'sailbloom' | 'arrange' }>) {
  const home = message.type === 'arrange' ? message.home : undefined
  if (home !== undefined && home !== member.player.id) {
    member.notify?.({ type: 'yard-result', text: 'Only the owner can arrange this patio', saved: false })
    return false
  }
  if (!interactions(state, member.player).some((o) => o.action === 'plan-yard' && o.subject === home)) return false
  if (message.type === 'arrange') return arrange(state, member, message.decision, home)
  const garden = state.greenLife?.garden
  if (!garden || !belonging(garden, 'petals')?.at) return false
  const book = garden.flowers ?? newBook()
  if (!choose(book, message.move, member.player.id, state.islandTime, state.dayMinutes)) {
    member.notify?.({ type: 'yard-result', text: 'The flowers changed. Take another look.', saved: false })
    return false
  }
  garden.flowers = book
  return true
}

export function tend(state: Snapshot, checkpoint?: () => void) {
  const book = state.greenLife?.garden?.flowers
  if (!book) return
  const opened = openSail(book, state.islandTime)
  if (teaTime(state) || opened) checkpoint?.()
}
