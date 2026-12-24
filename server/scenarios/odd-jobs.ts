import { oddJob, type OddJobId } from '../../src/odd-jobs.ts'
import { jobBoard } from '../../src/jobs.ts'
import type { Point } from '../../src/world.ts'
import type { Snapshot } from '../../src/protocol.ts'
import { daySeconds } from '../../src/weather.ts'
import { standAt, type Scenario } from './scenario.ts'

// Days 2 and 5 are dry from dawn to dusk, so dry-weather jobs can be pinned up and nothing rains on a trial.
const boardDay = 2
const calloutDay = 5
const trialHourShare = 0.17
const boardSetbackM = 1.6
const crewSpacingM = 1.2
// West of the stand, clear of the depot's crates and nearer the fire.
const depotSideM = 1.8
const firstHeat = 0.4

function settle(state: Snapshot, day: number) {
  state.mission = 'complete'
  state.fire = 0
  state.islandTime = daySeconds * (day + trialHourShare)
  state.events.nextFireAt = null
}

// A callout already under way, with both players near where it begins.
function callout(scenario: { id: string, title: string }, job: OddJobId, beside: (site: ReturnType<typeof oddJob>['sites'][number]) => Point): Scenario {
  const { kind, sites: [site], count } = oddJob(job)
  const start = beside(site)
  return {
    ...scenario,
    island: 'Juniper Island',
    prepareWorld(state) {
      settle(state, calloutDay)
      Object.assign(state.oddJobs!, { since: 0, called: calloutDay, runs: 1 })
      state.oddJobs!.callout = {
        id: job,
        run: 1,
        site: 0,
        answered: false,
        waited: 0,
        spots: Array.from({ length: count }, (_, at) => ({ at, by: null })),
        ...(kind === 'fire' && { heat: firstHeat, buckets: [] }),
        ...(kind !== 'fire' && { figure: { ...site.at!, heading: 0, lead: null, met: false } }),
      }
    },
    placePlayer(player) {
      standAt(player, { x: start.x + player.id * crewSpacingM, z: start.z })
    },
  }
}

export const oddJobScenarios: Scenario[] = [
  {
    id: 'odd-jobs',
    title: 'Odd jobs · This morning’s board',
    island: 'Juniper Island',
    prepareWorld: (state) => settle(state, boardDay),
    placePlayer(player) {
      standAt(player, { x: jobBoard.x + player.id * crewSpacingM, z: jobBoard.z - boardSetbackM })
    },
  },
  callout({ id: 'odd-fire', title: 'Callout · Hot ash fire' }, 'bin-fire', ({ spots: [stand] }) => ({ x: stand.x - depotSideM, z: stand.z })),
  callout({ id: 'odd-search', title: 'Callout · A walker is missing' }, 'lost-walker', ({ home }) => home!),
  callout({ id: 'odd-ewe', title: 'Callout · A ewe on the loose' }, 'stray-ewe', ({ spots: [bucket] }) => ({ x: bucket.x + crewSpacingM, z: bucket.z })),
]
