import { currentDrawing } from './island-post'
import { oldSailLoft } from './assets/old-sail-loft'
import { villageGardens } from './assets/seabrook-gardens'
import { schoolSail } from './assets/school-sail'
import { yardView } from './yard-view'
import { createContactShade } from './assets/contact-shade'
import type { Snapshot } from './protocol'
import type { ForestFrame } from './simulation/forest-life'
import { forestVisitors } from './assets/forest-visitors'
import { createJuniperLife } from './assets/juniper-life'
import { createWaterGardens } from './assets/water-gardens'
import type { Material } from '@babylonjs/core/Materials/material'
import { createFieldOutingScenery } from './assets/field-outing'
import { shellRockCap, tidePoolDressing } from './assets/geometry/tide-pool-dressing'
import { starterDecorationOffsets } from './worlds/starter/layout/sites'
import { fernfallSpray, mirrorPoolMist } from './assets/recipes/starter-phenomena'
import { createBuoy, createDock, createHarborBoat } from './assets/waterfront'
import { lockers } from './oilskin-locker'
import { routeContactHeight } from './route-contact'
import { loftWalk } from './assets/loft-walk'
import { lightHomes, seaLocker, porch } from './assets/cottage-threshold'
import { createHomeChest, createRock, createUmbrella, umbrellaColors } from './assets/props'
import { createHouse } from './assets/buildings'
import { createGardenGate } from './gate-scene'
import { createResidentFigures } from './resident-scene'
import type { ResidentWorld } from './residents/definition'
import { residentAt } from './residents/schedule'
import { starterResidents } from './worlds/starter/residents'
import { createRoadMarkings, createSidewalk, createTrail } from './assets/routes'
import { createRoadNetworkSurface } from './assets/road-surface'
import { createCulverts } from './assets/culverts'
import { createRoadMaterial } from './road-material'
import { playerColors } from './assets/crew'
import { createBiomeScenery } from './biome-scenery'
import { juniperCenter, juniperLayout } from './juniper-habitat'
import { createFarmyard } from './assets/farmyard'
import { openingGarden } from './farmstead'
import { createFarm } from './island-farm'
import { createMarketShower } from './market-shower'
import type { MarketRunoff } from './market-runoff'
import { saltBloomPile } from './interactive-shaders/catalog'
import { createIslandShaderEffects, parallaxCottage, type StudyActors } from './interactive-shaders/island-effects'
import { nightLighting } from './weather'
import { millPath, millPathWidth } from './mill-path'
import { createGrassTufts, createIslandTerrain } from './island-landscape'
import type { MeshFactory } from './island-meshes'
import { createNorthernScenery } from './island-north'
import { createPhenomena } from './island-phenomena'
import { createFerryTerminal } from './island-terminal'
import { createStarterWildlife, createUnderstory } from './island-wildlife'
import { jobBoard } from './jobs'
import { depotJunction, depotLane, farmLane, footpaths, harborRoad, walkways } from './routes'
import { createShellglassTide } from './shellglass-art'
import { islandRocks } from './scenery'
import { createGraniteOutcrops } from './assets/granite-outcrops'
import { highwoodGraniteRocks } from './highwood-outcrops'
import type { SiteFeature } from './worlds/site-feature'
import { placeSiteFeatures } from './assets/site-props'
import { beachUmbrellas, shellRocks, starterFeatures } from './worlds/starter/sites'
import { createWetPaving } from './wet-paving'
import { createSurfaceMaterial } from './materials'
import { meadowDefaults, shaderPresets, shoreDefaults, type ShaderQuality } from './shader-studies'
import type { WildlifeFrame } from './wildlife'
import { bellRungFor } from './school-bell'
import { lightStreet } from './assets/window-light'
import { createStreetLights } from './street-lights'
import { boundaryBuoys, fireWatchBaseHeight, groundHeight, pool, streamX, tidePool, walkingHeight, waterLevel } from './terrain'
import { roadClearance, roadCulverts, roadEarthworks, roadSurfaceSource } from './roads'
import { buildings, crewHomes, extinguisherStations } from './world'
import { fireWatches } from './fire-watch'
import { createFireWatch } from './assets/fire-watch'
import { createFireStation } from './assets/fire-station'
import { createHighwoodForest } from './highwood-forest'

