import type { IslandSave } from './save.ts'
import { isOddJobId, initialOddJobs, oddJob, type OddJob, type OddJobState, type OddTask } from '../src/odd-jobs.ts'
import { daySeconds } from '../src/weather.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const isShare = (value: unknown) => typeof value === 'number' && value >= 0 && value <= 1
const isPlace = (value: unknown) => typeof value === 'number' && Number.isFinite(value)

function isSpot(value: unknown) {
  return isRecord(value) && isCount(value.at) && (value.by === null || value.by === 'done' || isCount(value.by))
}

function isFigure(value: unknown) {
  return isRecord(value) && [value.x, value.z, value.heading].every(isPlace) && typeof value.met === 'boolean'
    && (value.lead === null || isCount(value.lead))
}

const absentOr = (check: (value: unknown) => boolean) => (value: unknown) => value === undefined || check(value)

function isTask(value: unknown, runs: number) {
  if (!isRecord(value) || typeof value.id !== 'string' || !isCount(value.run) || value.run > runs || !isCount(value.site)) return false
  if (!Array.isArray(value.spots) || !value.spots.every(isSpot) || typeof value.answered !== 'boolean' || !isPlace(value.waited)) return false
  return absentOr(isShare)(value.heat) && absentOr(isFigure)(value.figure)
    && absentOr((ids) => Array.isArray(ids) && ids.every(isCount))(value.buckets)
}

function isTally(value: unknown) {
  return isRecord(value) && Object.values(value).every(isCount)
}

function isOffer(value: unknown, runs: number) {
  return isRecord(value) && typeof value.id === 'string' && isCount(value.site) && absentOr((task) => isTask(task, runs))(value.task)
}

// Checks the shape only. Saves from before odd jobs have no record, and the host starts one.
export function validOddJobs(value: unknown, islandTime: number) {
  if (value === undefined) return true
  if (!isRecord(value) || !isCount(value.seed) || !isCount(value.runs)) return false
  const { runs } = value
  const today = Math.floor(islandTime / daySeconds)
  const isDay = (day: unknown) => day === null || (isCount(day) && day <= today)
  if (![value.since, value.posted, value.called].every(isDay)) return false
  if (!isTally(value.done) || !isTally(value.thanks) || !isRecord(value.recent)) return false
  if (!Object.values(value.recent).every((last) => isRecord(last) && isCount(last.site) && isCount(last.day))) return false
  if (!Array.isArray(value.offers) || !value.offers.every((offer) => isOffer(offer, runs))) return false
  return [value.active, value.callout].every((task) => task === null || isTask(task, runs))
}

// Each kind of task carries its own moving part and no other.
function hasParts({ spots, heat, buckets, figure }: OddTask, kind: OddJob['kind']) {
  const fire = heat !== undefined && buckets !== undefined
  if (kind === 'fire') return fire && !figure
  if (heat !== undefined || buckets !== undefined) return false
  if (kind === 'search' || kind === 'stray') return figure !== undefined
  // A job still under way has some work left.
  return !figure && spots.some(({ by }) => by !== 'done')
}

// Whether today's catalogue still has this job, this site and these spots.
function fits(task: OddTask | null | undefined, callout: boolean) {
  if (!task || !isOddJobId(task.id)) return false
  const job = oddJob(task.id)
  const site = job.sites.at(task.site)
  return (job.posted === 'callout') === callout && task.site < job.sites.length && task.spots.length === job.count
    && task.spots.every(({ at }) => at < site!.spots.length) && hasParts(task, job.kind)
}

// Carried things go back where they were, and a walker waits, when whoever had them is gone.
export function letGo(task: OddTask, player?: number) {
  const theirs = (id: unknown) => typeof id === 'number' && (player === undefined || id === player)
  for (const spot of task.spots) if (theirs(spot.by)) spot.by = null
  if (task.buckets) task.buckets = task.buckets.filter((id) => !theirs(id))
  if (task.figure && theirs(task.figure.lead)) task.figure.lead = null
}

const seedRange = 2147483648

export function restoreOddJobs(save?: { world: Pick<IslandSave['world'], 'oddJobs'> }, random: () => number = Math.random): OddJobState {
  const saved = save?.world.oddJobs
  if (!saved) return initialOddJobs(Math.floor(random() * seedRange))
  const odd = structuredClone(saved)
  // A later version may rename a job or move its spots. Drop what no longer fits and keep the island.
  const known = <T>(tally: Partial<Record<string, T>>) => Object.fromEntries(Object.entries(tally).filter(([id]) => isOddJobId(id)))
  odd.done = known(odd.done)
  odd.recent = known(odd.recent)
  if (!fits(odd.active, false)) odd.active = null
  if (!fits(odd.callout, true)) odd.callout = null
  odd.offers = odd.offers.filter(({ id, site }) => isOddJobId(id) && site < oddJob(id).sites.length)
  for (const offer of odd.offers) if (!fits(offer.task, false)) delete offer.task
  for (const task of [odd.active, odd.callout, ...odd.offers.map((offer) => offer.task)]) if (task) letGo(task)
  return odd
}
