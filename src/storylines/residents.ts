import { boardRules } from './board-rules.ts'
import { goldfinch } from '../assets/geometry/goldfinch.ts'
import { penny } from '../assets/geometry/penny-post.ts'
import { windfish } from '../assets/geometry/windfish.ts'
import { market } from '../farm.ts'
import { gateway } from '../gate-layout.ts'
import { boardJobs, jobBoard } from '../jobs.ts'
import { repairQuantity } from '../materials-work.ts'
import type { FavorDefinition, ResidentDefinition } from '../residents/definition.ts'
import { residentVisitingHours } from '../residents/schedule.ts'
import { breachCost, rebuildFavors } from '../residents/trust.ts'
import { hoursPerDay } from '../weather.ts'
import { repairSite } from '../worlds/starter/materials.ts'
import { tracePromises } from './promises.ts'
import { storyResidents } from './runtime.ts'
import type { StoryDraft, StoryGraph, StoryNode, StoryPlace } from './model.ts'
import { offerGates, prerequisites } from './gates.ts'

function place(name: string, { x, z }: { x: number, z: number }): StoryPlace {
  return { name, x, z }
}

function residentNode({ id, identity, schedule }: ResidentDefinition): StoryNode {
  const { home, work, household: { goesIn, wakes, bedtime, stepsOut }, departs, returns } = schedule
  return {
    id: 'resident:' + id,
    title: identity.name,
    resident: id,
    kind: 'resident',
    careers: [],
    places: [place(work.name, work), place(home.name, home)],
    starts: `Meet ${identity.name}, ${identity.role.toLowerCase()}.`,
    conditions: ['Stand nearby outdoors on the same level. You can also meet on the walk.'],
    completion: 'Talk to hear the first eligible offer. Talking alone earns no trust.',
    schedule: { departs, returns, goesIn, wakes, bedtime, stepsOut },
    timing: residentVisitingHours(schedule),
    repeat: true,
    scope: 'crew',
    rewards: [],
    source: `src/worlds/starter/residents/${id}.ts`,
  }
}

function extraPlaces({ id, kind }: FavorDefinition): StoryPlace[] {
  if ('cargo' in kind) return [place(kind.place, kind.drop)]
  switch (id) {
    case 'wren-edging': return [repairSite]
    case 'wren-gate':
    case 'wren-swell': return [place('Garden gate', gateway)]
    case 'mara-penny': return [place('Lantern Water', penny.broken)]
    case 'ines-goldfinch': return [place('Goldfinch hollow', goldfinch.hollow)]
    case 'tove-windfish': return [place('Wind fish', windfish.site)]
    default: return []
  }
}

function completion({ kind, id }: FavorDefinition, name: string) {
  if ('goods' in kind) return `Give ${name} ${kind.quantity} ${kind.goods === 'carrots' && kind.quantity === 1 ? 'carrot' : kind.goods} in one hand-in.`
  if ('notes' in kind) return `Show ${name} the crew journal with all these entries: ${kind.notes.join(', ')}.`
  if ('cargo' in kind) return `Set a crate within ${kind.radius} m of ${kind.place}. A timber haul or delivery order takes priority.`
  if ('check' in kind) return 'Swing the gate, plane the edge with the toolbox, swing again and report a clear swing to Wren. Reporting a fault keeps the job open.'
  switch (id) {
    case 'wren-gate': return 'Inspect the hinge, collect and fit the pin, then test the repaired gate.'
    case 'wren-edging': return `Deliver ${repairQuantity} pieces of the chosen material at the ferry approach.`
    case 'mara-penny': return 'Bring news of Penny’s first crossing to Mara.'
    case 'kit-penny': return 'Talk to Kit after the next dawn to collect the print.'
    case 'tove-windfish': return 'Raise both bridles and tell Tove the wind fish is flying.'
    case 'ines-goldfinch': return 'Free the cart, then tell Ines that Goldfinch is out of the mud.'
    default: throw new Error('Describe the host action for ' + id)
  }
}

function conditions(favor: FavorDefinition) {
  const list = favor.conditions?.map(({ label }) => label) ?? []
  const gates = offerGates(favor)
  if (gates) {
    list.push('No active favor with this resident. Earlier eligible offers take priority.')
    if (gates.trust) list.push('Trust at least ' + gates.trust)
    if (gates.stop !== 'any') list.push('Accept at ' + gates.stop)
    if (gates.from || gates.until < hoursPerDay) list.push(`Accept from ${gates.from}:00 until ${gates.until}:00.`)
  }
  return list
}

function favorCareers({ kind, id }: FavorDefinition) {
  if ('goods' in kind) return [kind.goods === 'fish' ? 'fishing' : 'farming']
  if ('cargo' in kind) return ['delivery']
  if (id === 'ines-goldfinch') return ['rescue']
  if (id.endsWith('-penny')) return ['post']
  if (id.startsWith('tove-')) return ['research']
  return ['construction']
}

function favorNode(person: StoryNode, favor: FavorDefinition): StoryNode {
  const { id, title, trust, coins } = favor
  const gates = offerGates(favor, true)
  const starts = id === 'wren-gate'
    ? 'Talk to Wren to accept.'
    : id === 'wren-edging'
      ? 'Choose timber or stone at the edging.'
      : gates ? favor.offer : 'World event, no conversation slot required.'
  return {
    ...person,
    id,
    title,
    kind: 'favor',
    careers: favorCareers(favor),
    starts,
    gates,
    trust,
    coins,
    editable: Boolean(gates),
    repeat: false,
    places: [...extraPlaces(favor), ...person.places],
    conditions: conditions(favor),
    completion: completion(favor, person.title),
    rewards: [`${coins} crew coins`, `+${trust} trust with ${person.title} unless making amends`, ...(favor.loan ? [favor.loan] : [])],
    source: gates ? `src/worlds/starter/storylines/${person.resident}.json` : person.source,
  }
}

