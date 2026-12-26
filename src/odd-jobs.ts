import type { Snapshot } from './protocol.ts'
import { standingOf } from './residents/trust.ts'
import { seededRandom } from './seeded-random.ts'
import { bearingDegrees, compassName } from './spotting.ts'
import type { Point, Pose } from './world.ts'
import type { oddCarry } from './assets/geometry/odd-jobs.ts'
import { oddJobRules } from './worlds/starter/layout/odd-job-rules.ts'
import { oddJobCatalog } from './worlds/starter/layout/odd-jobs.ts'

// Odd jobs are paid work outside the story. The host pins a few to the harbor board each dawn. A
// callout is the unplanned kind: it happens somewhere on the island and the crew may answer it.
const crafts = {
  shore: 'Shore work',
  woods: 'Woodcraft',
  town: 'Town work',
  farm: 'Farm work',
  rescue: 'Rescue',
} as const
export type Craft = keyof typeof crafts
export const craftIds = Object.keys(crafts) as Craft[]
export const craftNames: Record<Craft, string> = crafts

interface OddPlace extends Point { name: string }

interface OddSite {
  name: string
  // Where things wait: litter to lift, lamps to wipe, signs to read, or the bucket stand.
  spots: readonly Point[]
  // Where gathered things go, or where someone is led.
  home?: OddPlace
  // The fire, the missing walker or the stray animal.
  at?: Point
  walker?: string
  story?: string
}

export type OddThing = 'litter' | 'parcel' | 'sticks' | 'float' | 'leaves' | 'tray' | 'ribbon' | 'kit' | 'sign' | 'feed' | 'limb' | 'cloth'

export interface OddJob {
  id: string
  // gather: pick things up and hand them in. round: do one thing at each spot. fire, search and
  // stray are the three callouts with a moving part.
  kind: 'gather' | 'round' | 'fire' | 'search' | 'stray'
  posted: 'familiar' | 'sometimes' | 'callout'
  // An urgent callout keeps other emergencies away until it ends.
  urgent?: boolean
  resident: string
  craft: Craft
  title: string
  ask: string
  thing?: OddThing
  // The label that floats over each waiting spot.
  tag: string
  noun: string
  verb: string
  handIn?: string
  // How a callout ends well, in a few words.
  finished?: string
  // What the residents did when nobody answered.
  settled?: string
  // One true thing the work teaches, shown with the pay.
  lesson: string
  coins: number
  count: number
  weight: number
  cooldownDays?: number
  when?: 'dry' | 'wet' | 'windy'
  needs?: { craft: Craft, level: number }
  sites: readonly OddSite[]
}

type Catalog = typeof oddJobCatalog
export type OddJobId = Catalog[number]['id']
export const oddJobs: readonly (OddJob & { id: OddJobId })[] = oddJobCatalog

export interface OddSpot {
  // Index into the site's spots.
  at: number
  // The crewmate carrying it, 'done' once dealt with, or null while it waits.
  by: number | 'done' | null
}

// A walker or animal that follows a crewmate home.
interface OddFigure extends Pose {
  lead: number | null
  met: boolean
}

export interface OddTask {
  id: OddJobId
  // Counts up for every task, so an old prompt can never act on a newer one.
  run: number
  site: number
  spots: OddSpot[]
  // Set once the crew works on a callout. Hearing the walker call is not enough.
  answered: boolean
  // Awake seconds since the callout began or since the crew last got somewhere with it.
  waited: number
  heat?: number
  buckets?: number[]
  figure?: OddFigure
}

export interface OddJobState {
  seed: number
  runs: number
  // The first island day with odd jobs, and the last day whose board and callout were decided.
  since: number | null
  posted: number | null
  called: number | null
  // A job set aside keeps its half-done task until the next dawn.
  offers: { id: OddJobId, site: number, task?: OddTask }[]
  active: OddTask | null
  callout: OddTask | null
  // Completed jobs, by id. Craft levels and goodwill are read from these.
  done: Partial<Record<OddJobId, number>>
  // Each job's last site and the last day it was offered.
  recent: Partial<Record<OddJobId, { site: number, day: number }>>
  // Trust points already given for odd jobs, by resident.
  thanks: Record<string, number>
}

export const oddReachM = 2.4
export const fireReachM = 4
export const callRangeM = 18
export const { craftLevels } = oddJobRules
const skilledLevel = 2
const subjectStride = 16

export function initialOddJobs(seed: number): OddJobState {
  return { seed, runs: 0, since: null, posted: null, called: null, offers: [], active: null, callout: null, done: {}, recent: {}, thanks: {} }
}

export function oddJob(id: OddJobId) {
  return oddJobs.find((job) => job.id === id)!
}

export function isOddJobId(value: unknown): value is OddJobId {
  return oddJobs.some((job) => job.id === value)
}

export function oddSite(task: Pick<OddTask, 'id' | 'site'>): OddSite {
  return oddJob(task.id).sites[task.site]
}

