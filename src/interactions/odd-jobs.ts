import { fireReachM, oddJob, oddReachM, oddSite, oddSubject, oddTasks, type OddTask } from '../odd-jobs.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { distance } from '../world.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'

export const oddJobActions = {
  'odd-spot': 'default',
  'odd-hand-in': 'default',
  'odd-lead': 'default',
  'odd-throw': 'default',
} as const satisfies InteractionPolicies
export type OddJobAction = keyof typeof oddJobActions
type Option = InteractionOption<OddJobAction>

const radius = 0.8
const lowM = 0.35
const chestM = 1.1

function spotOptions(task: OddTask, player: Player): Option[] {
  const job = oddJob(task.id)
  const { spots } = oddSite(task)
  // One bucket at a time, and a filled one is thrown before the next is filled.
  if (task.buckets?.includes(player.id)) return []
  return task.spots.flatMap(({ at, by }, index) => {
    // A partner may fetch the feed too when whoever has it is busy elsewhere.
    const free = by === null || (job.kind === 'stray' && by !== player.id && task.figure!.lead === null)
    if (!free || distance(player, spots[at]) > oddReachM) return []
    return [{ action: 'odd-spot' as const, subject: oddSubject(task, index), name: job.title, key: 'E', label: job.verb, at: aimedAt(spots[at], job.thing ? lowM : chestM), radius }]
  })
}

function figureOption(task: OddTask, player: Player): Option[] {
  const { figure } = task
  const { walker = '' } = oddSite(task)
  // Only one crewmate leads. A partner is not offered the lead until it is free.
  if (!figure || figure.lead !== null || distance(player, figure) > oddReachM) return []
  const animal = oddJob(task.id).kind === 'stray'
  // She only follows whoever has the feed.
  if (animal && task.spots[0].by !== player.id) return []
  const label = animal ? 'Rattle the feed bucket' : figure.met ? 'Lead the way again' : `Tell ${walker} you know the way`
  return [{ action: 'odd-lead', subject: oddSubject(task, 0), name: walker, key: 'E', label, at: aimedAt(figure, animal ? lowM : chestM), radius }]
}

function handInOption(task: OddTask, player: Player): Option[] {
  const job = oddJob(task.id)
  const { home } = oddSite(task)
  const carried = task.spots.filter(({ by }) => by === player.id).length
  if (job.kind !== 'gather' || !home || !carried || distance(player, home) > oddReachM) return []
  return [{ action: 'odd-hand-in', subject: oddSubject(task, 0), name: home.name, key: 'E', label: `${job.handIn} (${carried})`, at: aimedAt(home, lowM), radius }]
}

function throwOption(task: OddTask, player: Player): Option[] {
  const { at } = oddSite(task)
  if (!at || !task.buckets?.includes(player.id) || distance(player, at) > fireReachM) return []
  return [{ action: 'odd-throw', subject: oddSubject(task, 0), name: 'Fire', key: 'E', label: 'Throw the sand at the base', at: aimedAt(at, lowM), radius: 1 }]
}

// Everything an odd job or callout offers a crewmate on foot. Hands holding a crate or tool are full.
export function oddJobInteractions(state: Snapshot, player: Player, handsFull: boolean): Option[] {
  return oddTasks(state).flatMap((task) => [
    ...handInOption(task, player),
    ...(handsFull ? [] : [...throwOption(task, player), ...figureOption(task, player), ...spotOptions(task, player)]),
  ])
}

// What the crewmate has on them for odd jobs, for the mission card.
export function carriedFor(task: OddTask, player: Pick<Player, 'id'>) {
  return task.buckets?.includes(player.id) ? 1 : task.spots.filter(({ by }) => by === player.id).length
}