export type IslandSurfaceTarget = 'meadow' | 'harbor-trail' | 'dock'

interface WorldSubstitutions {
  surfaceStudy?: { target: IslandSurfaceTarget, material: Material, wear: number }
  replaceBuilding?: number
  features?: readonly SiteFeature[]
  replaceFeature?: SiteFeature
  replaceFarm?: boolean
  replaceFireWatch?: boolean
  liveParticles?: boolean
}

const rainPavingWetness = 0.74

// Every road, paved and graded, is one surface draped on the ground the graded roads cut and fill.
function createRoads(meshes: MeshFactory) {
  createRoadNetworkSurface(meshes, roadSurfaceSource, groundHeight, createRoadMaterial(meshes.paintRecipe('path-gravel')))
  createRoadMarkings(meshes, harborRoad, groundHeight)
  const { depotRoad } = starterDecorationOffsets
  createRoadMarkings(meshes, [depotLane[0], { x: depotJunction.x + depotRoad.markingEndX, z: depotJunction.z }], groundHeight)
  // Finding the culverts floods the ground around the roads, so it waits for the first frame.
  meshes.scene.onAfterRenderObservable.addOnce(() => {
    try {
      createCulverts(meshes, roadCulverts(), groundHeight, {
        clearance: roadClearance,
        carriageway: (point) => roadSurfaceSource.fieldsAt(point).carriageway,
        earthworks: roadEarthworks,
      })
    }
    catch (error) {
      // A failure here loses only the culverts' drawing, not the frame's other observers.
      console.error('Could not draw the road culverts', error)
    }
  })
}

const breakfast = 5
const shuttersOpen = 8
const supper = 17
const lastLight = 21
const lampGroups = 3
const stagger = 0.62
function evening(houses: { own: boolean, schedule?: unknown, house: ReturnType<typeof createHouse> }[], hour: number) {
  for (const [index, { schedule, house }] of houses.entries()) {
    house.clock?.(hour)
    if (schedule) continue
    const delay = houses[index].own ? 0 : index % lampGroups * stagger
    house.showWindows((hour >= supper + delay && hour < lastLight + delay) || (hour >= breakfast + delay && hour < shuttersOpen + delay))
  }
}

function layPaths(meshes: MeshFactory, study: WorldSubstitutions['surfaceStudy'], paving: ReturnType<typeof createSurfaceMaterial>) {
  createTrail(meshes, 'Through the willows', millPath, millPathWidth, 'desire', groundHeight)
  const harborFinish = study?.target === 'harbor-trail' ? study.material : meshes.paintRecipe('path-gravel')
  for (const { name, points, width, surface } of footpaths) {
    const finish = name === 'Harbor trail'
      ? harborFinish
      : surface === 'pavement'
        ? paving
        : name === farmLane.name || name === 'Tractor bay' ? meshes.paintRecipe('path-gravel') : undefined
    createTrail(meshes, name, points, width, surface, groundHeight, finish)
  }
}

const reducedMist = { ...shaderPresets.dawnSilver, reduced: true }
const unlitMist = { mistDensity: 1, scattering: 0 }

// Unlike grass contacts, the birds' awareness continues through a jump.
function shoreVisitors(frame: WildlifeFrame, world?: Snapshot) {
  return world?.players ?? frame.survey?.walkers ?? []
}

