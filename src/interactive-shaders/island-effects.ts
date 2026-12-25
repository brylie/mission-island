import { roomAt } from '../walk-in-rooms'
import { swimTrail } from './swim-trail'
import { insideYard } from '../recreation'
import { contactDuration, treadsPerWalker } from '../foot-contact'
import { foldFloor } from '../sky-fold'
import { inPool, millFloor, onCircle, waterAt } from '../lantern-water'
import { highwoodGroundCover } from '../worlds/starter/highwood-planting'
import { interactiveWorldLook as look } from '../assets/recipes/interactive-world-effects'
import { starterShaderSites } from '../worlds/starter/layout/places'
import { streetLampGeometry } from '../assets/geometry/site-props'
import type { MeshFactory } from '../island-meshes'
import type { MarketRunoff } from '../market-runoff'
import type { Player, Snapshot } from '../protocol'
import type { ShaderQuality } from '../shader-studies'
import { laneMarkingModel } from '../assets/geometry/route-profiles'
import { coastalSurface, groundHeight, tidePool, waterDepth, waterLevel } from '../terrain'
import { beachHasSand } from '../worlds/starter/beach-landforms'
import { onBeachTowel } from '../worlds/starter/sites'
import { daylight, motionTime, nightLighting } from '../weather'
import { roadSurfaceAt } from '../road-surface-at'
import { distanceToRoads, distanceToRoute, walkways } from '../routes'
import { harborDock, onDock } from '../world'
import type { Pose } from '../world'
import { interactiveStudies, saltBloomPile, type StudyId } from './catalog'
import { demonstrationLamp, studyBuilders } from './effects'
import type { Effect, EffectFrame, Place } from './render'
import { skiffStudyPose, wakeStrength } from './skiff-wake'
import { createFootprintTrail } from './vegetation'

export const parallaxCottage = -45

export interface StudyInspection { id: StudyId, value: number }

interface WorldSignals extends StudyActors {
  runoff: MarketRunoff
  tideLevel: number
  quality: ShaderQuality
}

export interface StudyActors {
  snapshot?: Snapshot
  waterCrew?: readonly Player[]
  surfacePose?: import('../ocean').SurfacePose
  skiffPose?: Pose
  inspection?: StudyInspection
}

const half = 0.5
const wadingIdleStrength = 0.23
const verticalViewRatio = 0.75
const headlampReach = 2.22
const headlampRise = 0.97
const nearEffectRange = 46
const trailViewRange = 43
const tidePoolBlendRadius = 2.2
const wadingViewRange = 37
const moonViewRange = 70
const minVisibleResponse = 0.001
const minVisibleDroplets = 0.02

const objectY: Partial<Record<StudyId, number>> = {
  'skiff-wake': waterLevel + look.interfaceLift.wake,
  'wading-rings': waterLevel + look.interfaceLift.wading,
  'seabed-caustics': waterLevel,
  'water-rain-rings': waterLevel + look.interfaceLift.rain,
  'waterfall-shear': 0,
  'timber-salt-bloom': (saltBloomPile.top + saltBloomPile.bottom) * half,
  'window-parallax': look.placementHeight.window,
  'road-retroreflector': laneMarkingModel.y,
  'rope-fiber-sheen': harborDock.top + look.placementHeight.ropeLift,
  'streetlamp-droplets': streetLampGeometry.bulb.y,
  'fernfall-rainbow': look.placementHeight.rainbow,
  'moon-glitter': waterLevel + look.interfaceLift.glitter,
}

const baseVisible = new Set<StudyId>(['ridge-lichen', 'closing-flowers', 'reed-transmission', 'timber-salt-bloom', 'awning-rain-load', 'window-parallax', 'road-retroreflector', 'rope-fiber-sheen', 'cooling-embers'])

function sameSiteAsCamera(camera: EffectFrame['camera'], origin: Place, range: number) {
  return Math.abs(camera.y - origin.y) < range * verticalViewRatio && Math.hypot(camera.x - origin.x, camera.z - origin.z) < range
}

