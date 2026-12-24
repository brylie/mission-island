import {
  coatNames,
  coats,
  farmWorks,
  has,
  jobFor,
  jobOpen,
  jobSpots,
  jobStarted,
  tradeNames,
  tradePractice,
  waitsForSun,
  type OddJob,
  type YardJob,
} from '../farm-week.ts'
import type { Snapshot } from '../protocol.ts'
import { distance, type Point } from '../world.ts'
import { oddJobSpots } from '../worlds/starter/layout/sites.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'
import type { FarmCard } from './farm-stalls.ts'

export const jobActions = {
  'odd-job': 'explicit',
  'mix-paint': 'explicit',
  'buy-work': 'explicit',
  'fill-hamper': 'explicit',
} as const satisfies InteractionPolicies
export type JobAction = keyof typeof jobActions

const spotReach = 1.5
const aimRadius = 0.8
const kneeHeight = 0.6
const groundJobs = new Set<OddJob>(['ruts', 'slab', 'court', 'weeds', 'ditch'])
const groundHeight = 0.1

const paintJob = (state: Snapshot) => state.farmstead.week.slate.find((job) => jobFor(job.id).trade === 'paint' && jobOpen(job) && !waitsForSun(job, state.farmstead.week.day))

// Every unfinished spot, for the slate, the map and the prompt in reach.
export function openSpots({ id, done }: YardJob) {
  return oddJobSpots[id].flatMap((at, spot) => done[spot] ? [] : [{ at, spot }])
}

export function nearestSpot(job: YardJob, from: Point) {
  return openSpots(job).sort((a, b) => distance(a.at, from) - distance(b.at, from))[0]
}

export function oddJobOption(state: Snapshot, player: Point): InteractionOption<JobAction>[] {
  const { slate, tin, day } = state.farmstead.week
  const near = slate.flatMap((job, i) => {
    const next = nearestSpot(job, player)
    return next && !waitsForSun(job, day) && distance(next.at, player) < spotReach ? [{ ...next, job, subject: i * jobSpots + next.spot }] : []
  }).sort((a, b) => distance(a.at, player) - distance(b.at, player))
  if (!near.length) return []
  const [{ at, job, subject }] = near
  const { name, press, trade, pay } = jobFor(job.id)
  const last = openSpots(job).length === 1
  return [{
    action: 'odd-job',
    subject,
    key: 'E',
    name,
    label: press + (trade === 'paint' ? ' · ' + coatNames[tin] : '') + (last ? ' · +' + pay : ''),
    at: aimedAt(at, groundJobs.has(job.id) ? groundHeight : kneeHeight),
    radius: aimRadius,
  }]
}

function tinBlock(inTin: boolean, started: boolean) {
  if (inTin) return 'In the tin'
  return started ? 'Finish the first colour' : undefined
}

export function slateCards(state: Snapshot): FarmCard[] {
  const farm = state.farmstead
  const job = paintJob(state)
  const tins = job
    ? coats.map((icon, subject): FarmCard => ({
        action: 'mix-paint',
        subject,
        icon,
        name: coatNames[subject],
        detail: 'For today’s job · ' + jobFor(job.id).name,
        button: 'Fill the tin',
        blocked: tinBlock(farm.week.tin === subject, jobStarted(job)),
      }))
    : []
  const works = farmWorks.map(({ id, name, effect, trade, practice, price }, subject): FarmCard => {
    const card = { action: 'buy-work', subject, icon: id, name, detail: effect, button: 'Build it · ' + price + ' coins' } as const
    const skill = tradePractice(farm, trade)
    if (has(farm, id)) return { ...card, blocked: 'Built' }
    if (skill < practice) return { ...card, blocked: tradeNames[trade] + ' jobs · ' + skill + ' of ' + practice + ' · Then ' + price + ' coins' }
    return { ...card, blocked: state.crewCoins < price ? price + ' coins · Crew bank has ' + state.crewCoins : undefined }
  })
  return [...tins, ...works]
}