type Environment = {
  equipmentLight?: boolean
  welcome?: import('./bay-bells').BayState
  letter?: import('./assets/juniper-life').LetterPreview
  playersAtMill?: import('@babylonjs/core/Meshes/abstractMesh').AbstractMesh[]
  song?: import('./goldfinch').MusicFrame
  grips?: readonly import('@babylonjs/core/Meshes/transformNode').TransformNode[]
  observeAnimals?: (animals: Pick<Snapshot, 'forest' | 'frogs'>) => void
  play?: Snapshot['play']
  book?: import('./post-perches').GuestBook
  woodland?: ForestFrame
  driftwood?: Parameters<ReturnType<typeof createStarterWildlife>>[1]
  quality?: ShaderQuality
  tideTime?: number
  layout?: import('./green-life').GreenLife
  actors?: StudyActors
}

function neighborhood(meshes: MeshFactory, substitutions: WorldSubstitutions) {
  const households = buildings.flatMap((building, index) => {
    if (index === substitutions.replaceBuilding) return []
    const schedule = starterResidents.find((resident) => resident.schedule.household.building === building)?.schedule
    const house = createHouse(meshes, building, schedule?.household)
    meshes.batchModel(house.root)
    return [{ building, schedule, house, own: crewHomes.some((home) => home.building === building) }]
  })
  const drawings = households.flatMap(({ house }) => house.drawing ? [house.drawing] : [])
  const bell = households.find(({ house }) => house.bell)?.house.bell
  const desk = households.find(({ house }) => house.clock)?.house.desk
  function reader(actors: Environment['actors'], book: Environment['book'], birds: Environment['woodland']) {
    const picture = currentDrawing(actors?.snapshot?.greenLife?.post)
    for (const draw of drawings) draw(picture)
    const guests = actors?.snapshot?.greenLife?.guests ?? book
    const flock = actors?.snapshot?.forest ?? birds
    const tug = flock?.animals.find((a) => a.activity === 'reading')
    desk?.(guests?.returned !== undefined, tug?.phrase)
  }
  function showHouseholds(state: ResidentWorld) {
    for (const { schedule, house } of households) if (schedule) house.showWindows(residentAt(schedule, state).windowLit)
  }
  function street(hour: number, state?: Snapshot) {
    evening(households, hour)
    bell?.(state && bellRungFor(state))
  }
  return { households, reader, showHouseholds, street }
}

