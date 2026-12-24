import type { Farmstead, Ingredient, Stock } from './farmstead.ts'
import { daySeconds, hoursFromShower, hoursPerDay, quickDay, showerDue } from './weather.ts'

// What changes on the farm from one island day to the next. The host
// draws a day once at dawn and saves it. Every rule here only reads it.
export const trades = ['mend', 'clean', 'paint'] as const
export type Trade = typeof trades[number]
export const tradeNames: Record<Trade, string> = { mend: 'Repairs', clean: 'Cleaning', paint: 'Painting' }

const basicPay = 3
const roadPay = 5
export const jobSpots = 3

// A shower brings its own repairs. Paint needs a day with no rain due.
export const oddJobs = [
  { id: 'rail', trade: 'mend', name: 'Loose field rail', place: 'West fence by the hay shed', press: 'Peg the loose rail', done: 'The field rail is snug again', pay: basicPay, sound: 'repair' },
  { id: 'ruts', trade: 'mend', name: 'Ruts in the lane', place: 'Farm lane south of the pump', press: 'Pack gravel into the rut', done: 'The barrow can roll down the lane again', pay: basicPay, afterRain: true },
  { id: 'stakes', trade: 'mend', name: 'Leaning tree stakes', place: 'Young trees north of the beds', press: 'Straighten the stake and loosen the tie', done: 'The young trees can sway and grow stout', pay: basicPay, sound: 'repair' },
  { id: 'slab', trade: 'mend', name: 'Rocking stepping stones', place: 'Grass path beside the market court', press: 'Bed the stone on fresh sand', done: 'No more wobbles on the path to lunch', pay: basicPay, afterRain: true },
  { id: 'court', trade: 'clean', name: 'Leaves in the court', place: 'Market court', press: 'Sweep up the leaves', done: 'The court is clear and the leaves are in the compost', pay: basicPay, sound: 'sweep', compost: true },
  { id: 'weeds', trade: 'clean', name: 'Weeds by the beds', place: 'West of the raised beds', press: 'Pull the weeds before they seed', done: 'The weeds are in the compost', pay: basicPay, sound: 'sweep', compost: true },
  { id: 'ditch', trade: 'clean', name: 'Blocked ditch', place: 'Lane edge below the beds', press: 'Clear the silt and leaves', done: 'Water runs off the lane again', pay: basicPay, sound: 'sweep', afterRain: true },
  { id: 'gate', trade: 'paint', name: 'Bare field gate', place: 'West field gate', press: 'Brush paint along the grain', done: 'The field gate has a fresh coat', pay: basicPay },
  { id: 'posts', trade: 'paint', name: 'Faded signposts', place: 'High Street, Highwood turning and the farm bend', press: 'Paint the weathered post', done: 'All three farm signs stand out again', pay: roadPay, spotPlaces: ['High Street', 'The Highwood turning', 'The farm bend'] },
  { id: 'boards', trade: 'paint', name: 'Bare north fence', place: 'Outside the north field fence', press: 'Paint the bare boards', done: 'The north fence is sealed against the rain', pay: basicPay },
] as const satisfies readonly { id: string, trade: Trade, name: string, place: string, press: string, done: string, pay: number, sound?: 'repair' | 'sweep', afterRain?: true, compost?: true, spotPlaces?: readonly string[] }[]
export type OddJob = typeof oddJobs[number]['id']
export type PaintJob = Extract<typeof oddJobs[number], { trade: 'paint' }>['id']
export const jobFor = (id: OddJob): { id: OddJob, trade: Trade, name: string, place: string, press: string, done: string, pay: number, sound?: 'repair' | 'sweep', afterRain?: true, compost?: true, spotPlaces?: readonly string[] } => oddJobs.find((job) => job.id === id)!

export const coats = ['lagoon', 'marigold'] as const
export const coatNames = ['Lagoon blue', 'Marigold yellow'] as const

export interface YardJob { id: OddJob, done: boolean[] }
export interface Hamper { needs: Stock, given: Stock }
export interface CareRecord { rounds: number, last: number, today: number }

// Lasting changes the crew can pay for. Each needs some practice first.
const strawPrice = 40, strawPractice = 2
const nestPrice = 70, nestPractice = 3
const lidPrice = 100, lidPractice = 5
const hazelPrice = 140, hazelPractice = 6
const benchPrice = 180, benchPractice = 4
export const farmWorks = [
  { id: 'mulch', trade: 'clean', name: 'Straw for the beds', effect: 'Mulch keeps the soil damp. Newly sown beds need no watering.', price: strawPrice, practice: strawPractice },
  { id: 'nest', trade: 'mend', name: 'A second nest box', effect: 'A quiet second nest. The crew finds one more egg each round.', price: nestPrice, practice: nestPractice },
  { id: 'lid', trade: 'clean', name: 'Compost lid and fork', effect: 'The lid keeps rain out and the fork lets air in. Compost matures in half the time.', price: lidPrice, practice: lidPractice },
  { id: 'windbreak', trade: 'mend', name: 'Hazel windbreak', effect: 'Woven hurdles slow the wind. Every crop grows a quarter faster.', price: hazelPrice, practice: hazelPractice },
  { id: 'benches', trade: 'paint', name: 'Benches for the long table', effect: 'More seats at lunch. Every shared dish earns one more coin.', price: benchPrice, practice: benchPractice },
] as const satisfies readonly { id: string, trade: Trade, name: string, effect: string, price: number, practice: number }[]
export type FarmWork = typeof farmWorks[number]['id']

