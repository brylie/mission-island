import { onLanding } from '../lantern-water.ts'
import { batFlight } from '../simulation/twilight.ts'
import { roost } from '../assets/geometry/roost.ts'
import { alderMarsh, kelpCove, woodlandNotes } from '../worlds/starter/layout/wildlife.ts'
import { gullAt } from '../gull-flight.ts'
import { starterGullPerches } from '../gull-sites.ts'
import type { InteractionOption, InteractionPolicies } from '../interactions/definition.ts'
import { juniperCenter, juniperLayout } from '../juniper-habitat.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { walkingHeight, waterLevel } from '../terrain.ts'
import { motionTime, motionWeather } from '../weather.ts'
import { distance, ferryTerminal, lookout, type Point } from '../world.ts'
import { mirrorPoolWillow } from '../worlds/starter/sites.ts'
import { behaviorId, journalSubjects, type SubjectId } from './catalog.ts'

const frogRadius = 0.22
const frogHead = 0.04
const reedHeight = 1.15
const reedRadius = 0.85
export const maskReach = 3.6
const schoolAimRadiusM = 1.3
const hollowAnimalAimHeightM = 0.3
const hollowAnimalAimRadiusM = 0.7
const gullAimHeightM = 0.15
const gullAimRadiusM = 0.7
const willowAimHeightM = 0.5
const willowAimRadiusM = 1.6
const cloverAimHeightM = 0.1
const cloverAimRadiusM = 0.55
const lookoutAimHeightM = 2.4
const lookoutAimRadiusM = 2.6
const ferryAimHeightM = 1.2
const ferryAimRadiusM = 3

// The pier is a quiet spot. Offer wildlife notes only when a player
// intentionally raises binoculars. Nothing changes the host's validation.
export const onFootOption = (player: Point, option: { action: string }) =>
  option.action !== 'record' || !onLanding(player)

export const sightingActions = {
  record: 'explicit',
} as const satisfies InteractionPolicies
export type SightingAction = keyof typeof sightingActions

const watchingDistance = 41
type World = Pick<Snapshot, 'forest' | 'driftwood' | 'frogs' | 'juniper' | 'islandTime' | 'dayMinutes' | 'weather' | 'journal'>
// Where one animal, plant or landmark is right now, and what it is visibly doing.
interface Instance { at: Point & { y: number }, radius: number, range?: number, behavior?: string }

// How far a walker can be from something and still record it. Closer than `besideRange`, no aim is needed.
export const sightingRange = 14
export const besideRange = 3
const instanceSlots = 16

const raised = (point: Point, height: number) => ({ x: point.x, y: walkingHeight(point) + height, z: point.z })
const inHollow = (point: Point) => ({ x: juniperCenter.x + point.x, z: juniperCenter.z + point.z })
const cloverPatches = juniperLayout.patches.filter(({ kind }) => kind === 'clover').map(inHollow)
const gullBehavior: Partial<Record<ReturnType<typeof gullAt>['phase'], string>> = { Resting: 'resting', Settling: 'resting', Glide: 'gliding' }

