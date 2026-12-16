import { walkViews } from './curiosity-sites.ts'
import { fold } from './assets/geometry/sky-fold.ts'
import { mossBank } from './assets/geometry/moss-bank.ts'
import { juniperSupport } from './assets/geometry/biome-vegetation.ts'
import { juniperCenter } from './juniper-habitat.ts'
import { goldfinch as g } from './assets/geometry/goldfinch.ts'
import { penny } from './assets/geometry/penny-post.ts'
import { tidalShelfView, listeningViews } from './worlds/starter/layout/wildlife.ts'
import { pitches } from './playgrounds.ts'
import { grounds } from './assets/geometry/recreation.ts'
import { millApproach } from './mill-hall.ts'
import { lanternWater as water } from './assets/geometry/lantern-site.ts'
import { walkLine } from './lantern-water.ts'
import { juniperStops } from './worlds/starter/layout/sites.ts'
import { headwaters } from './assets/geometry/headwaters.ts'
import { fireWatch, fireWatches, fireWatchEntrance, fireWatchPoint } from './fire-watch.ts'
import type { Point } from './world.ts'
import { capturePresets } from './assets/recipes/capture-presets.ts'
import { highwoodPlaces } from './worlds/starter/layout/island-generation.ts'

// Stagger the watchers so they can look past each other to either side.
// Both start south of the dial to keep the north plate in view.
const dialSide = 0.6
const farSetback = 0.92
const nearSetback = 0.08
export function deckWatchers(tower: typeof fireWatch) {
  return {
    point: fireWatchPoint(dialSide, -farSetback, tower),
    partner: fireWatchPoint(-dialSide, -nearSetback, tower),
  }
}

// Places a playtest can send a crewmate to, so a tester can stand where a hero
// view or a review needs them without walking there.
export const playtestPlaces: readonly { id: string, label: string, point: Point, partner?: Point, heading?: number }[] = [
  { id: 'fire-watch-stairs', label: 'Fire Watch stairs', point: fireWatchEntrance },
  { id: 'fire-watch-deck', label: 'Fire Watch deck', ...deckWatchers(fireWatch) },
  { id: 'headwaters', label: 'Headwaters · the blocked drain', point: headwaters.start, partner: headwaters.partner },
  ...juniperStops,
  ...listeningViews,
  ...walkViews,
  { id: 'west-fold', label: 'Westfell · old sail', point: fold.review, partner: fold.second, heading: fold.review.heading },
  { id: 'hollow', label: 'Juniper Hollow · feeding ground', point: { x: juniperCenter.x, z: juniperCenter.z - juniperSupport.approach }, heading: 0 },
  ...(Object.keys(pitches) as (keyof typeof pitches)[]).map((id) => ({ id, label: grounds[id].title, point: pitches[id], heading: pitches[id].heading })),
  { id: 'culvert', label: 'First culvert · Fire Road', point: g.verge, heading: g.hollow.heading + Math.PI },
  { id: 'alder-school', label: 'Alder · tidal shelf', point: tidalShelfView, heading: Math.PI },
  { id: 'mill-rill', label: 'Old Mill · spring', point: mossBank.review, heading: mossBank.review.heading },
  { id: 'mill-slide', label: 'Old Mill · lower slide', point: mossBank.slide, heading: mossBank.slide.heading },
  { id: 'mill-hill', label: 'Old Mill · above the spring', point: mossBank.hillside, heading: mossBank.hillside.heading },
  { id: 'mill-nook', label: 'Old Mill · pine bank', point: mossBank.watch, heading: mossBank.watch.heading },
  { id: 'old-mill', label: 'Meeting room', point: millApproach, heading: 0 },
  { id: 'screen', label: 'Lantern Water · grate', point: penny.sight, heading: 0 },
  { id: 'slip', label: 'Penny · east slip', point: penny.slipView, heading: Math.PI },
  { id: 'jetty', label: 'Penny · landing', point: penny.jetty, heading: 0 },
  { id: 'landing', label: 'Lantern Water landing', point: water.deck, heading: 0 },
  { id: 'circle', label: 'Hillside walk', point: walkLine()[0], heading: 0 },
  { id: 'upper-bridge', label: 'Upper footbridge', point: water.crossing, heading: Math.PI },
  ...fireWatches.slice(1).flatMap((watch) => [
    { id: watch.id + '-stairs', label: watch.name + ' stairs', point: fireWatchPoint(watch.geometry.entrance.x, watch.geometry.entrance.z, watch) },
    { id: watch.id + '-deck', label: watch.name + ' deck', ...deckWatchers(watch) },
  ]),
  { id: 'cairn-summit', label: 'Cairn Summit', point: highwoodPlaces.cairnCrown },
  { id: 'fallow-ridge', label: 'Fallow Ridge', point: highwoodPlaces.fallowRidge },
  { id: 'pine-draw', label: 'Pine Draw', point: highwoodPlaces.pineDraw },
  { id: 'bracken', label: 'Bracken Meadow', point: highwoodPlaces.bracken },
  { id: 'birch-flats', label: 'Birch Flats', point: highwoodPlaces.birchFlats },
  { id: 'alder-creek', label: 'Alder Creek head', point: highwoodPlaces.creekHead },
  // Highwood's hero views: stand at the view's eye, facing what it looks at.
  ...Object.entries(capturePresets).flatMap(([id, preset]) => id.startsWith('highwood-') && preset.kind === 'landscape'
    ? [{ id, label: `Hero: ${preset.label}`, point: preset.eye, heading: Math.atan2(preset.look.x - preset.eye.x, preset.look.z - preset.eye.z) }]
    : []),
]
