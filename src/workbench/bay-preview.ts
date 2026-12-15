import { bay } from '../assets/geometry/bay-bells'
import { packetPosition, song, type BellNote, type HomeTune } from '../bay-bells'
import { ferryStages, type FerryLedger, type FerryRepair } from '../ferry-repair'
import { skiffStart } from '../world'
import type { Values } from './subject'

const interval = 3.2
const cue = 1.75
const plans = ['012', '021', '102', '120', '201', '210']
const stages = ferryStages.map(({ coins, crates }) => ({ coins: [coins, 0], crates: [0, crates] }))
export const tuneArrangements = Object.fromEntries(plans.map((plan) => [plan, [...plan].map((n) => bay.stations[Number(n)].name).join(' · ')]))

// Reconstitute a demonstration score by time so a seek is reproducible.
// A real score is written by the host as hulls or swimmers pass the bells.
function previewBells(time: number, values: Values) {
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

// Model a funded stage. The last fitted part advances the landing just
// as it does on the host. A reclaimed board is distinct from a haul.
function previewPacket(values: Values, time: number) {
  let left = Number(values.parts)
  const ledger: FerryLedger[] = []
  let stage = 0
  for (const step of ferryStages) {
    const n = Math.min(step.crates, left)
    const crates = [0, 0]
    const entry: FerryLedger = { coins: [step.coins, 0], crates }
    for (let i = 0; i < n; i++) {
      const slot = i % crates.length
      crates[slot]++
      if (values.ledger === 'freight') continue
      const material = values.ledger === 'stone' && step.id !== 'deck' && slot === 0 ? 'stone' : 'timber'
      entry.fitted ??= []
      entry.fitted.push({ slot, material })
    }
    ledger.push(entry)
    if (n < step.crates) break
    stage++
    left -= step.crates
  }
  const done = stage === ferryStages.length
  const ferryRepair: FerryRepair = { ledger, stage, haul: 0, restoredAt: done ? 0 : undefined }
  if (done && values.homecoming !== 'silent') {
    const end = interval * bay.stations.length
    const tune = previewBells(end, { refrain: values.homecoming }).state.ferryRepair.tune
    tune.first = previewBells(end, { refrain: plans[0] }).state.ferryRepair.tune.first
    ferryRepair.tune = tune
  }
  const state = { ferryRepair, players: [], skiff: { ...skiffStart, speed: 0 }, islandTime: time + interval * bay.stations.length }
  return { state, label: done ? 'Ramp open' : ferryStages[stage].title }
}

export function previewCrossing(time: number, settings: Values, apply: (state: { ferryRepair: FerryRepair }) => void) {
  const welcome = settings.refrain ? previewBells(time, settings) : undefined
  const packet = settings.ledger ? previewPacket(settings, time) : undefined
  if (packet) apply(packet.state)
  if (welcome) apply(welcome.state)
  return { welcome, packet }
}
