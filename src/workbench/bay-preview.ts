import { bay } from '../assets/geometry/bay-bells'
import { packetPosition, song, type BellNote, type HomeTune } from '../bay-bells'
import { ferryStages } from '../ferry-repair'
import { skiffStart } from '../world'
import type { Values } from './subject'

const interval = 3.2
const cue = 1.75
const plans = ['012', '021', '102', '120', '201', '210']
const stages = ferryStages.map(({ coins, crates }) => ({ coins: [coins, 0], crates: [0, crates] }))
export const tuneArrangements = Object.fromEntries(plans.map((plan) => [plan, [...plan].map((n) => bay.stations[Number(n)].name).join(' · ')]))

// Reconstitute a demonstration score by time so a seek is reproducible.
// A real score is written by the host as hulls or swimmers pass the bells.
export function previewBells(time: number, values: Values) {
  const notes: BellNote[] = []
  const tune: HomeTune = { notes }
  const plan = plans.find((p) => p === values.refrain) ?? plans[0]
  for (const [i, id] of [...plan].entries()) {
    const at = (i + 1) * interval
    const bell = Number(id)
    if (time >= at) notes.push({ bell, by: 1, at, paddle: true, guided: values.calling ? 0 : undefined })
    else if (values.calling && time >= at - cue) tune.signal = { by: 0, at: at - cue, bell }
  }
  if (notes.length === bay.stations.length) {
    tune.notes = []
    tune.refrain = notes
    tune.first = notes
  }
  const ferryRepair = { stage: stages.length, ledger: stages, haul: 0, restoredAt: 0, tune }
  const state = { ferryRepair, skiff: { ...skiffStart, speed: 0 }, players: [], islandTime: time }
  const label = song(notes) || 'At the ramp'
  return { state, label, vessel: packetPosition(time) }
}
