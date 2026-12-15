import { bay } from './assets/geometry/bay-bells'
import { song } from './bay-bells'
import { crewName, ferryNextStep, ferryProjectOpen, ferryStages, stageNeeds } from './ferry-repair'
import type { ServerMessage, Snapshot } from './protocol'

type FerryNotice = Extract<ServerMessage, { type: 'ferry-progress' | 'ferry-order' | 'ferry-stage' }>
const stageNoticeDurationMs = 5200
const progressNoticeDurationMs = 3200

// The mission card's community project, shown once the charter has opened the repair and no order is running.
export function ferryCard(state: Snapshot) {
  if (!ferryProjectOpen(state)) return undefined
  const needs = stageNeeds(state)
  const stages = ferryStages.length
  if (!needs) {
    const tune = state.ferryRepair.tune
    const text = tune?.notes.length
      ? 'On the water · ' + song(tune.notes)
      : tune?.refrain ? 'Kestrel · ' + song(tune.refrain) : 'At the last plank'
    return {
      label: 'PORT OF SEABROOK',
      title: 'Ferry service restored',
      progress: 'Different bells heard',
      value: tune?.notes.length || (tune?.refrain && !tune.signal ? bay.stations.length : 0),
      max: bay.stations.length,
      detail: 'Three bells home. Each shape on the ramp matches a floating bell. The crew of the passing ferry Kestrel play your tune back.',
      text,
      instruction: ferryNextStep(state),
    }
  }
  return {
    label: 'COMMUNITY PROJECT',
    title: `Ferry terminal · ${needs.title}`,
    progress: `Stage ${needs.number} of ${stages}`,
    detail: 'Order Seabrook timber or use the yard pallet for local parts. The post office can help with coins.',
    value: needs.coinsGiven + needs.cratesGiven,
    max: needs.coins + needs.crates,
    text: `${needs.coinsGiven}/${needs.coins} coins · ${needs.cratesGiven}/${needs.crates} parts`,
    instruction: ferryNextStep(state),
  }
}

// What both screens show when someone gives to the repair or a stage is finished.
export function ferryFeedback(message: FerryNotice, state: Snapshot | undefined) {
  const until = performance.now() + (message.type === 'ferry-stage' ? stageNoticeDurationMs : progressNoticeDurationMs)
  if (message.type === 'ferry-order') {
    return { key: `${message.crates} timber`, label: 'Waiting at the Seabrook timber stack · Haul it to the ferry yard', until }
  }
  if (message.type === 'ferry-stage') {
    const finished = ferryStages[message.stage - 1]?.title ?? 'Repair stage'
    return { key: message.stage >= ferryStages.length ? 'Ferry open' : `Stage ${message.stage}/${ferryStages.length}`, label: message.stage >= ferryStages.length ? `${finished} · Ferry service restored` : `${finished} complete · Next: ${ferryStages[message.stage].title}`, until }
  }
  const who = state ? crewName(state, message.player) : 'Crew'
  if (message.kind === 'stone' || message.kind === 'board') {
    return { key: '+1 part', label: who + ' fitted a local ' + message.kind + ' at the ferry yard', until }
  }
  return message.kind === 'coins'
    ? { key: `−${message.amount} coins`, label: `${who} donated to the ferry repair · Crew bank`, until }
    : { key: '+1 timber', label: `${who} stacked timber for the ferry repair`, until }
}