function instances(state: World, subject: SubjectId): (Instance | undefined)[] {
  switch (subject) {
    case 'sight:bat':
      return batFlight(state).map((at) => at && { at, radius: roost.aim, range: roost.range, behavior: at.behavior })
    case 'sight:doe':
    case 'sight:pecker':
    case 'sight:jay':
    case 'sight:owl': {
      const { species, height, radius } = woodlandNotes[subject]
      return (state.forest?.animals ?? []).filter((animal) => animal.species === species)
        .map(({ x, y, z, activity }) => ({ at: { x, y: y + height, z }, radius, behavior: activity, range: watchingDistance }))
    }
    case 'sight:kelp': return [{ at: { ...kelpCove, y: waterLevel }, radius: maskReach }]
    case 'sight:reed': return [{ at: raised(alderMarsh.reed, reedHeight), radius: reedRadius }]
    case 'sight:frog': return (state.frogs ?? []).map((frog) => ({ at: raised(frog, frogHead), radius: frogRadius, behavior: frog.state }))
    case 'sight:school': {
      // Keep the target centered on the school as it selects a new leader.
      return [state.driftwood, ...state.driftwood.offshore ?? []].map((school) => {
        if (!school?.fish.length) return undefined
        const { fish, regrouping } = school
        const x = fish.reduce((sum, one) => sum + one.x, 0) / fish.length
        const z = fish.reduce((sum, one) => sum + one.z, 0) / fish.length
        return { at: { x, y: waterLevel, z }, radius: schoolAimRadiusM, behavior: regrouping ? 'regrouping' : undefined }
      })
    }
    case 'sight:hare':
    case 'sight:fox':
      return state.juniper[subject === 'sight:hare' ? 'hares' : 'foxes']
        .map((animal) => ({ at: raised(inHollow(animal), hollowAnimalAimHeightM), radius: hollowAnimalAimRadiusM, behavior: animal.behavior }))
    case 'sight:gull':
      return starterGullPerches.map((perch, index) => {
        const { x, y, z, phase } = gullAt(motionTime(state), index, perch, state.weather, motionWeather(state.dayMinutes))
        return { at: { x, y: y + gullAimHeightM, z }, radius: gullAimRadiusM, behavior: gullBehavior[phase] }
      })
    case 'sight:willow': return [{ at: raised(mirrorPoolWillow, willowAimHeightM), radius: willowAimRadiusM }]
    case 'sight:clover': return cloverPatches.map((patch) => ({ at: raised(patch, cloverAimHeightM), radius: cloverAimRadiusM }))
    case 'sight:lookout': return [{ at: raised(lookout, lookoutAimHeightM), radius: lookoutAimRadiusM }]
    case 'sight:ferry': return [{ at: raised(ferryTerminal, ferryAimHeightM), radius: ferryAimRadiusM }]
  }
}

// The entries one instance would add: the subject on its first record, and whatever listed behavior it shows.
function newEntries(state: World, kind: number, instance: Instance) {
  const subject = journalSubjects[kind]
  const ids: string[] = state.journal.entries[subject.id] ? [] : [subject.id]
  const behaviors: Record<string, string> = subject.behaviors
  const behavior = instance.behavior && behaviors[instance.behavior] ? behaviorId(subject.id, instance.behavior) : undefined
  if (behavior && !state.journal.entries[behavior]) ids.push(behavior)
  return ids
}

// What the host writes when a player records the subject an interaction names. Empty once it is out of range or already noted.
export function sightingEntries(state: World, player: Point, choice: number) {
  const kind = Math.floor(choice / instanceSlots)
  const subject = journalSubjects[kind]
  const instance = subject && instances(state, subject.id)[choice % instanceSlots]
  if (!instance || distance(player, instance.at) > (instance.range ?? sightingRange)) return { ids: [], at: undefined }
  return { ids: newEntries(state, kind, instance), at: instance.at }
}

// Offer a note for everything in range that would add a line. The reticle picks one by aiming at it.
export function hasMask(state: Pick<Snapshot, 'residents'>) {
  return state.residents?.tove?.kept.includes('tove-silver') ?? false
}

export function journalInteractions(state: World & Partial<Pick<Snapshot, 'residents'>>, player: Player): InteractionOption<SightingAction>[] {
  const options: InteractionOption<SightingAction>[] = []
  for (const [kind, subject] of journalSubjects.entries()) {
    if (subject.id === 'sight:kelp') {
      if (!player.swimming || !state.residents || !hasMask({ residents: state.residents }) || distance(player, kelpCove) > maskReach) continue
    }
    else if (player.swimming) continue
    for (const [slot, instance] of instances(state, subject.id).entries()) {
      if (!instance || slot >= instanceSlots || distance(player, instance.at) > (instance.range ?? sightingRange)) continue
      const ids = newEntries(state, kind, instance)
      if (!ids.length) continue
      const behaviors: Record<string, string> = subject.behaviors
      const doing = instance.behavior ? behaviors[instance.behavior] : undefined
      options.push({
        action: 'record',
        subject: kind * instanceSlots + slot,
        key: 'E',
        at: instance.at,
        radius: instance.radius,
        name: doing ? `${subject.name} · ${doing.toLowerCase()}` : subject.name,
        label: ids[0] === subject.id ? 'Jot a note' : 'Jot a behavior note',
      })
    }
  }
  return options
}
