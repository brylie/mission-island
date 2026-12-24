import { craftIds, craftJobs, craftLevel, craftLevels, craftNames, oddJob, feedIdle, oddJobPay, oddProgress, oddSite, oddTasks, oddWhere, searchArea, signBearing, type OddJobId, type OddJobState, type OddTask } from './odd-jobs'
import { carriedFor } from './interactions/odd-jobs'
import { wayTo } from './odd-job-map'
import type { OddJobNotice, Player, Snapshot } from './protocol'
import { distance } from './world'
import { starterResident } from './worlds/starter/residents'

const noticeMs = 5200
const lessonMs = 9000
const percent = 100
const ewePath = ['Loose', 'Feed in hand', 'On the way home']

const siteName = (task: Pick<OddTask, 'id' | 'site'>) => {
  const { name } = oddSite(task)
  return name.charAt(0).toUpperCase() + name.slice(1)
}
const coinsText = (coins: number) => `${coins} ${coins === 1 ? 'coin' : 'coins'}`
const nameOf = (resident: string) => starterResident(resident)?.identity.name ?? resident

type Viewer = Pick<Player, 'id' | 'x' | 'z'>

function searchStep(task: OddTask, player: Viewer) {
  const { home, walker } = oddSite(task)
  const { lead, met } = task.figure!
  if (lead === player.id) return `Walk ${walker} to the ${home!.name}. They follow your steps.`
  if (lead !== null) return `Your partner is leading ${walker} to the ${home!.name}. Walk with them.`
  if (met) return `${walker} is waiting. Go back and lead the way.`
  return oddProgress(task).finished
    ? `The last prints head ${signBearing(task, task.spots.findLastIndex(({ by }) => by === 'done'))}. Follow them and listen for a call.`
    : `Start inside the ring on the map, ${wayTo(player, searchArea(task))}. Look for boot prints.`
}

function strayStep(task: OddTask, player: Viewer) {
  const { home, walker, spots } = oddSite(task)
  const { lead } = task.figure!
  if (lead === player.id) return `Walk to the ${home!.name}. Do not run.`
  if (lead !== null) return `Your partner is leading ${walker} home. Walk beside them and do not run.`
  if (carriedFor(task, player)) return `Find ${walker}, ${wayTo(player, task.figure!)}, and rattle the bucket.`
  return oddProgress(task).carried && !feedIdle(task, player.id)
    ? `Your partner has the feed. ${walker} is ${wayTo(player, task.figure!)}. Walk, do not run.`
    : `Take the feed bucket by the meadow gate, ${wayTo(player, spots[0])}.`
}

function nearestSpot(task: OddTask, player: Viewer) {
  const { spots } = oddSite(task)
  const waiting = task.spots.flatMap(({ at, by }) => by === null ? [spots[at]] : [])
  const nearest = waiting.toSorted((a, b) => distance(a, player) - distance(b, player)).at(0)
  return nearest ? ` The nearest is ${wayTo(player, nearest)}.` : ''
}

function nextStep(task: OddTask, player: Viewer) {
  const job = oddJob(task.id)
  const { name, home, at } = oddSite(task)
  const { finished, carried, total } = oddProgress(task)
  const mine = carriedFor(task, player)
  switch (job.kind) {
    case 'fire':
      return mine ? 'Throw the sand at the base of the fire with E.' : `Go to ${name}, ${wayTo(player, at!)}. Fill a bucket at the stand with E, or bring an extinguisher.`
    case 'search':
      return searchStep(task, player)
    case 'stray':
      return strayStep(task, player)
    case 'round':
      return `${job.verb} with E.${nearestSpot(task, player)}`
    case 'gather':
      if (finished + carried === total) return mine ? `Take ${total === 1 ? 'it' : 'them'} to the ${home!.name}.` : 'Your partner has the last of it.'
      return total === 1 ? `${job.verb} with E, ${wayTo(player, oddSite(task).spots[task.spots[0].at])}.` : `Look around ${name}. ${job.verb} with E.${nearestSpot(task, player)}`
  }
}

function progressOf(task: OddTask) {
  const job = oddJob(task.id)
  if (task.heat !== undefined) {
    const strength = Math.round(task.heat * percent)
    return { value: strength, max: percent, text: `${job.noun} ${strength}%` }
  }
  if (job.kind === 'stray') {
    const value = task.figure!.lead === null ? carriedAny(task) : ewePath.length - 1
    return { value, max: ewePath.length, text: ewePath[value] }
  }
  const { finished, carried, total } = oddProgress(task)
  if (task.figure?.met) return { value: total, max: total, text: 'Walker found' }
  return { value: finished + carried, max: total, text: `${finished + carried} / ${total} ${job.noun}` }
}

const carriedAny = (task: OddTask) => oddProgress(task).carried ? 1 : 0

