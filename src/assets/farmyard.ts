import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { MeshFactory } from '../island-meshes'
import { firstFarmstead } from '../farmstead'
import type { Snapshot } from '../protocol'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { farmSigns, farmyard } from '../worlds/starter/layout/sites'
import { farmChores } from './farm-chores'
import { farmWorksModels } from './farm-works'
import { countryLane } from './farm-lane'
import { farmFingerpost } from './geometry/farmstead'
import { farmSupplies } from './farm-supplies'
import { farmShelter } from './farm-shelter'
import { dairy } from './geometry/farm-shelter'
import { court } from './geometry/market-court'
import { marketCourt } from './market-court'
import type { MountLamp } from './street-lamp'

export function createFarmyard(m: MeshFactory, shade: ShaderMaterial, mount: MountLamp) {
  const fresh = firstFarmstead()
  let lane: ReturnType<typeof countryLane> | undefined
  let market: ReturnType<typeof marketCourt> | undefined
  let yard: ReturnType<typeof farmSupplies> | undefined
  let shelter: ReturnType<typeof farmShelter> | undefined
  const chores = farmChores(m)
  const works = farmWorksModels(m)
  return (frame: WildlifeFrame, state?: Snapshot) => {
    const { week } = state?.farmstead ?? fresh
    chores(week, frame.camera)
    works(week, frame.camera)
    if (farmSigns.some((sign) => distance(frame.camera, sign) < farmFingerpost.reach)) {
      lane ??= countryLane(m)
      lane.setEnabled(true)
    }
    else lane?.setEnabled(false)
    if (distance(frame.camera, farmyard.stall) < court.reach) {
      market ??= marketCourt(m, shade, mount)
      market.root.setEnabled(true)
      market.update(state?.farmstead ?? fresh, frame.time)
    }
    else market?.root.setEnabled(false)
    if (distance(frame.camera, farmyard.pump) < dairy.reach) {
      yard ??= farmSupplies(m, mount)
      yard.root.setEnabled(true)
      yard.update(state?.farmstead ?? fresh, state?.islandTime ?? 0, frame.time, state?.basket)
    }
    else yard?.root.setEnabled(false)
    if (distance(frame.camera, farmyard.pens[0]) < dairy.reach) {
      shelter ??= farmShelter(m, shade, mount)
      shelter.root.setEnabled(true)
      shelter.update(frame, state)
    }
    else shelter?.root.setEnabled(false)
  }
}
