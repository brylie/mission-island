import { reachedShelter } from './west-arrival'
import { westStep } from './west-walk'
import { isNight } from './weather'
import { walks } from './assets/geometry/curiosity'
import { farmFeedback } from './farm-order-ui'
import { learnerFeedback } from './learner-feedback'
import { ferryFeedback } from './ferry-repair-ui'
import { catchLabel } from './journal-ui'
import { jobs } from './jobs'
import { materialsFeedback } from './materials-work'
import type { FishingResult, ServerMessage, Snapshot } from './protocol'
import { neighborFeedback } from './resident-notices'
import { shellglassTideAt } from './shellglass-tide'
import { meadow } from './assets/geometry/pasture'
import { distance, starterPay } from './world'
import { wildfireFeedback } from './wildfire-card'
import { oddJobFeedback } from './odd-job-copy'
import { crewMarkFeedback } from './crew-mark-notices'

const bellReach = 19
const bellDurationMs = 2900
const greenDurationMs = 7900
const fishingFeedbackDurationMs = 1900
const farmFeedbackDurationMs = 4200
const marketSaleDurationMs = 2100
const jobPaymentDurationMs = 3200
const tideFeedbackDurationMs = 3900
const retryObservationDurationMs = 1900
const materialsFeedbackDurationMs = 4800
const seedPurchaseDurationMs = 3200
const recoveryDurationMs = 4200
const floodFeedbackDurationMs = 4200

const feedbackText: Record<FishingResult, [string, string]> = {
  'caught': ['+1 fish', 'Caught a fish'],
  'no-bite': ['', 'No bite'],
  'dry-cast': ['', 'Aim at open water'],
  'escaped': ['', 'The fish escaped'],
  'line-snapped': ['', 'The line snapped'],
  'boat-moving': ['', 'Let the skiff settle before casting'],
}

export function starterNoticeFeedback(incoming: ServerMessage, localId: number, snapshot: Snapshot | undefined, freeDrive = false) {
  if (incoming.type === 'farm-news') return farmNews(incoming, localId, snapshot)
  if (incoming.type === 'recover-vehicle') return { key: 'Recovery', label: incoming.text, until: performance.now() + recoveryDurationMs }
  if (freeDrive && incoming.type === 'practice-tour' && incoming.event === 'intro') return
  if (incoming.type === 'odd-job') return oddJobFeedback(incoming, localId)
  return describeNotice(incoming, localId, snapshot)
}

function greenNews(incoming: Extract<ServerMessage, { type: 'green-news' }>, localId: number, snapshot?: Snapshot) {
  if (incoming.post !== undefined) {
    const listener = snapshot?.players.find((p) => p.id === localId)
    if (!listener || distance(listener, meadow.calls[incoming.post]) > bellReach) return
    return { key: 'Bell', label: incoming.text, until: performance.now() + bellDurationMs }
  }
  return { key: 'Juniper', label: incoming.text, until: performance.now() + greenDurationMs }
}

function farmNews({ actor, text, coins, returned, crew, learned }: Extract<ServerMessage, { type: 'farm-news' }>, localId: number, snapshot?: Snapshot) {
  const helper = snapshot?.players.find((p) => p.id === actor)
  const listener = snapshot?.players.find((p) => p.id === localId)
  // Everyone owns the bank and the basket. Keep ordinary instructions
  // near the work so they don't cover a distant player's own prompt.
  if (!coins && !returned && !crew && !learned && actor !== localId && (!helper || !listener || distance(listener, helper) > bellReach)) return
  const by = actor === localId ? '' : (helper?.name || 'Crewmate') + ' · '
  const key = coins ? (coins > 0 ? '+' : '') + coins + (Math.abs(coins) === 1 ? ' coin' : ' coins') : 'Farm'
  const lesson = learned ? ' · New recipe · ' + learned.join(' · ') : ''
  return { key, label: by + text + lesson, until: performance.now() + (learned ? greenDurationMs : farmFeedbackDurationMs) }
}

