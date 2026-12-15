import { jayTag } from './post-perches'
import { createCrew, poseCrew } from './assets/crew'
import type { MeshFactory } from './island-meshes'
import { personalise } from './assets/neighbours'
import { groundTravel } from './audio/gait'
import { shoesAt } from './crew-floor'
import { moveTo, strideCycleMetres, walkGait } from './island-render-pose'
import { createObjectiveMarker } from './objective-marker'
import type { Snapshot } from './protocol'
import type { ResidentDefinition } from './residents/definition'
import { activeFavor } from './residents/favors'
import { residentAt } from './residents/schedule'
import { walkingHeight } from './terrain'
import { daySeconds, hoursPerDay } from './weather'

const radiusToDiameter = 2
const attention = 2.65
const guest = (state: Pick<Snapshot, 'forest'>) => state.forest?.animals.find((a) => a.id === jayTag && (a.activity === 'reading' || a.activity === 'browsing'))

// One crew rig per resident, dressed from the appearance trait and moved by the shared schedule.
// Rig ids follow the crew's, so each resident keeps a stable base palette.
export function createResidentFigures(meshes: MeshFactory, registry: readonly ResidentDefinition[], firstId: number) {
  const figures = registry.map((resident, index) => {
    const rig = createCrew(meshes, firstId + index)
    rig.setAppearance(resident.appearance.look, { dye: resident.appearance.dye })
    personalise(meshes, rig, resident.id)
    rig.root.setEnabled(false)
    // A cargo favor marks where the crate goes while the favor is under way.
    const bays = resident.favors.flatMap((favor) => 'cargo' in favor.kind
      ? [{ favor: favor.id, marker: createObjectiveMarker(meshes, favor.kind.drop, favor.kind.radius * radiusToDiameter, '#ffd166') }]
      : [])
    for (const { marker } of bays) marker.setEnabled(false)
    return { resident, rig, cycle: 0, bays }
  })
  return {
    labels: figures.map(({ resident, rig }) => ({ root: rig.root, id: resident.id, title: `${resident.identity.name} · ${resident.identity.role}` })),
    update(state: Pick<Snapshot, 'islandTime' | 'gateRepair' | 'residents' | 'players' | 'forest'>, factor: number, delta: number, time: number, visitor?: typeof figures[number]['rig']['root'], viewer?: number) {
      for (const figure of figures) {
        const active = activeFavor(figure.resident, state)?.id
        for (const { favor, marker } of figure.bays) marker.setEnabled(active === favor)
        const spot = residentAt(figure.resident.schedule, state)
        const { root } = figure.rig
        const talking = visitor === root
        let near = attention, heading = spot.heading
        if (!spot.walking && !spot.indoors) {
          for (const player of state.players) {
            if (!player.connected || player.seat || player.sleeping) continue
            const gap = Math.hypot(player.x - spot.x, player.z - spot.z)
            if (gap < attention && talking && viewer === player.id) {
              heading = Math.atan2(player.x - spot.x, player.z - spot.z)
              break
            }
            if (gap < near) {
              heading = Math.atan2(player.x - spot.x, player.z - spot.z)
              near = gap
            }
          }
        }
        if (!talking && figure.resident.id === 'tove' && spot.stop === 'work') {
          const reader = guest(state)
          if (reader) {
            heading = Math.atan2(reader.x - spot.x, reader.z - spot.z)
            near = 0
          }
        }
        const { x, z } = root.position
        const visible = root.isEnabled()
        moveTo(root, { x: spot.x, z: spot.z, heading }, walkingHeight(spot), factor)
        root.setEnabled(!spot.indoors)
        if (spot.indoors) continue
        // Scheduled pace determines the size of the step. The distance
        // actually rendered drives phase, including between host ticks.
        const metres = visible && delta ? groundTravel({ x, z }, root.position) / root.scaling.z : 0
        const pace = figure.resident.schedule.pace * hoursPerDay / daySeconds / root.scaling.z
        const { stride } = walkGait(spot.walking ? pace : 0, 1, false)
        if (stride) figure.cycle += metres / strideCycleMetres(stride)
        const interest = Number(near < attention || talking)
        poseCrew(figure.rig, figure.cycle, stride, false, undefined, 0, factor, 0, false, false, { ...shoesAt(root), talking, interest })
        figure.rig.blink(time)
      }
    },
  }
}
