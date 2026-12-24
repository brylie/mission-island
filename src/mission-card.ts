import { handoffLimit, postGuide } from './island-post'
import { ferryCard } from './ferry-repair-ui'
import { favorProgress, gateRepairGuide, gateRepairStepCount } from './gate-repair'
import { charterCount, charterText } from './ferry-charter'
import { jobDescription } from './job-board-ui'
import { activeJob, deliveryDrop, secondIslandGoal } from './jobs'
import { materialsGuide, materialsOpen, repairQuantity } from './materials-work'
import type { Player, Snapshot } from './protocol'
import { activeFavor, isCustom, residentFavorGuide } from './residents/favors'
import { distance } from './world'
import { careerUnlockXp, drivingCareers, finishedTourBeside, learnerVehicles, practiceStop, practiceStopXp, practiceTourRestartHint, type LearnerVehicleId } from './learner-vehicles'
import { starterResidents } from './worlds/starter/residents'
import { wildfireCard } from './wildfire-card'
import { calloutReminder, oddJobCard } from './odd-job-copy'
import { urgentCallout } from './odd-jobs'
import { practiceRouteView } from './practice-route'

const deliveryHintReach = 11
const sampleCheckoutSteps = 2
const initialDeliveryQuota = 3
const percentScale = 100

interface MissionCard { label: string, title: string, detail: string, progress: string, value: number, max: number, text: string, instruction: string, tone?: 'danger' }

// The first resident favor under way that has no card of its own.
function residentFavorCard(state: Snapshot, local: Player) {
  for (const resident of starterResidents) {
    const favor = activeFavor(resident, state)
    if (!favor || isCustom(favor)) continue
    const guide = residentFavorGuide(resident, favor, state, local)
    const notes = 'notes' in favor.kind ? favor.kind.notes : []
    const value = notes.filter((key) => state.journal.entries[key]?.first).length
    const text = notes.length ? (value === notes.length ? 'Ready to show' : `${value} / ${notes.length} field notes`) : 'In progress'
    return { label: 'NEIGHBOR FAVOR', title: guide.title, detail: guide.detail, progress: `${resident.identity.name} is waiting`, value, max: notes.length || 1, text, instruction: guide.next }
  }
}

function deliveryInstruction(state: Snapshot, drop: { x: number, z: number }, quantity: number) {
  const loaded = state.items.filter((item) => item.onBed).length
  const delivered = state.jobs.active?.progress ?? state.items.filter((item) => item.delivered).length
  if (distance(state.truck, drop) < deliveryHintReach) return 'Carry the crates into the teal drop zone. Press E to deliver.'
  if (loaded > 0 && loaded + delivered === quantity) return 'Follow the amber orbs to the teal drop zone. Hold Shift on corners and Space to brake.'
  return loaded > 0 ? `${loaded} in the flatbed. Load or recover the remaining crates, then follow the amber orbs.` : 'Pick up crates at Harbor Depot and load the flatbed.'
}

function materialsCard(state: Snapshot, player: Player) {
  if (!materialsOpen(state)) return
  const { checkout, request } = state.materialsWork
  if (request?.delivered === repairQuantity) return
  const { title, detail, next: instruction } = materialsGuide(state, player)
  const value = request?.delivered ?? (checkout === 'timber' ? 0 : checkout === 'stone' ? 1 : sampleCheckoutSteps)
  const progress = request ? 'Sections installed' : 'Samples checked'
  const max = request ? repairQuantity : sampleCheckoutSteps
  return { label: 'NEIGHBOR FAVOR', title, detail, progress, value, max, text: `${value} / ${max}`, instruction }
}

// The mission panel: the current shift, order or neighbor favor, with its progress and next step.
// Leave only the destination and turn visible. Details keeps the last lesson.
// On foot beside a vehicle whose tour is finished, it says how to start the tour again.
function learnerCard(state: Snapshot, local: Player, id: LearnerVehicleId) {
  const { tour, career, stops } = learnerVehicles[id]
  const previous = practiceStop(id, state.practice[id] - 1)
  const stop = practiceStop(id, state.practice[id])
  const value = Math.min(local.drivingXp?.[career] ?? 0, careerUnlockXp)
  return {
    label: 'LEARNER DRIVING',
    title: stop ? stop.name : `${tour.name} complete`,
    detail: previous?.lesson ? `${previous.name} · ${previous.lesson}` : `Stop in the ring · +${practiceStopXp} XP`,
    progress: `${drivingCareers[career].name} XP`,
    value,
    max: careerUnlockXp,
    text: `${state.practice[id]} / ${stops.length} stops · ${value} / ${careerUnlockXp} XP`,
    instruction: stop ? practiceRouteView(state.vehicles[id], stop).cue : local.seat ? 'Park to exit' : practiceTourRestartHint(id),
  }
}

