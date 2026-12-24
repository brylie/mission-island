import { farmScenarios } from './farm.ts'
import { westScenarios } from './west.ts'
import { fullCheckpointCrewSeats, type TrialRun } from '../../src/live-checkpoints.ts'
import { fieldOutingScenario, juniperScenario, kelpMorning, schoolyard, shipyard, marketSong, encore, loftScenario, lanternScenarios } from './field-outing.ts'
import { ferryScenarios } from './ferry.ts'
import { fireWatchScenario, headwatersScenario, nightWatchScenario, returnScenario } from './fire-watch.ts'
import { harborScenarios } from './harbor.ts'
import { learnerScenarios } from './learner-vehicles.ts'
import { fittingRoom } from './fitting-room.ts'
import { oddJobScenarios } from './odd-jobs.ts'
import { materialsScenario } from './materials.ts'
import { residentScenarios } from './residents.ts'
import { ridgeScenarios } from './ridge.ts'
import { schoolRoomScenario } from './school-room.ts'
import { teaRoomScenario } from './tea-room.ts'
import { wrenScenarios } from './wren.ts'

// The first entry is the default for an unconfigured playtest host.
const scenarios = [...wrenScenarios, ...harborScenarios, ...ridgeScenarios, ...residentScenarios, materialsScenario, fittingRoom, teaRoomScenario, schoolRoomScenario, ...ferryScenarios, fieldOutingScenario, juniperScenario, kelpMorning, schoolyard, shipyard, marketSong, encore, loftScenario, ...lanternScenarios, fireWatchScenario, returnScenario, headwatersScenario, ...westScenarios, nightWatchScenario, ...oddJobScenarios, ...learnerScenarios, ...farmScenarios]
const byId = new Map(scenarios.map((scenario) => [scenario.id, scenario]))
if (byId.size !== scenarios.length) throw new Error('Live scenario IDs must be unique')

export const scenarioCatalog = scenarios.map(({ id, title, island }) => ({ id, title, island }))

export function scenarioFor(id: string) {
  const scenario = byId.get(id)
  if (!scenario) throw new Error(`Unknown live scenario: ${id}`)
  return scenario
}

export function checkpointSettings(checkpoint: unknown, count: unknown) {
  if (typeof checkpoint !== 'string' || !byId.has(checkpoint) || (count !== '1' && count !== String(fullCheckpointCrewSeats))) return undefined
  const seats: TrialRun['seats'] = count === '1' ? 1 : fullCheckpointCrewSeats
  return { checkpoint, seats }
}
