import { hasMask } from '../diving.ts'
import { onLanding } from '../lantern-water.ts'
import { batFlight } from '../simulation/twilight.ts'
import { roost } from '../assets/geometry/roost.ts'
import { jayTag, throughHatch } from '../post-perches.ts'
import { alderMarsh, kelpCove, woodlandNotes } from '../worlds/starter/layout/wildlife.ts'
import { pierGull } from '../simulation/pier-gulls.ts'
import { starterGullPerches } from '../gull-sites.ts'
import type { InteractionOption, InteractionPolicies } from '../interactions/definition.ts'
import { habitatNavigation } from '../biome-navigation.ts'
import { binocularEyeHeightM, rangeFind } from '../spotting.ts'
import { juniperCenter, juniperLayout } from '../juniper-habitat.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { groundHeight, walkingHeight, waterLevel } from '../terrain.ts'
import { motionTime, motionWeather } from '../weather.ts'
import { distance, ferryTerminal, lookout, type Point } from '../world.ts'
import { mirrorPoolWillow } from '../worlds/starter/sites.ts'
import { standingPlants } from '../highwood-standing.ts'
import { shorebirds } from '../simulation/oystercatchers.ts'
import { journalSubjects, type SubjectId } from './catalog.ts'

const frogRadius = 0.22
const frogHead = 0.04
const reedHeight = 1.15
const reedRadius = 0.85
export const maskReach = 3.6
const fishAim = 0.34
const hareHeight = 0.17
const foxHeight = 0.37
const hollowAnimalAimRadiusM = 0.7
const gullAimHeightM = 0.24
const gullAimRadiusM = 0.7
const shoreAimRadiusM = 0.34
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
export const onFootOption = (player: Point & { swimming?: boolean }, option: { action: string, subject?: number }) =>
  option.action !== 'record' || (!player.swimming && !onLanding(player) && (option.subject ?? 0) < pineBase)

export const sightingActions = {
  record: 'explicit',
} as const satisfies InteractionPolicies
export type SightingAction = keyof typeof sightingActions

const watchingDistance = 41
type World = Pick<Snapshot, 'pier' | 'forest' | 'driftwood' | 'frogs' | 'juniper' | 'islandTime' | 'dayMinutes' | 'weather' | 'journal'> & Partial<Pick<Snapshot, 'players'>>
// Where one animal, plant or landmark is right now.
interface Instance { members?: (Point & { y: number })[], at: Point & { y: number }, radius: number, range?: number, choice?: number }

// How far a walker can be from something and still record it. Closer than `besideRange`, no aim is needed.
export const sightingRange = 14
export const besideRange = 3
const instanceSlots = 16

const raised = (point: Point, height: number) => ({ x: point.x, y: walkingHeight(point) + height, z: point.z })
const inHollow = (point: Point) => ({ x: juniperCenter.x + point.x, z: juniperCenter.z + point.z })
const hollow = habitatNavigation(juniperLayout.patches)
const hollowFloor = (point: Point) => walkingHeight(inHollow(point))

type Observer = Point & { y?: number }
export function hollowTarget(player: Observer, animal: Point, kind: 'sight:hare' | 'sight:fox') {
  const pos = inHollow(animal)
  if (distance(player, pos) > sightingRange) return
  const eye = {
    x: player.x - juniperCenter.x,
    z: player.z - juniperCenter.z,
    y: (player.y ?? walkingHeight(player)) + binocularEyeHeightM,
  }
  const at = raised(pos, (kind === 'sight:hare' ? hareHeight : foxHeight) + hollow.lift(animal))
  if (!hollow.concealed(eye, { ...animal, y: at.y }, hollowFloor)) return { at, radius: hollowAnimalAimRadiusM }
}