function describeNotice(incoming: ServerMessage, localId: number, snapshot: Snapshot | undefined) {
  const neighborly = neighborFeedback(incoming, localId, performance.now())
  switch (incoming.type) {
    case 'walk-found':
      return { key: walks[incoming.id].name, label: 'J → Walks', until: performance.now() + tideFeedbackDurationMs }
    case 'green-news':
      return greenNews(incoming, localId, snapshot)
    case 'fishing-result': {
      const [key, label] = feedbackText[incoming.result]
      return { key, label: catchLabel(incoming.fish) ?? label, until: performance.now() + fishingFeedbackDurationMs }
    }
    case 'farm-pay': case 'barrow-returned':
      return { ...farmFeedback(incoming), until: performance.now() + farmFeedbackDurationMs }
    case 'market-sale':
      return { key: `+${incoming.coins} coins`, label: 'Market sale · Crew bank', until: performance.now() + marketSaleDurationMs }
    case 'job-pay': {
      return { key: `+${incoming.coins} coins`, label: `${starterPay[incoming.job].label} · Crew bank`, until: performance.now() + jobPaymentDurationMs }
    }
    case 'tide-staff':
      return { key: '', label: `Shellglass Tide Pool · ${shellglassTideAt(incoming.time).phase}`, until: performance.now() + tideFeedbackDurationMs }
    case 'stream-flood':
      return { key: '', label: 'This stream is in flood, too deep and fast to wade. It should drop in a couple of hours.', until: performance.now() + floodFeedbackDurationMs }
    case 'field-unavailable':
      return { key: '', label: 'Find a clear view of the subject and try again', until: performance.now() + retryObservationDurationMs }
    case 'ferry-progress': case 'ferry-order': case 'ferry-stage': return ferryFeedback(incoming, snapshot)
    case 'materials-step':
      return { key: '', label: materialsFeedback(incoming), until: performance.now() + materialsFeedbackDurationMs }
    case 'order-pay':
      return { key: `+${incoming.coins} coins`, label: `${jobs[incoming.id].title} complete · Crew bank`, until: performance.now() + jobPaymentDurationMs }
    case 'wildfire':
      return wildfireFeedback(incoming, localId)
    case 'crew-mark':
      return crewMarkFeedback(incoming, localId, snapshot)
    case 'crew-signal': case 'first-aid-check': case 'practice-run': case 'practice-tour':
      return learnerFeedback(incoming, localId, snapshot)
    case 'starter-seed':
      return { key: '+1 seed', label: 'Follow the pumpkin sign off Highwood fire road', until: performance.now() + seedPurchaseDurationMs }
    default: return neighborly
  }
}

const dawnNoticeMinHourJump = 2
const dawnNoticeDurationMs = 2400
const offerMs = 9400

export function islandNotice(state: Snapshot, previous?: Snapshot) {
  const west = state.greenLife?.west
  if (west?.print && !previous?.greenLife?.west?.print && reachedShelter(west, previous?.greenLife?.west)) {
    return { key: 'Walk complete', label: 'Jo’s safe! See Jo’s print in Crew guide or keep exploring.', until: performance.now() + offerMs }
  }
  const hours = Math.floor(state.weather.hour)
  const previousHour = previous?.weather.hour
  if (previousHour !== undefined && isNight(previousHour) && !isNight(hours) && Math.abs(previousHour - hours) > dawnNoticeMinHourJump) {
    return { key: '', label: 'Morning on the island', until: performance.now() + dawnNoticeDurationMs }
  }
  if (state.greenLife?.west?.markedAt === undefined) return
  const { step, line } = westStep(state)
  if (step === 'call' && (!previous || westStep(previous).step !== 'call')) {
    return { key: 'Crew guide', label: line, until: performance.now() + offerMs }
  }
}
