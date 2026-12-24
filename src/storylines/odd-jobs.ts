import { craftLevels, craftNames, oddJobs, type OddJob } from '../odd-jobs.ts'
import type { StoryGraph } from './model.ts'
import { place } from './paths.ts'
import { starterFinishId } from './starter.ts'

const weather = { dry: 'A day with no rain before dusk.', wet: 'Recent rain.', windy: 'A fresh wind.' } as const
const craftGroup = 'craft'

function conditions(job: OddJob) {
  const list = [job.posted === 'callout' ? 'A crewmate is awake. Never on the crew’s first day.' : 'No active order or odd job.']
  if (job.when) list.push(weather[job.when])
  if (job.needs) list.push(`${craftNames[job.needs.craft]}: ${craftLevels[job.needs.level].name}.`)
  if (job.urgent) list.push('No active wildfire.')
  return list
}

// Work outside the story. It hangs from the starter shift and leads nowhere else, so no storyline
// ever waits on a random draw.
export function addOddJobs({ nodes, edges }: StoryGraph) {
  for (const job of oddJobs) {
    const id = 'odd:' + job.id
    const callout = job.posted === 'callout'
    nodes.push({
      id,
      title: job.title,
      kind: callout ? 'event' : 'service',
      resident: job.resident,
      // A craft is not a career. Odd jobs give no credit towards a certificate.
      careers: [],
      scope: 'crew',
      places: job.sites.map((site) => place(site.name, site.at ?? site.home ?? site.spots[0])),
      starts: callout ? 'The host draws it on some days, between mid-morning and mid-afternoon.' : 'Take it at the harbor job board on a day it is pinned up.',
      conditions: conditions(job),
      completion: job.ask,
      timing: callout ? `At least ${job.cooldownDays} days apart. Residents settle it if nobody answers.` : 'Three odd jobs each dawn, from a seeded draw.',
      repeat: true,
      coins: job.coins,
      rewards: [`One job of ${craftNames[job.craft]}`, 'Trust after the first and fourth odd job for a resident'],
      source: 'src/worlds/starter/layout/odd-jobs.ts',
    })
    edges.push({ from: starterFinishId, to: id, kind: 'unlocks', label: 'Odd jobs begin' })
    if (!job.needs) continue
    const count = craftLevels[job.needs.level].jobs
    for (const teacher of oddJobs) {
      if (teacher.craft === job.needs.craft && !teacher.needs) edges.push({ from: 'odd:' + teacher.id, to: id, kind: 'contributes', group: craftGroup, mode: 'count', count, label: 'Each completion counts' })
    }
  }
}
