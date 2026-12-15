import type { Snapshot } from '../src/protocol.ts'
import { available, belonging, catalogue, type Decision, type PieceKey } from '../src/yard.ts'
import { changeProblem } from '../src/yard-space.ts'
import { interactions } from '../src/interaction-options.ts'
import type { CrewMember } from './crew.ts'

export function purchase(state: Snapshot, id: PieceKey, by: number) {
  const life = state.greenLife
  const item = catalogue(id)
  if (!life || !item?.price || state.crewCoins < item.price || available(life, item)) return
  const garden = life.garden ??= { pieces: [] }
  garden.pieces.push({ id, by, version: 1, at: null })
  state.crewCoins -= item.price
}

export function arrange(state: Snapshot, member: CrewMember, decision: Decision) {
  const { player } = member
  const { id, version, at } = decision
  const life = state.greenLife
  const item = catalogue(id)
  if (!life || !item || !available(life, item)
    || !interactions(state, player).some((o) => o.action === 'plan-yard')) return false
  const problem = changeProblem(state, decision)
  if (problem) {
    member.notify?.({ type: 'yard-result', text: problem, saved: false })
    return false
  }
  const garden = life.garden ??= { pieces: [] }
  const entry = belonging(garden, id)
  const next = { id, by: player.id, version: version + 1, at, packed: at ? undefined : entry?.at ?? undefined }
  if (entry) Object.assign(entry, next)
  else garden.pieces.push(next)
  member.notify?.({ type: 'yard-result', text: at ? 'Placed ' + item.name : 'Put away ' + item.name, saved: true })
  return true
}
