import { fireStationGeometry } from '../src/assets/geometry/fire-station.ts'
import { sitePropGeometry } from '../src/assets/geometry/site-props.ts'
import type { Item } from '../src/protocol.ts'
import { pastureSolids } from '../src/pasture-solids.ts'
import { fireSite } from '../src/wildfire.ts'
import { distance, extinguisherStations, itemStarts } from '../src/world.ts'
import { farmsteadSolids } from '../src/farm-solids.ts'
import { learnerVehicleLayout } from '../src/worlds/starter/layout/places.ts'
import { farmyard, formerFarm as former } from '../src/worlds/starter/layout/sites.ts'
import { moveSavedFlock } from './farmstead-save.ts'
import { restingY } from './items.ts'
import type { IslandSave } from './save.ts'

const station = extinguisherStations.find(({ id }) => id === 'farm')!
const stillParked = 0.1
const berth = 5.5
const hearth = 5

export const farmLots = [
  ...farmsteadSolids,
  ...pastureSolids,
  ...sitePropGeometry.barrels.supportBoxes.map(([w, d, , shift]) => ({ x: farmyard.pump.x + shift, z: farmyard.pump.z, w, d })),
  ...fireStationGeometry.supportBoxes.map(([w, d, , , shift]) => ({ x: station.x, z: station.z + (shift ?? 0), w, d })),
]

// The plinth is an obstacle for every loose item except its extinguisher.
export function onFarmPlinth(item: Item) {
  return item.kind === 'extinguisher' && distance(itemStarts[item.id].start, station) === 0 && distance(item, station) < stillParked
}

export function moveFarm(save: IslandSave) {
  if (save.farmCourt) return
  const { greenLife, vehicles, truck, events, items } = save.world
  moveSavedFlock(greenLife)
  // Only move the machine if nobody drove it away, is riding it or has
  // already parked in its new berth. The recall action works in either case.
  const tractor = vehicles?.tractor
  const bay = learnerVehicleLayout.tractor.park
  if (tractor && distance(tractor, former.tractor) < stillParked
    && !save.crew.some(({ player }) => player.vehicle === 'tractor')
    && [truck, vehicles.pickup, ...items, ...save.crew.map(({ player }) => player)].every((p) => !p || distance(p, bay) > berth)) {
    Object.assign(tractor, bay)
  }
  for (const item of items) {
    if (item.kind !== 'extinguisher' || item.holder !== null || item.onBed || item.stowed) continue
    if (distance(itemStarts[item.id].start, station) === 0 && distance(item, former.station) < stillParked)
      Object.assign(item, { x: station.x, z: station.z, y: restingY(item.id) })
  }
  // A burning hedge has absolute hotspots. Records of earlier fires
  // already follow the named site. Bearings from the old view are stale.
  const fire = events.fire
  if (fire?.site !== 'farm-hedge' || !fire.hotspots.every((p) => distance(p, former.hedge) < hearth)) return
  const hedge = fireSite(fire.site)
  for (const spot of fire.hotspots) {
    spot.x += hedge.x - former.hedge.x
    spot.z += hedge.z - former.hedge.z
  }
  delete fire.bearings
}