export function createIslandWorld(meshes: MeshFactory, substitutions: WorldSubstitutions = {}) {
  const study = substitutions.surfaceStudy
  const water = createIslandTerrain(meshes, study?.target === 'meadow' ? study : undefined)
  const paving = createSurfaceMaterial(meshes.scene, 'concrete')
  const wetPaving = createWetPaving(paving)
  layPaths(meshes, study, paving)
  for (const path of walkways) createSidewalk(meshes, path, paving)
  createRoads(meshes)

  const { households, reader, showHouseholds, street } = neighborhood(meshes, substitutions)
  if (!substitutions.replaceFireWatch) fireWatches.forEach((tower) => {
    createFireWatch(meshes, fireWatchBaseHeight(tower), tower)
  })
  for (const station of extinguisherStations) createFireStation(meshes, station, groundHeight(station))
  const homeChests = crewHomes.map(({ chest }, i) => createHomeChest(meshes, chest, playerColors[i], i, routeContactHeight(chest)))
  loftWalk(meshes)
  const porches = crewHomes.map(({ wardrobe }, i) => {
    const locker = seaLocker(meshes, lockers[i].origin, groundHeight(wardrobe), playerColors[i], i === 0)
    return porch(meshes, homeChests[i].root, locker, i)
  })
  const showFarm = createFarm(meshes, substitutions.replaceFarm ? [] : undefined)
  const opening = openingGarden()
  showFarm(opening.farm, opening.farmstead.beds)
  const marketShower = createMarketShower(meshes)
  const boardY = groundHeight(jobBoard)
  const { panel, posts, cap, cards, color } = jobBoard.geometry
  for (const dx of posts.x) meshes.box(jobBoard.x + dx, boardY + posts.y, jobBoard.z, ...posts.size, posts.color)
  meshes.box(jobBoard.x, boardY + panel.centreY, jobBoard.z, panel.width, panel.height, panel.depth, color)
  meshes.box(jobBoard.x, boardY + cap.y, jobBoard.z, ...cap.size, cap.color)
  for (const dx of cards.x) {
    meshes.box(jobBoard.x + dx, boardY + panel.centreY, jobBoard.z + cards.z, ...cards.size, cards.color, undefined, false)
  }
  createDock(meshes, saltBloomPile, study?.target === 'dock' ? study.material : undefined)
  const ferry = createFerryTerminal(meshes)
  const features = (substitutions.features ?? starterFeatures).filter((feature) => feature.site !== substitutions.replaceFeature?.site)
  placeSiteFeatures(meshes, features, walkingHeight)
  const shellglass = createShellglassTide(meshes, features.find((feature) => feature.site === 'shellglass' && feature.model === 'tide-staff'))
  const updateFieldScenery = createFieldOutingScenery(meshes)
  for (const point of shellRocks) {
    const { geometry, heading } = point
    const rock = meshes.sphere(point.x, groundHeight(point) + geometry.centreHeight, point.z, geometry.width, geometry.height, geometry.depth, shellRockCap.rockColor)
    rock.rotation.y = heading
    const [dx, dy, dz] = shellRockCap.offset
    meshes.sphere(point.x + dx, groundHeight(point) + dy, point.z + dz, ...shellRockCap.size, shellRockCap.color)
  }
  // Limpets on the sill and wrack in the basin give the pool a scale at foot level.
  const { count: dressingCount, patch, across, along, limpet, wrack } = tidePoolDressing
  for (let i = 0; i < dressingCount; i++) {
    const a = Math.floor(i / patch.size) * patch.angle + patch.spacingAngle * (i % patch.size)
    const x = tidePool.x + (across.radius + across.variation * Math.sin(i * across.frequency)) * Math.cos(a)
    const z = tidePool.z + (along.radius + along.variation * Math.cos(i * along.frequency)) * Math.sin(a)
    const y = groundHeight({ x, z })
    if (y >= waterLevel) {
      meshes.cylinder(x, y + limpet.centreY, z, limpet.tip, limpet.base, limpet.height, limpet.sides, limpet.color)
    }
    else {
      for (let j = 0; j < wrack.count; j++) {
        const blade = meshes.sphere(x + j * wrack.spacing, y + wrack.centreY, z, ...wrack.size, wrack.colors[j % wrack.colors.length], undefined, false, wrack.segments)
        blade.rotation.z = wrack.tilt + j * wrack.tiltStep
      }
    }
  }
  const boat = createHarborBoat(meshes)
  const canvas = schoolSail(meshes, boat)
  const buoys = boundaryBuoys.map(({ x, z }) => createBuoy(meshes, x, z))

  for (const { x, z, size, angle, light, ground } of islandRocks()) {
    createRock(meshes, x, z, size, angle, light, ground, true)
  }
  const juniper = createBiomeScenery(meshes, juniperLayout, juniperCenter, groundHeight)
  const northernScenery = createNorthernScenery(meshes)
  const highwoodForest = createHighwoodForest(meshes)
  createGraniteOutcrops(meshes, highwoodGraniteRocks())
  const blades = createGrassTufts(meshes)
  const { ferns, plants, beds } = createUnderstory(meshes)
  villageGardens(meshes)
  const pennant = oldSailLoft(meshes)
  const contact = createContactShade(meshes)
  const yard = yardView(meshes, contact)
  const life = createJuniperLife(meshes, contact)
  const visitors = forestVisitors(meshes, contact)
  const gardens = createWaterGardens(meshes, boat)
  const wildlife = createStarterWildlife(meshes)
  const phenomena = createPhenomena(meshes.scene, [
    { ...mirrorPoolMist, ...pool, y: waterLevel },
    ...(substitutions.liveParticles
      ? []
      : [
          { ...fernfallSpray, x: streamX(fernfallSpray.z), y: waterLevel + fernfallSpray.aboveWater },
        ]),
  ])
  const lights = createStreetLights(meshes)
  const farmyard = createFarmyard(meshes, contact, lights.mount)
  const paths = lightStreet(meshes, households)
  // Wren's cottage garden and the residents belong to the island, so the Workbench shows them too. The game animates them.
  const garden = createGardenGate(meshes)
  const residents = createResidentFigures(meshes, starterResidents, playerColors.length)

  beachUmbrellas.forEach(({ x, z }, index) => void createUmbrella(meshes, x, z, umbrellaColors[index], groundHeight))

  const omittedBuilding = buildings.findIndex((building) => building.x === parallaxCottage)
  const interactive = createIslandShaderEffects(meshes, substitutions.replaceBuilding !== omittedBuilding, boat)
  meshes.finishScenery()
  const shore = { ...shoreDefaults }
  const calm = { gust: 0, grassDistance: 0, patchContrast: 0 }
  function streetAt(frame: WildlifeFrame, crewLight = false, state?: Snapshot) {
    // Dynamic lights append to the mesh lists in activation order. Keep
    // the fourth slot available immediately when a crew turns on a beam.
    const porchLight = lightHomes(porches, crewHomes, frame.camera, frame.weather.hour, crewLight)
    const night = nightLighting(frame.weather.hour)
    lights.update(frame.camera, night, crewLight || porchLight)
    paths(frame.camera, night, state?.players)
  }
  function updateEnvironment(frame: WildlifeFrame, light: number, close: boolean, runoff: MarketRunoff, { equipmentLight, driftwood, woodland, book, play, letter, welcome, song, observeAnimals, grips, playersAtMill, quality = 'full', tideTime = frame.time, layout, actors }: Environment = {}) {
    for (const layer of [northernScenery, highwoodForest]) layer.update(frame.camera, close)
    const snapshot = actors?.snapshot
    const walkers = snapshot?.players.filter((player) => player.connected && player.grounded && !player.sleeping && !player.seat)
    pennant(frame.time, tideTime, frame.camera)
    street(frame.weather.hour, snapshot)
    reader(actors, book, woodland)
    farmyard(frame, snapshot)
    canvas(frame, snapshot)
    const gardenLight = yard.update(snapshot?.greenLife ?? layout, frame.camera, frame.weather.hour, frame.time, snapshot?.islandTime, equipmentLight)
    ferry.illuminate(light, frame.camera, frame.time)
    life(frame, light, snapshot, grips, playersAtMill, play, letter, welcome, song)
    const forest = visitors(frame, light, quality, snapshot, woodland, grips)
    const frogs = gardens(frame, light, snapshot, grips)
    observeAnimals?.({ forest, frogs })
    wildlife(frame, driftwood, walkers ?? [], shoreVisitors(frame, snapshot))
    updateFieldScenery(frame.time)
    marketShower(frame.time, frame.camera, runoff)
    streetAt(frame, equipmentLight || gardenLight, snapshot)
    shore.quality = quality
    const { tide, near } = shellglass(frame, light, tideTime, shore)
    const enabled = quality !== 'off'
    water.pose(frame.time, light, frame.weather.rain, shore, near ? tide.level : waterLevel, welcome ?? snapshot, actors?.surfacePose)
    const meadow = enabled ? meadowDefaults : calm
    water.meadow(frame.time, frame.camera, meadow)
    blades(frame.time, frame.camera, meadow, walkers ?? frame.threats)
    for (const pose of beds) pose(frame.time, frame.camera, meadow, walkers ?? frame.threats)
    wetPaving(enabled ? Math.max(frame.weather.rain * rainPavingWetness, runoff.puddle) * shaderPresets.rainPolished.wetness : 0, shaderPresets.rainPolished.reflection)
    const mist = quality === 'low' ? reducedMist : shaderPresets.dawnSilver
    phenomena(frame, enabled ? mist : unlitMist)
    interactive({ ...frame, light }, { ...actors, runoff, tideLevel: tide.level, quality })
    return tide
  }

  return { yard, contact, juniper, forest: highwoodForest, updateEnvironment, homeChests, showFarm, showHouseholds, boat, buoys, ferns, plants, garden, residents, ferry }
}