export interface FarmWeek {
  seed: number
  // The last dawn the host drew. Before the first draw it is -1.
  day: number
  slate: YardJob[]
  // Drawn at dawn too. One goes up each time a job is finished.
  later: OddJob[]
  // No id means the market will pay extra for anything.
  wanted?: { id?: Ingredient, left: number }
  hamper?: Hamper
  posted: number
  filled: number
  eaten: number[]
  bond: CareRecord[]
  practice: Record<Trade, number>
  works: FarmWork[]
  tin: number
  coats: Partial<Record<PaintJob, number>>
}

export function firstWeek(animals: number): FarmWeek {
  return {
    seed: 0,
    day: -1,
    slate: [],
    later: [],
    posted: -1,
    filled: 0,
    eaten: [],
    bond: Array.from({ length: animals }, () => ({ rounds: 0, last: -1, today: 0 })),
    practice: { mend: 0, clean: 0, paint: 0 },
    works: [],
    tin: 0,
    coats: {},
  }
}

export const dawnOf = (seconds: number) => Math.floor(seconds / daySeconds)
export const weekDays = 7

// The host picks how many real minutes a day lasts. Every daily amount
// follows from that one number, so a new day length needs no new settings.
// Growth is gentle: a day eight times as long holds twice the work. That
// leaves time for the rest of the island and keeps weeks worth counting.
const baseJobs = 2
const baseRounds = 1
const baseWanted = 4
const baseMarket = 10
export function dayPlan(minutes = quickDay) {
  const room = Math.cbrt(minutes / quickDay)
  return {
    jobs: Math.round(baseJobs * room),
    rounds: Math.round(baseRounds * room),
    wanted: Math.round(baseWanted * room),
    market: Math.round(baseMarket * room),
    hamperDays: Math.round(weekDays / room),
  }
}
const marketIndex = 6
export const isMarketDay = (day: number) => day % weekDays === marketIndex
export const daysToMarket = (day: number) => (marketIndex - day % weekDays + weekDays) % weekDays
export const rainedOvernight = (day: number) => hoursFromShower(day * daySeconds) < hoursPerDay
export const paintingWeather = (day: number) => !showerDue(day * daySeconds)
// A half-painted fence keeps its flag down until the next dry day.
export const waitsForSun = ({ id }: YardJob, day: number) => jobFor(id).trade === 'paint' && !paintingWeather(day)

// The three jobs from the first morning count as practice too. They
// are read from the yard, so a save from before the slate keeps its due.
export function tradePractice({ finish, swept, week }: Farmstead, trade: Trade) {
  const first = { mend: finish !== 'broken', clean: swept, paint: finish !== 'broken' && finish !== 'repaired' }
  return week.practice[trade] + Number(first[trade])
}
export const jobsDone = (farm: Farmstead) => trades.reduce((sum, trade) => sum + tradePractice(farm, trade), 0)

// Care rounds add up and never run down. A crew can miss a week.
const friendly = 3
const trusting = 7
const oldFriend = 14
export const careTiers = [friendly, trusting, oldFriend]
export const tierNames = ['New to the crew', 'Friendly', 'Trusting', 'An old friend']
const calm = 0.7
const calmTier = 2
export const careTier = ({ week }: Farmstead, pen: number) => careTiers.filter((rounds) => week.bond[pen].rounds >= rounds).length
export const careName = (farm: Farmstead, pen: number) => tierNames[careTier(farm, pen)]
export const settleRate = (farm: Farmstead, pen: number) => careTier(farm, pen) >= calmTier ? calm : 1
export const caredToday = ({ bond, day }: FarmWeek, pen: number) => bond[pen].last === day ? bond[pen].today : 0
export const has = ({ week }: Farmstead, work: FarmWork) => week.works.includes(work)

// A calm animal gives a little more on each round that counts, once
// at the first tier and once more for an old friend.
export function roundYield(farm: Farmstead, pen: number, eggs: boolean, minutes?: number) {
  const tier = careTier(farm, pen)
  const known = caredToday(farm.week, pen) < dayPlan(minutes).rounds ? Number(tier > 0) + Number(tier === careTiers.length) : 0
  return 1 + known + Number(eggs && has(farm, 'nest'))
}

export function recordCare({ week }: Farmstead, pen: number, minutes?: number) {
  const today = caredToday(week, pen)
  if (today >= dayPlan(minutes).rounds) return
  const record = week.bond[pen]
  record.rounds++
  record.last = week.day
  record.today = today + 1
}

export const jobOpen = ({ done }: YardJob) => done.some((spot) => !spot)
export const jobStarted = ({ done }: YardJob) => done.some(Boolean)

const customers = ['Mara’s dock crew', 'Tove’s book club', 'the fire watch', 'the ferry crew']
export const hamperFor = ({ filled }: FarmWeek) => customers[filled % customers.length]
const portionPay = 2
const packingPay = 4
export const hamperPay = ({ needs }: Hamper) => Object.values(needs).reduce((sum, count) => sum + count, 0) * portionPay + packingPay
