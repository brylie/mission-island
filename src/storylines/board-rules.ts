import { atJobBoard, type jobs } from '../jobs.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { starterFinished, starterFinishId } from './starter.ts'

type Board = Pick<Snapshot, 'mission' | 'jobs' | 'oddJobs' | 'items' | 'ferryRepair' | 'farmWork'>
type Job = typeof jobs[keyof typeof jobs]

export const boardStarter = { block: 'starter-mission', from: starterFinishId, condition: 'Starter shift complete', ready: starterFinished } as const
const rules = [
  boardStarter,
  { block: 'active-order', condition: 'No active order or odd job.', ready: (state: Board) => !state.jobs.active && !state.oddJobs?.active },
  { block: 'away-from-board', condition: 'Awake on foot at the board.', ready: (_: Board, player: Player) => atJobBoard(player) && !player.sleeping },
  { block: 'hands-full', condition: 'Empty hands.', ready: (state: Board, player: Player) => !state.items.some((item) => item.holder === player.id) },
  { block: 'handling-barrow', condition: 'Set down the barrow.', ready: (state: Board, player: Player) => state.farmWork.barrow?.handler !== player.id },
] as const
const timber = { block: 'timber-haul', condition: 'No timber haul in progress.', ready: (state: Board) => !state.ferryRepair.haul } as const
const deliveryRules = [...rules, timber]

// Without a job, the rules for any odd job.
export function boardRules(job?: Job) {
  return job?.kind === 'delivery' ? deliveryRules : rules
}
