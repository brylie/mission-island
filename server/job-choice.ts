import { jobs, type JobId } from '../src/jobs.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { boardRules } from '../src/storylines/board-rules.ts'

type Board = Pick<Snapshot, 'mission' | 'jobs' | 'oddJobs' | 'items' | 'ferryRepair' | 'farmWork'>

const jobIds = Object.keys(jobs) as JobId[]

export function jobBlocked(state: Board, player: Player, id: JobId) {
  return boardRules(jobs[id]).find((rule) => !rule.ready(state, player))?.block
}

export function availableJobs(state: Board, player: Player) {
  return jobIds.filter((id) => !jobBlocked(state, player, id))
}

export type JobBlock = NonNullable<ReturnType<typeof jobBlocked>>