function naturalResponses(frame: EffectFrame, { runoff, snapshot }: WorldSignals): Record<Exclude<StudyId, 'skiff-wake'>, number> {
  const { rain, hour } = frame.weather
  const day = daylight(hour)
  const night = nightLighting(hour)
  return {
    'wading-rings': wadingIdleStrength,
    'seabed-caustics': day * (1 - rain * look.caustics.rainLoss) * look.caustics.peak,
    'water-rain-rings': rain,
    'waterfall-shear': look.waterfall.base + rain * look.waterfall.rainRise,
    'canopy-dapple': day * (1 - rain * look.canopy.rainLoss) * look.canopy.peak,
    'reed-transmission': day > 0 ? (1 - rain * look.reeds.rainLoss) * look.reeds.peak : 0,
    'sand-footprints': look.tracks,
    'ridge-lichen': look.lichen * rain,
    'closing-flowers': Math.min(1, day * look.petals.openingRate) * (1 - rain * look.petals.rainLoss),
    'timber-salt-bloom': look.salt.peak * (1 - rain * look.salt.rainLoss),
    'awning-rain-load': Math.max(runoff.canvas * look.canvas.fabric, runoff.puddle * look.canvas.puddle),
    'window-parallax': look.window.daytime + (1 - day) * look.window.nightBoost,
    'road-retroreflector': night,
    'rope-fiber-sheen': (1 - rain * look.rope.rainLoss) * day * look.rope.peak,
    'fernfall-rainbow': look.rainbow.peak * Math.max(0, 1 - Math.abs(hour - look.rainbow.hour) / look.rainbow.halfWindowHours),
    'cooling-embers': snapshot?.mission === 'fire' ? snapshot.fire : 0,
    'streetlamp-droplets': rain,
    'meadow-pollen': look.pollen.peak * day * (1 - rain) * Math.max(0, 1 - Math.abs(hour - look.pollen.hour) / look.pollen.halfWindowHours),
    'moon-glitter': night * (1 - rain * look.moon.rainLoss) * look.moon.peak,
  }
}

const pavedShoulder = 3.4
const halfWidth = 0.5
const softBank = 1.8
const indoors = (player: Player) => Boolean(roomAt(player) || millFloor(player)) || foldFloor(player) !== undefined
function stampCandidate(player: Player) {
  const beach = starterShaderSites.sand.footprints
  if (!player.connected || !player.grounded || player.sleeping || player.seat || player.truckSurface || player.swimming
    || indoors(player) || onCircle(player) || onDock(player) || onBeachTowel(player) || waterDepth(player) >= beach.maxDepth || distanceToRoads(player) < pavedShoulder
    || walkways.some((walk) => distanceToRoute(player, walk.points) < walk.width * halfWidth)) return false
  const road = roadSurfaceAt(player)
  if (road === 'asphalt' || insideYard(player, 'hoops') || insideYard(player, 'bowls')) return false
  const shore = coastalSurface(player)
  const floor = highwoodGroundCover(player)
  return inPool(player) || floor.moss + floor.litter + floor.bracken > halfWidth || road === 'earth' || beachHasSand(shore) || (groundHeight(player) < softBank && shore.rock < halfWidth)
}

function activeHeadlamp(snapshot: Snapshot | undefined): EffectFrame['lamp'] {
  const truck = snapshot?.truck
  if (!truck) return
  return {
    x: truck.x + Math.sin(truck.heading) * headlampReach,
    z: truck.z + Math.cos(truck.heading) * headlampReach,
    y: truck.y + headlampRise,
    heading: truck.heading,
  }
}

function setSurfaceOrigin(root: Effect['root'], actor: Pose, level: number) {
  root.position.set(actor.x, level, actor.z)
  root.rotation.y = actor.heading
}