// The mission panel for a callout or, when the board slot is an odd job, for that.
export function oddJobCard(state: Snapshot, id: number) {
  const task = oddTasks(state).at(0)
  const player = state.players.find((each) => each.id === id)
  if (!task || !player) return
  const job = oddJob(task.id)
  const { story } = oddSite(task)
  return {
    tone: job.kind === 'fire' ? 'danger' as const : undefined,
    label: job.posted === 'callout' ? 'CALLOUT' : 'ODD JOB',
    title: `${job.title} · ${siteName(task)}`,
    detail: `${task.figure?.met && story ? story : job.ask} Pays ${coinsText(oddJobPay(state.oddJobs!.done, job))}.${job.posted === 'callout' && !task.answered ? ' Help if you like. If you are busy, a neighbor will see to it.' : ''}`,
    progress: job.kind === 'fire' ? job.noun : job.title,
    ...progressOf(task),
    instruction: nextStep(task, player),
  }
}

// One line for a card that shows other work, so a callout is never hidden behind an order.
export function calloutReminder(state: Snapshot, id: number) {
  const callout = state.oddJobs?.callout
  const player = state.players.find((each) => each.id === id)
  if (!callout || !player) return ''
  return ` Also: ${oddJob(callout.id).title}, ${wayTo(player, oddWhere(callout))}.`
}

function craftSummary(done: OddJobState['done']) {
  return craftIds.map((craft) => {
    const level = craftLevel(done, craft)
    const next = craftLevels.at(level + 1)
    const jobs = craftJobs(done, craft)
    return { craft, name: craftNames[craft], level: craftLevels[level].name, detail: level + 1 < craftLevels.length ? `${jobs} of ${next!.jobs} jobs to ${next!.name}` : `${jobs} jobs` }
  })
}

// Odd work in the crew guide: what is under way, then what the crew has learned.
export function oddJobGuides(state: Snapshot, player: Player) {
  const odd = state.oddJobs
  if (!odd || odd.posted === null) return []
  const entries = oddTasks(state).map((task) => {
    const job = oddJob(task.id)
    return { title: job.title, detail: `${siteName(task)} · ${progressOf(task).text}`, next: nextStep(task, player) }
  })
  const learned = craftSummary(odd.done).filter(({ craft }) => craftJobs(odd.done, craft))
  if (learned.length) entries.push({
    title: 'What the crew has learned',
    detail: learned.map(({ name, level, detail }) => `${name}: ${level} (${detail})`).join(' · '),
    next: 'Odd jobs on the harbor board teach these. Handy crews get harder work, and skilled crews earn a coin more.',
  })
  return entries
}

export function offerText(done: OddJobState['done'], offer: { id: OddJobId, site: number }) {
  const job = oddJob(offer.id)
  return { title: job.title, from: `For ${nameOf(job.resident)}, at ${oddSite(offer).name}. Teaches ${craftNames[job.craft].toLowerCase()}.`, ask: job.ask, pay: coinsText(oddJobPay(done, job)) }
}

function noticeText(notice: OddJobNotice, localId: number): [string, string] | undefined {
  if (notice.event === 'posted') return ['Harbor board', `${notice.count} odd jobs pinned up for today`]
  const job = oddJob(notice.id)
  const site = 'site' in notice ? oddSite(notice) : undefined
  switch (notice.event) {
    case 'callout': return [job.title, `${siteName(notice)}. ${job.ask}`]
    case 'sign': return ['Boot prints', `They head ${notice.direction}. The search ring on the map has closed in.`]
    case 'heard': return notice.playerId === localId ? ['A call', `“Over here!” It comes from the ${notice.direction}.`] : [site!.walker!, 'Your partner heard someone call back.']
    case 'found': return [`${site!.walker} is safe`, site!.story!]
    case 'bolted': return notice.playerId === localId ? ['Too fast', 'She bolted from your running. Walk up slowly and rattle the bucket.'] : ['Easy now', 'Your partner ran, and she bolted. Walk up slowly and rattle the bucket.']
    case 'waiting': return [site!.walker!, 'They stopped to wait. Go back and lead the way on foot.']
    case 'taken': return notice.playerId === localId ? undefined : [job.title, 'Your partner took this job for the crew.']
    case 'aside': return [job.title, 'Set aside. What is done stays done, until dawn.']
    case 'settled': return [job.title, job.settled!]
    case 'done': {
      const extras = [notice.trust ? `${nameOf(job.resident)} trusts you more.` : '', notice.level ? `${craftNames[job.craft]}: ${notice.level}.` : '']
      return [`+${coinsText(notice.coins)}`, [job.finished ?? job.title + ' done.', ...extras.filter(Boolean), job.lesson].join(' ')]
    }
  }
}

export function oddJobFeedback(notice: OddJobNotice, localId: number) {
  const text = noticeText(notice, localId)
  return text && { key: text[0], label: text[1], until: performance.now() + (notice.event === 'done' || notice.event === 'callout' ? lessonMs : noticeMs) }
}