function addResident(graph: StoryGraph, resident: ResidentDefinition, includeMilestones: boolean) {
  const person = residentNode(resident)
  graph.nodes.push(person)
  let previous: StoryNode | undefined
  for (const favor of resident.favors) {
    const node = favorNode(person, favor)
    const { id: to, gates } = node
    graph.nodes.push(node)
    graph.edges.push({ from: person.id, to, kind: 'offers', label: gates ? 'Conversation' : 'World action' })
    if (!favor.eventOnly) {
      node.priority = (previous?.priority ?? 0) + 1
      if (previous) graph.edges.push({ from: previous.id, to, kind: 'priority', label: 'Offered first if eligible' })
      previous = node
    }
    for (const { milestone, label } of favor.conditions ?? []) {
      if (includeMilestones && milestone) graph.edges.push({ from: milestone, to, kind: 'requires', mode: 'all', label })
    }
    for (const from of prerequisites(favor)) {
      graph.edges.push({ from, to, kind: 'requires', mode: 'all', group: 'kept', label: 'Keep this favor' })
    }
    for (const from of gates?.any ?? []) {
      graph.edges.push({ from, to, kind: 'alternative', mode: 'any', group: 'choice', label: 'Keep any one' })
    }
  }
}

function addTrust(graph: StoryGraph, residents: readonly ResidentDefinition[]) {
  for (const resident of residents) {
    const credits = new Map<number, string[]>()
    for (const favor of resident.favors) {
      const count = offerGates(favor)?.trust
      if (!count) continue
      if (!credits.has(count)) {
        credits.set(count, tracePromises(residents, { resident: resident.id, trust: count }).credits)
      }
      for (const from of credits.get(count)!) {
        graph.edges.push({ from, to: favor.id, kind: 'contributes', label: 'Earn trust', group: 'trust', mode: 'count', count })
      }
    }
  }
}

function addRecovery(graph: StoryGraph, resident: ResidentDefinition, report: FavorDefinition) {
  const swell = graph.nodes.find(({ id }) => id === report.id)!
  const later = resident.favors.filter((favor) => prerequisites(favor).includes(report.id))
  const story = [
    ['breach', 'False report', 'A broken promise', 'Claim the swing was clear after seeing a fault.', 'Check the gate again. The favor stays active.', `Lose up to ${breachCost} trust once`],
    ['amends', 'Repair and report', 'Make amends', 'Repair the gate and report a clear swing.', 'The crew keeps the favor. Wren remains wary.', 'Coins but no trust'],
    ['rebuilt', 'Rebuild trust', 'Wren trusts the crew again', `Keep ${rebuildFavors} more distinct promises to Wren.`, 'Wren forgives the breach.', 'One bonus trust point'],
  ]
  let from = swell.id
  for (const [key, label, title, starts, completion, reward] of story) {
    const to = 'outcome:wren-' + key
    graph.nodes.push({
      id: to,
      title,
      kind: 'outcome',
      resident: 'wren',
      careers: [],
      starts,
      completion,
      conditions: [],
      places: swell.places,
      timing: swell.timing,
      scope: 'crew',
      repeat: false,
      rewards: [reward],
      source: 'src/residents/trust.ts',
    })
    graph.edges.push({ from, to, kind: key === 'breach' ? 'outcome' : 'recovery', label })
    from = to
  }
  for (const { id } of later) {
    graph.edges.push({ from: id, to: from, kind: 'contributes', group: 'rebuild', mode: 'count', count: rebuildFavors, label: 'Keep after amends' })
  }
}

function addOrders(graph: StoryGraph, draft?: StoryDraft) {
  const jobs = boardJobs(draft?.board)
  for (const [id, job] of Object.entries(jobs)) {
    const conditions = boardRules(job).map((rule) => rule.condition)
    graph.nodes.push({
      id: 'order:' + id,
      title: job.title,
      kind: 'order',
      careers: [job.kind === 'delivery' ? job.driverXp.track : job.goods === 'fish' ? 'fishing' : 'farming'],
      ...(job.kind === 'delivery' ? { xp: { ...job.driverXp } } : {}),
      conditions,
      starts: 'Choose a crew order at the Harbor Depot job board.',
      timing: 'Any hour',
      repeat: true,
      scope: 'crew',
      coins: job.coins,
      places: [place('Harbor Depot job board', jobBoard), job.kind === 'delivery' ? place(job.destination, job.drop) : place('Seabrook Market', market)],
      completion: job.kind === 'delivery' ? `Deliver ${job.quantity} ${job.cargo} to ${job.destination}.` : `Contribute ${job.quantity} ${job.goods} at the market across one or more visits.`,
      rewards: [`${job.coins} crew coins`, 'One ferry charter mark'],
      source: 'src/worlds/starter/storylines/board.json',
      editable: true,
    })
  }
}

export function residentGraph(draft?: StoryDraft, includeMilestones = false): StoryGraph {
  const graph: StoryGraph = { nodes: [], edges: [] }
  const residents = storyResidents(draft)
  for (const resident of residents) addResident(graph, resident, includeMilestones)
  addTrust(graph, residents)
  for (const resident of residents) {
    for (const favor of resident.favors) if (favor.report) addRecovery(graph, resident, favor)
  }
  addOrders(graph, draft)
  return graph
}