const cloverPatches = juniperLayout.patches.filter(({ kind }) => kind === 'clover').map(inHollow)
// Only offer standing pines through the glass. Resolve against the same
// road-cleared planting as the renderer, indexed once per planting.
const patchSize = sightingRange
const pineAimHeight = 1.65
const pineRadius = 0.53
const butterflyAim = 0.16
const butterflyRadius = 0.19
const butterflyRange = 7
// Reserve a disjoint wire range for stable indices into the planting.
const pineBase = 65536
const pineKind = journalSubjects.findIndex(({ id }) => id === 'sight:pine')
type Pine = Point & { choice: number }
const index = new WeakMap<readonly Point[], Map<string, Pine[]>>()
function pinesNear(player: Point) {
  const plants = standingPlants()
  let patches = index.get(plants)
  if (!patches) {
    patches = new Map()
    for (const [slot, p] of plants.entries()) {
      if (p.species !== 'scots-pine' || p.age === 'young' || p.layer !== 'canopy') continue
      const key = Math.floor(p.x / patchSize) + '/' + Math.floor(p.z / patchSize)
      const group = patches.get(key) ?? []
      group.push({ x: p.x, z: p.z, choice: pineBase + slot })
      patches.set(key, group)
    }
    index.set(plants, patches)
  }
  const nearby: Pine[] = []
  const cx = Math.floor(player.x / patchSize), cz = Math.floor(player.z / patchSize)
  for (let x = cx - 1; x <= cx + 1; x++) {
    for (let z = cz - 1; z <= cz + 1; z++) {
      for (const plant of patches.get(x + '/' + z) ?? []) if (distance(player, plant) <= sightingRange) nearby.push(plant)
    }
  }
  return nearby
}

const woodAnimals = (state: World) => state.forest?.animals ?? []

function strandTargets(state: World, player: Observer) {
  const eye = { x: player.x, y: (player.y ?? groundHeight(player)) + binocularEyeHeightM, z: player.z }
  return shorebirds(player, motionTime(state), state.weather.hour, state.players ?? [player]).map(({ x, y, z }) => {
    const at = { x, y: y + gullAimHeightM, z }
    const aim = { x: x - eye.x, y: at.y - eye.y, z: z - eye.z }
    const reach = Math.hypot(aim.x, aim.y, aim.z)
    if (distance(player, at) > sightingRange || rangeFind(eye, aim, reach)) return undefined
    return { at, radius: shoreAimRadiusM }
  })
}

function fishTargets(state: World) {
  // Use the school centre for reach. The reticle follows each moving body.
  return [state.driftwood, ...state.driftwood.offshore ?? [], ...state.driftwood.wild ?? []].map((school) => {
    if (!school?.fish.length) return undefined
    const { fish } = school
    const x = fish.reduce((sum, one) => sum + one.x, 0) / fish.length
    const z = fish.reduce((sum, one) => sum + one.z, 0) / fish.length
    const members = fish.map((f) => ({ x: f.x, y: waterLevel - (f.depth ?? 0), z: f.z }))
    return { at: { x, y: waterLevel, z }, members, radius: fishAim }
  })
}