function deliveryCard(state: Snapshot) {
  const job = activeJob(state)
  const drop = deliveryDrop(state)
  if (!drop) return
  const quantity = job?.quantity ?? initialDeliveryQuota
  const value = state.jobs.active?.progress ?? state.items.filter((item) => item.delivered).length
  return {
    label: job ? 'CREW ORDER' : 'MISSION 01 / 02',
    title: job?.title ?? 'Harbor delivery',
    detail: job ? jobDescription(job) : 'Bring three supply crates from Harbor Depot to Seabrook.',
    progress: 'Crates delivered',
    value,
    max: quantity,
    text: `${value} / ${quantity} delivered`,
    instruction: deliveryInstruction(state, drop, quantity),
  }
}

// Whatever the card shows, a callout under way gets one line on it.
export function withCallout<Card extends Pick<MissionCard, 'label' | 'instruction'>>(state: Snapshot, id: number, card: Card): Card {
  return card.label === 'CALLOUT' ? card : { ...card, instruction: card.instruction + calloutReminder(state, id) }
}

export function missionCard(state: Snapshot, id: number, carryPost = true): MissionCard {
  const local = state.players.find((entry) => entry.id === id)
  if (local?.seat && local.vehicle) return learnerCard(state, local, local.vehicle)
  const job = activeJob(state)
  const post = carryPost && !job && state.mission !== 'fire' && !state.events.fire && !urgentCallout(state) && postGuide(state)
  if (post && !state.items.some((item) => item.onBed || item.holder === id)) {
    const value = state.greenLife!.post!.active!.collected.length
    const max = handoffLimit
    return { label: 'VILLAGE POST', title: post.title, detail: post.detail, progress: 'Replies', value, max, text: `${value} / ${max} replies`, instruction: post.next }
  }
  const delivery = deliveryCard(state)
  if (delivery) return delivery
  if (state.mission === 'fire') {
    const value = Math.round((1 - state.fire) * percentScale)
    return {
      label: 'MISSION 02 / 02',
      title: 'Forest lookout fire',
      detail: 'Collect extinguishers at Fire Supplies and head to Forest Lookout.',
      progress: 'Fire extinguished',
      value,
      max: percentScale,
      text: `${value}% extinguished`,
      instruction: 'Hold left click near the fire to put it out.',
    }
  }
  // An order the crew already took keeps its card. A fire then shows in notices and on the map.
  if (job?.kind === 'market') return marketCard(job, state.jobs.active?.progress ?? 0)
  const wildfire = wildfireCard(state)
  if (wildfire) return wildfire
  const odd = oddJobCard(state, id)
  if (odd) return odd
  // A finished tour's restart card, beside its vehicle, never hides an active job or fire.
  const finished = local && !local.seat ? finishedTourBeside(state, local) : undefined
  if (local && finished) return learnerCard(state, local, finished)
  return serviceCard(state, id)
}

function marketCard(job: Extract<NonNullable<ReturnType<typeof activeJob>>, { kind: 'market' }>, value: number) {
  return {
    label: 'CREW ORDER',
    title: job.title,
    detail: jobDescription(job),
    progress: 'Goods contributed',
    value,
    max: job.quantity,
    text: `${value} / ${job.quantity} ${job.goods}`,
    instruction: 'Press E at the market awning to contribute.',
  }
}

// Neighbor favors, repairs, and the job board between them.
function serviceCard(state: Snapshot, id: number) {
  const local = state.players.find((entry) => entry.id === id)
  if (local && state.gateRepair.stage !== 'sagging' && !materialsOpen(state)) {
    const favor = gateRepairGuide(state, local), value = favorProgress(state.gateRepair)
    return { label: 'NEIGHBOR FAVOR', title: favor.title, detail: favor.detail, progress: 'Repair steps', value, max: gateRepairStepCount, text: `${value} / ${gateRepairStepCount} steps`, instruction: favor.next }
  }
  const asked = local && residentFavorCard(state, local)
  if (asked) return asked
  const materials = local && materialsCard(state, local)
  if (materials) return materials
  const ferry = ferryCard(state)
  if (ferry) return ferry
  const completed = charterCount(state)
  return {
    label: 'ISLAND SERVICE',
    title: 'Choose your next job',
    detail: 'Visit the job board at Harbor Depot. Between orders you can fish, farm, explore, or learn to drive the farm tractor and the Fire and Rescue pickup by Fire Supplies, whose bed carries rescue gear.',
    progress: 'Ferry charter signatures',
    value: completed,
    max: secondIslandGoal,
    text: `${completed} / ${secondIslandGoal}`,
    instruction: charterText(state),
  }
}