export function createIslandShaderEffects(meshes: MeshFactory, includeCottage: boolean, skiff: Effect['root']) {
  const entries = interactiveStudies.map((study) => {
    const { x, z } = study.field.point
    const origin = { x, z, y: objectY[study.id] ?? groundHeight({ x, z }) }
    const effect = studyBuilders[study.id](meshes, origin, false)
    effect.root.setEnabled(false)
    return { id: study.id, origin, effect }
  })
  const walkers = entries.find(({ id }) => id === 'sand-footprints')!
  const wake = entries.find(({ id }) => id === 'skiff-wake')!
  const tracks = walkers.effect as ReturnType<typeof createFootprintTrail>
  const secondTracks = createFootprintTrail(meshes, walkers.origin, false)
  const ripples = [tracks, secondTracks].map(() => Array.from({ length: treadsPerWalker }, () =>
    studyBuilders['wading-rings'](meshes, { ...tidePool, y: waterLevel }, false)))
  let trailDemo = false

  function updateWake(frame: EffectFrame, signals: WorldSignals) {
    const inspection = signals.inspection
    const demo = inspection?.id === 'skiff-wake' ? skiffStudyPose(wake.origin, frame.time, inspection.value) : undefined
    if (demo) setSurfaceOrigin(skiff, demo, skiff.position.y)
    const vessel = demo ?? signals.snapshot?.skiff
    const pose = demo ?? signals.skiffPose ?? vessel
    const strength = vessel && pose && signals.quality !== 'off' ? wakeStrength(vessel, pose) : 0
    const visible = Boolean(strength && pose && sameSiteAsCamera(frame.camera, { ...pose, y: wake.origin.y }, nearEffectRange))
    wake.effect.root.setEnabled(visible)
    if (!visible || !pose || !vessel) return
    const heading = pose.heading + (vessel.speed < 0 ? Math.PI : 0)
    setSurfaceOrigin(wake.effect.root, { ...pose, heading }, wake.origin.y)
    wake.effect.pose(frame, strength)
  }

  function updateTrails(frame: EffectFrame, signals: WorldSignals) {
    const demo = signals.inspection?.id === 'sand-footprints'
    if (trailDemo && !demo) tracks.clear()
    trailDemo = demo
    const players = signals.snapshot?.players.filter(stampCandidate) ?? []
    const live = signals.quality !== 'off'
    for (const [index, trail] of [tracks, secondTracks].entries()) {
      const scripted = index === 0 && demo
      const walker = players.find((player) => player.id === index)
      const mark = frame.steps?.[index][0]
      if (!scripted && frame.steps) {
        if (walker && mark?.age === 0 && mark.wet === undefined) trail.impress(mark, frame.time)
      }
      else if (!scripted) trail.step(walker, frame.time)
      trail.root.setEnabled(live && (scripted || trail.visible(frame.camera, trailViewRange, frame.time)))
      if (trail.root.isEnabled()) trail.pose(frame, scripted ? signals.inspection!.value : look.tracks, Number(scripted))
    }
  }

  const strokes = ripples.map((_, index) => swimTrail(index))
  const study = entries.find(({ id }) => id === 'wading-rings')!
  function updateWaders(frame: EffectFrame, signals: WorldSignals) {
    const demo = signals.inspection?.id === study.id
    const live = signals.quality !== 'off'
    study.effect.root.setEnabled(live && demo)
    if (live && demo) study.effect.pose(frame, signals.inspection!.value)
    const time = signals.snapshot ? motionTime(signals.snapshot) : frame.time
    for (const [index, waves] of ripples.entries()) {
      const actor = live && !demo ? signals.waterCrew?.find((p) => p.id === index && p.swimming) : undefined
      const level = !actor
        ? waterLevel
        : Math.hypot(actor.x - tidePool.x, actor.z - tidePool.z) < tidePoolBlendRadius
          ? Math.max(waterLevel, signals.tideLevel)
          : waterAt(actor)
      const trail = strokes[index](time, actor, level)
      let stroke = 0
      for (const [slot, wave] of waves.entries()) {
        const foot = frame.steps?.[index][slot]
        const mark = foot?.wet !== undefined ? foot : trail[stroke++]
        const active = live && !demo && mark?.wet !== undefined
          && sameSiteAsCamera(frame.camera, { ...mark, y: mark.wet }, wadingViewRange)
        wave.root.setEnabled(active)
        if (!active || mark.wet === undefined) continue
        setSurfaceOrigin(wave.root, mark, mark.wet + look.interfaceLift.liveWader)
        const age = mark === foot ? mark.age : Math.max(0, mark.age + frame.time - time)
        wave.pose(frame, mark.force, 1 + Math.min(1, age / contactDuration))
      }
    }
  }

  return (frame: EffectFrame, signals: WorldSignals) => {
    const responses = naturalResponses(frame, signals)
    const live = signals.quality !== 'off'
    updateWake(frame, signals)
    updateTrails(frame, signals)
    updateWaders(frame, signals)
    for (const { id, origin, effect } of entries) {
      if (id === 'skiff-wake' || id === 'sand-footprints' || id === 'wading-rings') continue
      const selected = signals.inspection?.id === id
      const response = live ? selected ? signals.inspection!.value : responses[id] : 0
      const detail = studyDetail(id, frame, signals, origin, selected)
      const active = (response > minVisibleResponse || baseVisible.has(id) || (id === 'streetlamp-droplets' && live && detail > minVisibleDroplets))
        && studyIsPlaced(id, includeCottage, selected, signals)
      const visible = id === 'timber-salt-bloom' || sameSiteAsCamera(frame.camera, effect.root.position, id === 'moon-glitter' ? moonViewRange : nearEffectRange)
      effect.root.setEnabled(active && visible)
      if (!effect.root.isEnabled()) continue
      const lighting = id === 'road-retroreflector'
        ? { ...frame, lamp: selected ? demonstrationLamp(origin) : activeHeadlamp(signals.snapshot) }
        : frame
      effect.pose(lighting, response, detail)
    }
  }
}

function studyDetail(id: StudyId, frame: EffectFrame, signals: WorldSignals, origin: Place, selected: boolean) {
  switch (id) {
    case 'seabed-caustics': return Math.max(waterLevel, signals.tideLevel)
    case 'streetlamp-droplets': return selected ? 1 : nightLighting(frame.weather.hour)
    case 'water-rain-rings': return Number(signals.quality === 'low')
    case 'timber-salt-bloom': return waterLevel + look.salt.tideSway * Math.sin(frame.time * look.salt.tideRate + origin.x)
    default: return 0
  }
}

function studyIsPlaced(id: StudyId, includeCottage: boolean, selected: boolean, { snapshot }: WorldSignals) {
  if (id === 'window-parallax') return includeCottage
  if (id === 'cooling-embers') return selected || (snapshot !== undefined && snapshot.mission !== 'delivery')
  return true
}
