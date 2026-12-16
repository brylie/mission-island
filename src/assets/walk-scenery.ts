import { walkIds, type Walk } from '../curiosity-sites'
import type { MeshFactory } from '../island-meshes'
import type { Snapshot } from '../protocol'
import { calendarRate, motionTime } from '../weather'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { windBirds } from './wind-birds'
import { mountainCamp } from './bivouac'
import { singingStones, surveyor } from './ridge-walk'
import { moonGarden } from './moon-garden'
import { forgottenLanding, tideArch } from './strand-walk'
import { wishingTree } from './charms'
import { creekLoft } from './creek-loft'
import { margins, walks } from './geometry/curiosity'
import { walkKit, type Kit, type Move } from './walk-kit'

const build: Record<Walk, (kit: Kit) => Move | void> = {
  tree: wishingTree,
  house: creekLoft,
  landing: forgottenLanding,
  arch: tideArch,
  garden: moonGarden,
  stones: singingStones,
  survey: surveyor,
  camp: mountainCamp,
  birds: windBirds,
}

function make(m: MeshFactory, id: Walk) {
  const kit = walkKit(m, id)
  const move = build[id](kit)
  if (id !== 'camp') kit.ink.build(walks[id].name)
  return {
    move,
    release() {
      for (const mesh of kit.root.getChildMeshes()) m.shadows.removeShadowCaster(mesh, false)
      kit.root.dispose()
    },
  }
}

// The Workbench and the game stream from the same layout. A little hysteresis
// keeps a player at the edge of a clearing from rebuilding it on every step.
export function walkScenery(m: MeshFactory) {
  const loaded = new Map<Walk, ReturnType<typeof make>>()
  return ({ camera, weather, time, windStudy }: WildlifeFrame, world?: Snapshot) => {
    for (const id of walkIds) {
      const d = distance(camera, walks[id])
      let site = loaded.get(id)
      if (!site && d <= margins.far) {
        site = make(m, id)
        loaded.set(id, site)
      }
      if (!site) continue
      if (d > margins.drop) {
        site.release()
        loaded.delete(id)
      }
      else if (site.move) {
        site.move({ ...weather, seconds: world?.islandTime ?? time, time: world ? motionTime(world) : time, rate: calendarRate(world?.dayMinutes), notes: world ? world.journal.walks : windStudy })
      }
    }
  }
}
