import { caredToday, careName, careTier, careTiers, dayPlan, daysToMarket, hamperFor, hamperPay, isMarketDay, jobFor, jobOpen, tierNames, waitsForSun, type FarmWeek } from './farm-week.ts'
import { foodNames, ingredients, knowsDish, lessonFor, lessonProgress, pens, recipes, type Farmstead } from './farmstead.ts'
import { nearestSpot, openSpots } from './interactions/farm-jobs.ts'
import type { Snapshot } from './protocol.ts'
import { bearingDegrees, compassName } from './spotting.ts'
import { distance, type Point } from './world.ts'

export interface DayLine { title: string, text: string, done?: boolean }

const firstJobs = (farm: Farmstead): DayLine[] => [
  { title: 'Mend the packing bench', text: 'North of the beds', done: farm.finish !== 'broken' },
  { title: 'Paint the packing bench', text: 'Pick a colour at the bench', done: farm.finish !== 'broken' && farm.finish !== 'repaired' },
  { title: 'Sweep the leaves', text: 'By the compost bin', done: farm.swept },
]

function jobLines({ week }: Farmstead, from: Point): DayLine[] {
  return week.slate.map((job) => {
    const { name, place, pay } = jobFor(job.id)
    const next = nearestSpot(job, from)
    if (!next) return { title: name, text: 'Done', done: true }
    if (waitsForSun(job, week.day)) return { title: name, text: 'Half painted. Waiting for a dry day.' }
    const left = openSpots(job).length
    const where = Math.round(distance(from, next.at)) + ' m ' + compassName(bearingDegrees(from, next.at))
    return { title: name + ' · +' + pay + ' coins', text: place + '. ' + left + (left === 1 ? ' spot' : ' spots') + ' left. Nearest is ' + where + '.' }
  })
}

function marketNotice(day: number) {
  const days = daysToMarket(Math.max(0, day))
  if (!days) return 'MARKET DAY'
  return days === 1 ? 'MARKET TOMORROW' : 'MARKET IN ' + days + ' DAYS'
}

// The chalked slate in the yard. Open jobs come first and the market always keeps the last line.
export function slateLines({ slate, day }: Pick<FarmWeek, 'slate' | 'day'>, room: number) {
  const open = slate.filter((job) => jobOpen(job) && !waitsForSun(job, day))
  const jobs = [...open, ...slate.filter((job) => !open.includes(job))]
    .map((job) => (jobOpen(job) ? '' : '✓ ') + jobFor(job.id).name.toUpperCase() + (jobOpen(job) && waitsForSun(job, day) ? ' · WHEN DRY' : ''))
  if (!jobs.length) jobs.push('FIRST JOBS AT THE BENCH')
  return [...jobs.slice(0, room - 1), marketNotice(day)]
}

export function wantedLine({ wanted, day }: FarmWeek) {
  if (!wanted) return ''
  const what = wanted.id ? foodNames[wanted.id] + ' wanted' : 'Market day'
  if (!wanted.left) return what + ' · Every bonus portion is sold'
  return what + ' · +1 coin each for the next ' + wanted.left + (isMarketDay(day) ? ' portions of any food' : '')
}

function marketLine(week: FarmWeek): DayLine {
  const days = daysToMarket(Math.max(0, week.day))
  const ahead = days ? 'Market day in ' + days + (days === 1 ? ' day' : ' days') : ''
  return { title: 'Farmers Market', text: [wantedLine(week), ahead].filter(Boolean).join(' · ') }
}

function hamperLine(week: FarmWeek): DayLine[] {
  const { hamper } = week
  if (!hamper) return []
  const short = ingredients.filter((id) => hamper.given[id] < hamper.needs[id])
  return [{
    title: 'Hamper for ' + hamperFor(week) + ' · +' + hamperPay(hamper) + ' coins',
    text: 'Still needs ' + short.map((id) => foodNames[id].toLowerCase() + ' × ' + (hamper.needs[id] - hamper.given[id])).join(', ') + '. No rush.',
  }]
}

function careLines(farm: Farmstead, minutes?: number): DayLine[] {
  const daily = dayPlan(minutes).rounds
  return pens.map(({ name }, i) => {
    const { rounds } = farm.week.bond[i]
    const next = careTiers[careTier(farm, i)]
    const more = next && next - rounds
    const goal = more ? more + (more === 1 ? ' more round' : ' more rounds') + ' of care to become ' + tierNames[careTier(farm, i) + 1].toLowerCase() + '. ' : ''
    const today = Math.min(daily, caredToday(farm.week, i))
    return { title: name + ' · ' + careName(farm, i), text: goal + (today < daily ? daily - today + (daily - today === 1 ? ' more round' : ' more rounds') + ' will count today.' : 'Well cared for today.') }
  })
}

const careRound: DayLine = { title: 'Animals', text: 'One round of care is water, feed and collect.' }

export function farmToday({ farmstead: farm, dayMinutes }: Snapshot, from: Point): DayLine[] {
  const jobs = farm.week.day > 0 ? jobLines(farm, from) : firstJobs(farm)
  return [...jobs, marketLine(farm.week), ...hamperLine(farm.week), careRound, ...careLines(farm, dayMinutes)]
}

export function lessonLine(farm: Farmstead, dish: number) {
  const lesson = lessonFor(dish)
  if (!lesson || knowsDish(farm, dish)) return ''
  return lesson.from + ' will teach this · ' + lesson.task + ' · ' + lessonProgress(farm, lesson) + ' of ' + lesson.need
}

// The recipe a crew is closest to earning, for the kitchen page.
export function nextLesson(farm: Farmstead) {
  const waiting = recipes.flatMap((_, dish) => {
    const lesson = lessonFor(dish)
    return lesson && !knowsDish(farm, dish) ? [{ dish, share: lessonProgress(farm, lesson) / lesson.need }] : []
  })
  const next = waiting.sort((a, b) => b.share - a.share)[0]
  return next && recipes[next.dish].name + ' · ' + lessonLine(farm, next.dish)
}
