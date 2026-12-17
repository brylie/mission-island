import { crateCredit } from './ore-contracts.ts'
import { boardCopy, installedBoard } from './storylines/board.ts'
import { jobBoardGeometry } from './assets/geometry/site-props.ts'
import type { Goods } from './farm.ts'
import type { Player, Snapshot } from './protocol.ts'
import { distance, town } from './world.ts'
import type { Point } from './world.ts'

import { harborJobSites } from './worlds/starter/layout/places.ts'

const jobBoardReach = 2.8
const farmSupplyCrates = 2
const beachGearCrates = 3
const fishOrderCount = 2
const carrotOrderCount = 2

export const jobBoard = { ...harborJobSites.board, geometry: jobBoardGeometry }
export const deliveryRadius = 4.5
export const lookoutSprayReach = 5
export const secondIslandGoal = 4

type Job = { title: string, quantity: number, coins: number } & (
  { kind: 'delivery', driverXp: typeof crateCredit, cargo: string, color: string, destination: string, drop: Point }
  | { kind: 'market', goods: keyof Goods }
)

export function boardJobs(rows = installedBoard) {
  return {
    'farm-supplies': { ...boardCopy(rows, 'farm-supplies'), kind: 'delivery', driverXp: crateCredit, cargo: 'seed crates', color: '#a9d69f', quantity: farmSupplyCrates, destination: 'Island Farm', drop: harborJobSites.farmDrop },
    'beach-gear': { ...boardCopy(rows, 'beach-gear'), kind: 'delivery', driverXp: crateCredit, cargo: 'beach gear crates', color: '#8cdaec', quantity: beachGearCrates, destination: 'Driftwood Beach', drop: harborJobSites.beachDrop },
    'market-fish': { ...boardCopy(rows, 'market-fish'), kind: 'market', goods: 'fish', quantity: fishOrderCount },
    'market-carrots': { ...boardCopy(rows, 'market-carrots'), kind: 'market', goods: 'carrots', quantity: carrotOrderCount },
  } satisfies Record<string, Job>
}

export const jobs = boardJobs()

export type JobId = keyof typeof jobs
export type JobBoardState = { active: { id: JobId, progress: number, agreedCoins?: number } | null, completed: number }

export function isJobId(value: unknown): value is JobId {
  return typeof value === 'string' && Object.hasOwn(jobs, value)
}

export function activeJob(state: Pick<Snapshot, 'jobs'>) {
  return state.jobs.active ? jobs[state.jobs.active.id] : undefined
}

export function deliveryDrop(state: Pick<Snapshot, 'mission' | 'jobs'>) {
  if (state.mission === 'delivery') return town
  const job = activeJob(state)
  return job?.kind === 'delivery' ? job.drop : undefined
}

export function orderContribution(state: Pick<Snapshot, 'jobs'>, goods: Goods) {
  const active = state.jobs.active
  if (!active) return undefined
  const job = jobs[active.id]
  if (job.kind === 'delivery') return undefined
  const quantity = Math.min(job.quantity - active.progress, goods[job.goods])
  return quantity > 0 ? { goods: job.goods, quantity } : undefined
}

export function atJobBoard(player: Player) {
  return !player.seat && player.grounded && !player.swimming && !player.onBed && distance(player, jobBoard) < jobBoardReach
}