function instances(state: World, subject: SubjectId, player: Observer): (Instance | undefined)[] {
  switch (subject) {
    case 'sight:pine': return pinesNear(player).map((plant) => ({ at: raised(plant, pineAimHeight), radius: pineRadius, choice: plant.choice }))
    case 'sight:fritillary':
      return woodAnimals(state).filter((animal) => animal.species === 'pearl-bordered-fritillary')
        .map(({ x, y, z }) => ({ at: { x, y: y + butterflyAim, z }, radius: butterflyRadius, range: butterflyRange }))
    case 'sight:bat':
      return batFlight(state).map((at) => at && { at, radius: roost.aim, range: roost.range })
    case 'sight:doe':
    case 'sight:pecker':
    case 'sight:crest':
    case 'sight:jay':
    case 'sight:owl': {
      const { species, height, radius } = woodlandNotes[subject]
      return woodAnimals(state).filter((animal) => animal.species === species)
        .map(({ id, x, y, z }) => {
          const at = { x, y: y + height, z }
          if (id === jayTag && !throughHatch({ ...player, y: (player.y ?? walkingHeight(player)) + binocularEyeHeightM }, at)) return undefined
          return { at, radius, range: watchingDistance }
        })
    }
    case 'sight:kelp': return [{ at: { ...kelpCove, y: waterLevel }, radius: maskReach }]
    case 'sight:reed': return [{ at: raised(alderMarsh.reed, reedHeight), radius: reedRadius }]
    case 'sight:frog': return (state.frogs ?? []).map((frog) => ({ at: raised(frog, frogHead), radius: frogRadius }))
    case 'sight:school': return fishTargets(state)
    case 'sight:hare':
    case 'sight:fox':
      return state.juniper[subject === 'sight:hare' ? 'hares' : 'foxes']
        .map((animal) => hollowTarget(player, animal, subject))
    case 'sight:oystercatcher': return strandTargets(state, player)
    case 'sight:gull':
      return starterGullPerches.map((perch, index) => {
        const { x, y, z } = pierGull(motionTime(state), index, perch, state.weather, motionWeather(state.dayMinutes), state.pier?.[index])
        return { at: { x, y: y + gullAimHeightM, z }, radius: gullAimRadiusM }
      }).concat(woodAnimals(state).filter((a) => a.species === 'gull')
        .map(({ x, y, z }) => ({ at: { x, y: y + gullAimHeightM, z }, radius: gullAimRadiusM })))
    case 'sight:willow': return [{ at: raised(mirrorPoolWillow, willowAimHeightM), radius: willowAimRadiusM }]
    case 'sight:clover': return cloverPatches.map((patch) => ({ at: raised(patch, cloverAimHeightM), radius: cloverAimRadiusM }))
    case 'sight:lookout': return [{ at: raised(lookout, lookoutAimHeightM), radius: lookoutAimRadiusM }]
    case 'sight:ferry': return [{ at: raised(ferryTerminal, ferryAimHeightM), radius: ferryAimRadiusM }]
  }
}

// What the host writes when a player records the subject an interaction names. Empty once it is out of range or already noted.
export function sightingEntries(state: World, player: Observer, choice: number) {
  const kind = choice >= pineBase ? pineKind : Math.floor(choice / instanceSlots)
  const subject = journalSubjects[kind]
  const targets = subject && instances(state, subject.id, player)
  const instance = kind === pineKind ? targets.find((p) => p?.choice === choice) : targets?.[choice % instanceSlots]
  if (!instance || distance(player, instance.at) > (instance.range ?? sightingRange)) return { ids: [], at: undefined }
  return { ids: state.journal.entries[subject.id] ? [] : [subject.id], at: instance.at }
}

export { hasMask }

// Offer a note for everything in range that would add a line. The reticle picks one by aiming at it.
export function journalInteractions(state: World & Partial<Pick<Snapshot, 'residents'>>, player: Player, visibility: 'new' | 'recorded' = 'new'): InteractionOption<SightingAction>[] {
  const options: InteractionOption<SightingAction>[] = []
  for (const [kind, subject] of journalSubjects.entries()) {
    if (Boolean(state.journal.entries[subject.id]) !== (visibility === 'recorded')) continue
    if (subject.id === 'sight:kelp') {
      if (!player.swimming || !state.residents || !hasMask({ residents: state.residents }) || distance(player, kelpCove) > maskReach) continue
    }
    else if (player.swimming) continue
    for (const [slot, instance] of instances(state, subject.id, player).entries()) {
      if (!instance || (slot >= instanceSlots && !instance.choice) || distance(player, instance.at) > (instance.range ?? sightingRange)) continue
      options.push({
        action: 'record',
        subject: instance.choice ?? kind * instanceSlots + slot,
        key: 'E',
        at: instance.at,
        radius: instance.radius,
        members: instance.members,
        name: subject.name,
        label: 'Jot a note',
      })
    }
  }
  return options
}