export function oddTasks(state: Pick<Snapshot, 'oddJobs'>) {
  return [state.oddJobs?.callout, state.oddJobs?.active].filter((task): task is OddTask => Boolean(task))
}

export function urgentCallout(state: Pick<Snapshot, 'oddJobs'>) {
  const callout = state.oddJobs?.callout
  return Boolean(callout && oddJob(callout.id).urgent)
}

export function craftJobs(done: OddJobState['done'], craft: Craft) {
  return oddJobs.reduce((total, job) => total + (job.craft === craft ? done[job.id] ?? 0 : 0), 0)
}

export function craftLevel(done: OddJobState['done'], craft: Craft) {
  const jobs = craftJobs(done, craft)
  return craftLevels.findLastIndex((level) => jobs >= level.jobs)
}

export type OddLoad = keyof typeof oddCarry

// What a task has in people's hands, and whose. Small things go in a pocket.
export function oddCarried(task: OddTask): { load: OddLoad, by: number[] } | undefined {
  if (task.buckets) return { load: 'bucket', by: task.buckets }
  const { thing } = oddJob(task.id)
  if (thing !== 'feed' && thing !== 'kit' && thing !== 'parcel') return
  return { load: thing, by: task.spots.flatMap(({ by }) => typeof by === 'number' ? [by] : []) }
}

export function oddLoadOf(state: Pick<Snapshot, 'oddJobs'>, player: number) {
  return oddTasks(state).map(oddCarried).find((carried) => carried?.by.includes(player))?.load
}

export function oddJobPay(done: OddJobState['done'], job: OddJob) {
  return job.coins + (craftLevel(done, job.craft) >= skilledLevel ? 1 : 0)
}

// How many trust points this resident's completed odd jobs have earned in total.
function goodwillEarned(done: OddJobState['done'], resident: string) {
  const jobs = oddJobs.reduce((total, job) => total + (job.resident === resident ? done[job.id] ?? 0 : 0), 0)
  return oddJobRules.goodwillJobs.filter((needed) => jobs >= needed).length
}

export function owedGoodwill(state: Pick<Snapshot, 'residents'>, odd: OddJobState, resident: string) {
  const record = state.residents[resident]
  // A crew that broke a promise mends it with that resident first. The goodwill waits.
  if (!record || standingOf(record) === 'wronged') return 0
  return goodwillEarned(odd.done, resident) - (odd.thanks[resident] ?? 0)
}

export function oddSubject(task: OddTask, index: number) {
  return task.run * subjectStride + index
}

export function readOddSubject(state: Pick<Snapshot, 'oddJobs'>, subject: number) {
  const task = oddTasks(state).find(({ run }) => run === Math.floor(subject / subjectStride))
  return task && { task, index: subject % subjectStride }
}

export function oddProgress(task: OddTask) {
  const finished = task.spots.filter(({ by }) => by === 'done').length
  const carried = task.spots.filter(({ by }) => typeof by === 'number').length
  return { finished, carried, total: task.spots.length }
}

// The middle of a job's spots.
function oddCentre(task: Pick<OddTask, 'id' | 'site'>) {
  const { spots } = oddSite(task)
  const mean = (axis: 'x' | 'z') => spots.reduce((sum, spot) => sum + spot[axis], 0) / spots.length
  return { x: mean('x'), z: mean('z') }
}

// The next place a sign points to: another sign, then the walker.
export function signBearing(task: OddTask, index: number) {
  const site = oddSite(task)
  const from = site.spots[task.spots[index].at]
  const next = task.spots[index + 1]
  return compassName(bearingDegrees(from, next ? site.spots[next.at] : task.figure ?? site.at!))
}

// The area worth searching closes in with each sign. Its centre is offset, so the ring never gives
// the walker's exact spot away.
const { searchRadiiM } = oddJobRules
const searchOffsetShare = 0.55
export function searchArea(task: OddTask) {
  const { finished } = oddProgress(task)
  const radius = searchRadiiM[Math.min(finished, searchRadiiM.length - 1)]
  const at = oddSite(task).at!
  const turn = seededRandom(task.run)() * (Math.PI + Math.PI)
  return { x: at.x + Math.sin(turn) * radius * searchOffsetShare, z: at.z + Math.cos(turn) * radius * searchOffsetShare, radius }
}

// Where to send someone for this work. A search only ever names its ring until the walker is met.
export function oddWhere(task: OddTask): Point {
  if (oddJob(task.id).kind === 'search' && !task.figure!.met) return searchArea(task)
  return task.figure ?? oddSite(task).at ?? oddCentre(task)
}

// A crewmate may take over the feed once whoever has it has got nowhere for this long.
const feedIdleSeconds = 60
export function feedIdle(task: OddTask, player: number) {
  return oddJob(task.id).kind === 'stray' && task.spots[0].by !== player && task.figure!.lead === null && task.waited > feedIdleSeconds
}
