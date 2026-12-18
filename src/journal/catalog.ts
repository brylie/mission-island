import { northernRegions, starterDiscoveries } from '../scenery.ts'
import { fishKinds } from './fish.ts'
import { outingSubjects } from './outing.ts'

export type JournalPage = 'fish' | 'places' | 'nature'

// One line of the journal. `clue` is what the page shows until the crew records it.
// Keep parent links for Mara and old saves. Only top-level entries appear in the field log.
export interface JournalEntry {
  id: string
  page: JournalPage
  name: string
  clue: string
  parent?: string
}

const countryClues = {
  juniper: 'Needles underfoot in the northwest.',
  fernfall: 'Follow the banks below the falls.',
  pool: 'Soft ground by the fallen willow.',
  ridge: 'Bare stone above the last trees.',
}

const placeClues: Record<string, string> = {
  juniper: 'A pine hollow in the north-west.',
  fernfall: 'Where the northern stream drops over its ledges.',
  pool: 'Still water north of the falls.',
  ridge: 'The windy headland at the far north.',
  shellglass: 'A tide pool east along the Driftwood shore.',
  splitstone: 'A cleft in the sandstone on the east shore.',
}

// What the reticle can record, in a fixed order: an interaction names its subject by this index.
export const journalSubjects = [
  { id: 'sight:school', page: 'nature', name: 'Silver fish school', clue: 'Something silver moves in the Driftwood shallows.', behaviors: { regrouping: 'Regrouping after a scare' } },
  { id: 'sight:hare', page: 'nature', name: 'Brown hare', clue: 'Long ears among the Juniper Hollow clover.', behaviors: { grazing: 'Grazing', fleeing: 'Fleeing', sheltering: 'Sheltering' } },
  { id: 'sight:fox', page: 'nature', name: 'Juniper fox', clue: 'A red coat on the edge of the Juniper Hollow clearing.', behaviors: { patrolling: 'Patrolling', watching: 'Watching' } },
  { id: 'sight:gull', page: 'nature', name: 'Dock gull', clue: 'White birds keep to the harbor dock piles.', behaviors: { resting: 'Resting on a pile', gliding: 'Gliding over the water' } },
  { id: 'sight:willow', page: 'nature', name: 'Fallen willow', clue: 'A tree lies on the east bank of Mirror Pool.', behaviors: {} },
  { id: 'sight:clover', page: 'nature', name: 'White clover', clue: 'Low green leaves the Juniper hares feed on.', behaviors: {} },
  { id: 'sight:lookout', page: 'places', name: 'Forest Lookout', clue: 'A tower above the pinewoods.', behaviors: {} },
  { id: 'sight:ferry', page: 'places', name: 'Ferry terminal', clue: 'A boarding ramp east of Harbor Depot.', behaviors: {} },
  { id: 'sight:kelp', page: 'nature', name: 'Driftwood kelp garden', clue: 'Swim out from Driftwood’s middle umbrella. Press V for Tove’s mask and E near the kelp.', behaviors: {} },
  { id: 'sight:reed', page: 'nature', name: 'Alder reedbed', clue: 'Brown spires where the creek meets the sea.', behaviors: {} },
  { id: 'sight:frog', page: 'nature', name: 'Common frog', clue: 'A sound among the reeds. Wait for a movement.', behaviors: { fleeing: 'Leaping away', alert: 'Freezing in cover' } },
  { id: 'sight:doe', page: 'nature', name: 'Roe deer', clue: 'A flash of white beyond the last bend of the west track.', behaviors: { grazing: 'Grazing', alert: 'Ears pricked', resting: 'Resting in cover' } },
  { id: 'sight:pecker', page: 'nature', name: 'Great spotted woodpecker', clue: 'A tap on a trunk above the ford.', behaviors: { probing: 'Probing under bark', climbing: 'Climbing' } },
  { id: 'sight:jay', page: 'nature', name: 'Jay', clue: 'A blue wing in the lower branches.', behaviors: { calling: 'Calling', flying: 'Crossing a gap' } },
  { id: 'sight:owl', page: 'nature', name: 'Tawny owl', clue: 'Wait for dusk at a woodland edge.', behaviors: { gliding: 'Silent flight', peering: 'Listening for prey' } },
  { id: 'sight:bat', page: 'nature', name: 'Pipistrelle', clue: 'A dark flicker at last light, above a wooded pool.', behaviors: { emerging: 'Leaving the roost', hunting: 'Turning above the water' } },
  { id: 'sight:fritillary', page: 'nature', name: 'Pearl-bordered fritillary', clue: 'Little orange wings in sunny woodland clearings.', behaviors: {} },
  { id: 'sight:pine', page: 'nature', name: 'Scots pine', clue: 'Train your binoculars on a tall pine trunk in Highwood.', behaviors: {} },
  { id: 'sight:crest', page: 'nature', name: 'Crested tit', clue: 'A little black and white crown above the old mill.', behaviors: {} },
  { id: 'sight:oystercatcher', page: 'nature', name: 'Oystercatcher', clue: 'A long orange bill above a line of split shells.', behaviors: {} },
] as const satisfies readonly (JournalEntry & { behaviors: Record<string, string> })[]

export type SubjectId = typeof journalSubjects[number]['id']

function behaviorId(subject: string, behavior: string) {
  return `${subject}/${behavior}`
}

// Everything the journal lists, in page order.
export const journalCatalog: readonly JournalEntry[] = [
  ...fishKinds.map((fish) => ({ ...fish, page: 'fish' as const })),
  ...starterDiscoveries.map(({ id, name }) => ({ id: `place:${id}`, page: 'places' as const, name, clue: placeClues[id] ?? 'A place not yet visited.' })),
  ...northernRegions.map(({ id, biome }) => ({ id: `biome:${id}`, page: 'places' as const, name: biome, clue: countryClues[id] })),
  ...journalSubjects.flatMap(({ behaviors, ...subject }) => [
    subject,
    ...Object.entries(behaviors).map(([key, name]) => ({ id: behaviorId(subject.id, key), page: subject.page, name, clue: 'Seen doing something else.', parent: subject.id })),
  ]),
  { id: 'biome:driftwood-edge', page: 'places', name: outingSubjects['biome:driftwood-edge'].name, clue: 'Look where the worn trail meets the sand.' },
  { id: 'sight:foxglove', page: 'nature', name: outingSubjects['sight:foxglove'].name, clue: 'Look for tall pink bells on the grass above Driftwood.' },
  { id: 'sight:limpet', page: 'nature', name: outingSubjects['sight:limpet'].name, clue: 'Look for small shells clinging to rock near the tide staff.' },
]

const byId = new Map(journalCatalog.map((entry) => [entry.id, entry]))

export function journalEntry(id: string) {
  return byId.get(id)
}
