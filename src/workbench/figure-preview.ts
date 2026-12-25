import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { groundWalkers } from '../assets/contact-shade'
import { createCrew, playerColors } from '../assets/crew'
import type { LampGuest } from '../assets/room-lamp'
import { createCrewPresentation } from '../crew-presentation'
import { restoreFarmWork } from '../farm-orders'
import { initialFerryRepair } from '../ferry-repair'
import { initialGateRepair } from '../gate-repair'
import { createMeshFactory, type MeshFactory } from '../island-meshes'
import type { Snapshot, Weather } from '../protocol'
import type { Point } from '../world'
import { placedFigure } from './placed-figure'
import type { Values } from './subject'

interface Moment { clock: number, delta: number, seek: boolean, weather: Weather, camera: Point }

// A snapshot with just what the crew presentation reads: the crewmate, the weather and nothing going on.
function quietIsland(player: Snapshot['players'][number] | undefined, { clock, weather }: Moment) {
  return {
    ...initialGateRepair(),
    ...initialFerryRepair(),
    players: player ? [player] : [],
    items: [],
    farmWork: restoreFarmWork(),
    events: { seed: 0, nextFireAt: null, fire: null, firesOut: 0 },
    islandTime: clock,
    weather,
  } satisfies Partial<Snapshot> as unknown as Snapshot
}

// Draws the placed figure with the game's own crew presentation, so the pose, the cup and the
// light of a room cannot differ from play. Nothing is made until somebody is placed, and it has
// its own mesh factory, so wireframe on the scenery never reaches the figure.
export function previewFigure(meshes: MeshFactory, contact: ShaderMaterial) {
  let stand: ReturnType<typeof cast> | undefined
  let shown = ''
  let drawn: number | undefined
  function cast() {
    const own = createMeshFactory(meshes.scene, meshes.shadows, meshes.daylight)
    const crew = playerColors.map((_, id) => createCrew(own, id))
    for (const { root } of crew) root.setEnabled(false)
    // Nobody rows, drives, flies or is heard here.
    const nowhere = new TransformNode('Figure vehicle', meshes.scene)
    const presentation = createCrewPresentation(own, crew, nowhere, () => nowhere, () => false, () => undefined)
    const shadeFeet = groundWalkers(own, contact, crew)
    own.finishScenery({ merge: false })
    return { crew, shadeFeet, ...presentation }
  }
  return (values: Values, moment: Moment): { label: string, figures: LampGuest[] } | undefined => {
    // A shared link always keeps the island clock, but can lose how that is split between the
    // start and the timeline. So the clock alone decides the step, the breath and the steam.
    const { clock, delta, seek } = moment
    const placed = placedFigure(values, clock)
    if (!placed && !stand) return
    stand ??= cast()
    // A new place, pose or moment is taken at once. The game would ease into it from the old one.
    const key = JSON.stringify(placed?.player)
    const fresh = seek || key !== shown
    if (fresh) for (const { root } of stand.crew) root.setEnabled(false)
    const settled = fresh || clock === drawn
    shown = key
    drawn = clock
    stand.update(quietIsland(placed?.player, moment), { time: clock, settled, delta, factor: 1, landFactor: 1, viewer: -1, truckStep: { x: 0, z: 0 }, stride: placed?.stride })
    stand.shadeFeet(moment.camera)
    return { label: placed?.label ?? '', figures: stand.figures }
  }
}
