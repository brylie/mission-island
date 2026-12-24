import {
  coatNames,
  dawnOf,
  dayPlan,
  farmWorks,
  hamperFor,
  hamperPay,
  isMarketDay,
  daysToMarket,
  jobFor,
  jobOpen,
  jobSpots,
  jobStarted,
  oddJobs,
  paintingWeather,
  rainedOvernight,
  waitsForSun,
  weekDays,
  type FarmWeek,
  type OddJob,
  type YardJob,
} from '../src/farm-week.ts'
import { emptyStock, foodNames, ingredients, turnCompost, type Stock } from '../src/farmstead.ts'
import type { JobAction } from '../src/interactions/farm-jobs.ts'
import type { Snapshot } from '../src/protocol.ts'
import { seededRandom } from '../src/seeded-random.ts'
import type { Receipt } from './farmstead.ts'
import type { InteractionHandlers } from './interactions.ts'

const seeds = 0x7fff_ffff
const dayStride = 7919
const openJobs = 2
const smallHamper = 5
const largeHamper = 10
const fewFoods = 3
const paints = oddJobs.filter(({ trade }) => trade === 'paint')

const dryDays = (day: number) => Array.from({ length: day }, (_, i) => i).filter(paintingWeather).length

type Roll = () => number
const pick = <T>(roll: Roll, from: readonly T[]) => from[Math.floor(roll() * from.length)]

const freshJob = (id: OddJob): YardJob => ({ id, done: Array.from({ length: jobSpots }, () => false) })

function mayStart(id: OddJob, day: number) {
  const { trade, afterRain } = jobFor(id)
  return trade === 'paint' ? paintingWeather(day) : !afterRain || rainedOvernight(day)
}

// Work in progress stays on the slate. Everything else is a fresh offer,
// so nothing piles up while a crew sleeps, travels or stays away.
function drawSlate(week: FarmWeek, roll: Roll, jobs: number) {
  const { day, slate, seed } = week
  const kept = slate.filter((job) => jobStarted(job) && jobOpen(job))
  const seen = new Set<OddJob>(slate.map(({ id }) => id))
  // Paint that is waiting for a dry day leaves its place to other work.
  const held = new Set(kept.map(({ id }) => id))
  const ids = kept.filter((job) => !waitsForSun(job, day)).map(({ id }) => id)
  const room = day % weekDays ? jobs : jobs - 1
  const add = (id: OddJob) => {
    if (ids.length < room && !ids.includes(id)) ids.push(id)
  }
  if (daysToMarket(day) === 1) add('court')
  // Paint on dry days only. They come every third day, so step on by one
  // job each time and leave no part of the farm out.
  if (paintingWeather(day) && !ids.some((id) => jobFor(id).trade === 'paint')) add(paints[(seed + dryDays(day)) % paints.length].id)
  while (ids.length < room) {
    const open = oddJobs.filter(({ id, trade }) => trade !== 'paint' && !ids.includes(id) && mayStart(id, day))
    const fresh = open.filter(({ id }) => !seen.has(id))
    // A quiet day beats the same chores twice running.
    if (!fresh.length && ids.length >= openJobs) break
    const other = fresh.filter(({ trade }) => !ids.some((id) => jobFor(id).trade === trade))
    add(pick(roll, [other, fresh, open].find(({ length }) => length)!).id)
  }
  const next = ids.filter((id) => !held.has(id))
  const now = Math.max(0, openJobs - (ids.length - next.length))
  week.slate = [...kept, ...next.slice(0, now).map(freshJob)]
  week.later = next.slice(now)
}

function drawHamper({ filled }: FarmWeek, roll: Roll) {
  const needs = emptyStock()
  const kinds = [...ingredients]
  while (kinds.length > Math.min(ingredients.length, fewFoods + filled)) kinds.splice(Math.floor(roll() * kinds.length), 1)
  for (let i = 0; i < Math.min(largeHamper, smallHamper + filled); i++) needs[kinds[i % kinds.length]]++
  return { needs, given: emptyStock() }
}

// Draw only today's offers. The saved seed, the day and what the crew has
// done so far settle every choice, so a restart or a second look cannot
// change them.
export function turnDay({ islandTime, dayMinutes, farmstead: { week } }: Snapshot, random: () => number) {
  const day = dawnOf(islandTime)
  if (day === week.day) return
  week.seed ||= 1 + Math.floor(random() * seeds)
  const roll = seededRandom(week.seed + day * dayStride)
  // Neighbouring seeds start close together. Let them spread out first.
  roll()
  roll()
  week.day = day
  week.eaten = []
  // The first morning already has its own three jobs to do.
  if (!day) return
  const plan = dayPlan(dayMinutes)
  drawSlate(week, roll, plan.jobs)
  const last = week.wanted?.id
  week.wanted = isMarketDay(day) ? { left: plan.market } : { id: pick(roll, ingredients.filter((id) => id !== last)), left: plan.wanted }
  if (!week.hamper && (week.posted < 0 || Math.floor(day / plan.hamperDays) > Math.floor(week.posted / plan.hamperDays))) {
    week.hamper = drawHamper(week, roll)
    week.posted = day
  }
}

// Take what the order still needs. Leave the rest on the shelf.
function packHamper(pantry: Stock, { needs, given }: NonNullable<FarmWeek['hamper']>) {
  for (const id of ingredients) {
    const count = Math.min(pantry[id], needs[id] - given[id])
    pantry[id] -= count
    given[id] += count
  }
  return ingredients.every((id) => given[id] >= needs[id])
}

export function weekHandlers(state: Snapshot, receipt: Receipt): InteractionHandlers<JobAction> {
  const farm = state.farmstead
  const { week } = farm
  return {
    'odd-job'(member, subject) {
      const job = week.slate[Math.floor(subject / jobSpots)]
      job.done[subject % jobSpots] = true
      const { id, name, trade, done, pay, compost, sound } = jobFor(job.id)
      const left = job.done.filter((spot) => !spot).length
      if (left) return receipt(member, name + ' · ' + left + ' to go', 0, sound, member.player)
      week.practice[trade]++
      if (id === 'gate' || id === 'posts' || id === 'boards') week.coats[id] = week.tin
      if (compost) turnCompost(farm, state, 1)
      const [next, ...later] = week.later
      if (next) {
        week.slate.push(freshJob(next))
        week.later = later
      }
      receipt(member, done + (next ? ' · Next on the slate · ' + jobFor(next).name : ''), pay, sound, member.player)
    },
    'mix-paint'(member, colour) {
      week.tin = colour
      receipt(member, coatNames[colour] + ' in the tin')
    },
    'buy-work'(member, i) {
      const { id, name, effect, price } = farmWorks[i]
      week.works.push(id)
      receipt(member, name + ' · ' + effect, -price)
    },
    'fill-hamper'(member) {
      const hamper = week.hamper!
      if (!packHamper(farm.pantry, hamper)) {
        const short = ingredients.filter((id) => hamper.given[id] < hamper.needs[id]).map((id) => foodNames[id] + ' × ' + (hamper.needs[id] - hamper.given[id]))
        return receipt(member, 'In the hamper · Still to come: ' + short.join(' · '), 0, 'deliver', undefined, true)
      }
      const customer = hamperFor(week)
      delete week.hamper
      week.filled++
      receipt(member, 'Hamper packed for ' + customer, hamperPay(hamper), 'deliver')
    },
  }
}
