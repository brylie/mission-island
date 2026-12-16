import { islandTreeGeometry } from './assets/geometry/starter-scenery'
import { driftwoodMarram, mirrorPoolRushes } from './assets/geometry/understory'
import { createBendingBed } from './meadow-shaders'
import { blades as newBed, juniperFern, sampleUnderstoryBlade, understoryBladeCount, understoryGroundOffset } from './assets/understory'
import { createGullFlock, createThermalGulls } from './gull-flock'
import { starterGullPerches } from './gull-sites'
import { createCoastalFish } from './school-fish'
import { strandVisitors } from './assets/strand-visitors'
import { createSandpipers } from './sandpipers'
import { driftwoodShallows, offshoreSites, surveyedSchools, type DriftwoodFrame } from './simulation/driftwood-school'
import { seaGarden, shoalSurvey, starterBatFlock, starterUnderstorySites } from './worlds/starter/layout/wildlife'
import { onBeachTowel } from './worlds/starter/sites'
import { liftSites } from './worlds/starter/lift'
import type { Point } from './world'
import type { MeshFactory } from './island-meshes'
import { distanceToRoads, distanceToRoute, footpaths } from './routes'
import { islandTrees, seededRandom } from './scenery'
import { coastalSurface, groundHeight, grove, pool, waterLevel } from './terrain'
import { roadSurfaceAt } from './road-surface-at'
import { createFlocks } from './wildlife'
import type { WildlifeFrame } from './wildlife'

const half = 0.5
const fullTurn = Math.PI + Math.PI

const maximumPlantWaterDepthM = 0.04
const roadClearanceM = 4.3
const pathEdgeClearanceM = 0.68
const plantMinimumScale = 0.66
const plantScaleSpread = 0.82

export type PlantKind = 'fern' | 'rushes' | 'marram'
export type UnderstoryPlant = Point & { kind: PlantKind }

// Builds the understory meshes and returns every plant it placed, so sounds and effects can find them.
export function createUnderstory(meshes: MeshFactory) {
  const { juniper, mirrorPool, driftwood, samplesPerSite, ring } = starterUnderstorySites
  const beds: ReturnType<typeof createBendingBed>[] = []
  const ferns: Point[] = []
  const plants: UnderstoryPlant[] = []
  for (const habitat of [
    { ...juniperFern, kind: 'fern', x: grove.x + juniper.groveOffsetX, z: grove.z + juniper.groveOffsetZ, radius: juniper.radiusM, samples: samplesPerSite, ring, dune: false },
    { ...mirrorPoolRushes, kind: 'rushes', x: pool.x, z: pool.z, radius: mirrorPool.radiusM, samples: samplesPerSite, ring, dune: false },
    { ...driftwoodMarram, kind: 'marram', ...driftwood, radius: driftwood.radiusM, ring: { innerRatio: 0, widthRatio: 1 }, dune: true },
  ] as const) {
    const random = seededRandom(habitat.seed)
    const bed = newBed()
    for (let i = 0; i < habitat.samples; i++) {
      const angle = random() * fullTurn
      const radius = habitat.radius * (habitat.ring.innerRatio + random() * habitat.ring.widthRatio)
      const point = { x: habitat.x + radius * Math.cos(angle), z: habitat.z + radius * Math.sin(angle) }
      const height = groundHeight(point)
      if (onBeachTowel(point) || height < waterLevel - maximumPlantWaterDepthM || distanceToRoads(point) < roadClearanceM || roadSurfaceAt(point)
        || footpaths.some(({ points, width }) => distanceToRoute(point, points) < width * half + pathEdgeClearanceM)) continue
      if (habitat.dune && random() > coastalSurface(point, height).duneGrass * habitat.density) continue
      if (habitat.seed === juniperFern.seed) ferns.push(point)
      plants.push({ ...point, kind: habitat.kind })
      const origin = { ...point, y: height + understoryGroundOffset }
      const scale = plantMinimumScale + random() * plantScaleSpread
      const blades = habitat.dune ? habitat.blades : understoryBladeCount
      for (let leaf = 0; leaf < blades; leaf++) {
        sampleUnderstoryBlade(bed, habitat, origin, angle, leaf, scale, random)
      }
    }
    if (bed.indices.length) beds.push(createBendingBed(meshes, habitat.name, bed))
  }
  return { ferns, plants, beds }
}

export function createStarterWildlife(meshes: MeshFactory) {
  const driftwood = createCoastalFish(meshes, driftwoodShallows, waterLevel)
  const visitors = Array.from({ length: seaGarden.slots }, () => {
    const draw = createCoastalFish(meshes, driftwoodShallows, waterLevel)
    let previous: number | undefined
    return (frame: WildlifeFrame, group: NonNullable<DriftwoodFrame['wild']>[number] | undefined) => {
      draw(group?.key === previous ? frame : { ...frame, seek: true }, group)
      previous = group?.key
    }
  })
  const slots = offshoreSites.length - surveyedSchools.length + shoalSurvey.capacity
  const schools = Array.from({ length: slots }, (_, i) => createCoastalFish(meshes, offshoreSites[i] ?? driftwoodShallows, waterLevel))
  const { center, range, count, color, treeHeightRatio, fallbackRoost, treeSearch } = starterBatFlock
  const tree = islandTrees().find(({ variant, x, z }) =>
    variant % islandTreeGeometry.canopy.broadleafEvery === 0 && x > treeSearch.westX && x < treeSearch.eastX && z > treeSearch.southZ)
  const roost = tree ? { x: tree.x, z: tree.z, y: groundHeight(tree) + tree.height * treeHeightRatio } : fallbackRoost
  const gulls = createGullFlock(meshes, starterGullPerches)
  const soaringGulls = createThermalGulls(meshes, liftSites, starterGullPerches.length)
  const sandpipers = createSandpipers(meshes)
  const tideline = strandVisitors(meshes)
  const flocks = createFlocks(meshes, [{ center, landing: roost, roost, range, color, count, bat: true }])
  return (frame: WildlifeFrame, school: DriftwoodFrame | undefined, walkers: readonly Point[], guests: readonly Point[] = walkers) => {
    driftwood(frame, school)
    for (const [i, show] of visitors.entries()) show(frame, school?.wild?.[i])
    for (const [index, draw] of schools.entries()) draw(frame, school?.offshore?.[index] ?? undefined)
    flocks(frame)
    gulls(frame)
    soaringGulls(frame)
    sandpipers(frame, walkers)
    tideline(frame, guests)
  }
}
