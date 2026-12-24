import { craftLevel, oddJobs, type OddJob, type OddJobId, type OddJobState } from '../src/odd-jobs.ts'
import type { Snapshot } from '../src/protocol.ts'
import { seededRandom } from '../src/seeded-random.ts'
import { daySeconds, dryHoursAt, hoursFromShower, hoursPerDay, weatherAt } from '../src/weather.ts'
import { windAt } from '../src/island-wind.ts'

const boardSlots = 3
const familiarSlots = 2
const calloutChance = 0.65
// A shower counts as recent through the next morning.
const wetHours = 26
// Leaves and floats lie about for longer, until the ground has dried.
const boardWetHours = 44
const dryHours = 12
const dayStart = 6
const dayEnd = 18
const hourSeconds = daySeconds / hoursPerDay
const freshWind = 0.72
// A small fire keeps clear of the last wildfire, so the island is not always burning.
// Yesterday's jobs are less likely today, so the board does not look the same each morning.
const repeatShare = 0.3
const fireGapDays = 2
const hashOffset = 2166136261
const hashPrime = 16777619
const firstStir = 0x85ebca6b
const secondStir = 0xc2b2ae35
const stirShift = 15

// A value from 0 to 1 that depends only on the save's seed and these words. Every candidate gets its
// own, so neither the order of the catalogue nor a restart changes what is drawn.
export function roll(seed: number, ...words: (string | number)[]) {
  let hash = hashOffset ^ seed
  for (const letter of words.join(':')) hash = Math.imul(hash ^ letter.charCodeAt(0), hashPrime)
  // Stir the bits, or words that differ only in their last digit would give linked rolls.
  for (const factor of [firstStir, secondStir]) hash = Math.imul(hash ^ (hash >>> stirShift), factor)
  hash ^= hash >>> stirShift
  const random = seededRandom(hash >>> 0)
  random()
  return random()
}

// Dry since yesterday evening, with no rain due before dusk.
function dryDay(islandTime: number) {
  const dawn = Math.floor(islandTime / daySeconds) * daySeconds
  for (let hour = dayStart; hour <= dayEnd; hour++) if (weatherAt(dawn + (hour - dayStart) * hourSeconds).rain > 0) return false
  return dryHoursAt(islandTime) >= dryHours
}

function weatherSuits({ when, posted }: OddJob, islandTime: number) {
  if (when === 'dry') return dryDay(islandTime)
  if (when === 'wet') return posted === 'callout' ? hoursFromShower(islandTime) <= wetHours : hoursFromShower(islandTime) <= boardWetHours && !dryDay(islandTime)
  return when !== 'windy' || windAt(islandTime).strength >= freshWind
}

function qualified(odd: OddJobState, { needs }: OddJob) {
  return !needs || craftLevel(odd.done, needs.craft) >= needs.level
}

type DrawState = Pick<Snapshot, 'islandTime' | 'events' | 'weather'>

function eligible(state: DrawState, odd: OddJobState, job: OddJob & { id: OddJobId }, day: number) {
  if (!weatherSuits(job, state.islandTime) || !qualified(odd, job)) return false
  if (job.posted !== 'callout') return true
  const last = odd.recent[job.id]
  if (last && day - last.day < (job.cooldownDays ?? 1)) return false
  if (job.urgent && state.events.fire) return false
  if (job.kind === 'fire' && state.weather.rain > 0) return false
  const burned = state.events.lastFire?.endedAt
  return job.kind !== 'fire' || burned === undefined || state.islandTime - burned >= fireGapDays * daySeconds
}

// Weighted draw without replacement: each candidate's own roll, stretched by its weight.
function ranked(jobs: typeof oddJobs, { seed, recent }: OddJobState, day: number, window: string) {
  const weight = (job: typeof oddJobs[number]) => recent[job.id]?.day === day - 1 ? job.weight * repeatShare : job.weight
  const score = (job: typeof oddJobs[number]) => roll(seed, day, window, job.id) ** (1 / weight(job))
  return jobs.map((job) => ({ job, score: score(job) })).sort((a, b) => b.score - a.score).map(({ job }) => job)
}

export function drawSite(odd: OddJobState, job: OddJob & { id: OddJobId }, day: number) {
  const last = odd.recent[job.id]?.site
  const sites = [...job.sites.keys()].filter((site) => job.sites.length === 1 || site !== last)
  return sites[Math.floor(roll(odd.seed, day, 'site', job.id) * sites.length)]
}

export function drawBoard(state: DrawState, odd: OddJobState, day: number) {
  const open = oddJobs.filter((job) => job.posted !== 'callout' && eligible(state, odd, job, day))
  const familiar = ranked(open.filter((job) => job.posted === 'familiar'), odd, day, 'board')
  const sometimes = ranked(open.filter((job) => job.posted === 'sometimes'), odd, day, 'board')
  const picks = [...familiar.slice(0, familiarSlots), ...sometimes, ...familiar.slice(familiarSlots)].slice(0, boardSlots)
  return picks.map((job) => ({ id: job.id, site: drawSite(odd, job, day) }))
}

// Undefined is a real answer: a quiet day.
export function drawCallout(state: DrawState, odd: OddJobState, day: number) {
  if (roll(odd.seed, day, 'quiet') >= calloutChance) return
  return ranked(oddJobs.filter((job) => job.posted === 'callout' && eligible(state, odd, job, day)), odd, day, 'callout')[0]
}

// Which of the site's spots are used this time.
export function drawSpots(odd: OddJobState, job: OddJob, site: number, run: number) {
  const spots = [...job.sites[site].spots.keys()]
  // Signs lead one to the next, so they keep their order.
  if (job.kind === 'search') return spots
  return spots.map((at) => ({ at, score: roll(odd.seed, run, 'spot', job.id, at) }))
    .sort((a, b) => b.score - a.score).slice(0, job.count).map(({ at }) => at).sort((a, b) => a - b)
}
