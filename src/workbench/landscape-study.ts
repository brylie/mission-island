import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { previewYard } from './yard-preview'
import { previewFigure } from './figure-preview'
import { previewReturn } from './return-preview'
import { previewUnderfoot } from './underfoot-preview'
import { previewDesk } from './post-preview'
import { previewWindfish } from './windfish-preview'
import { previewCamp } from './fold-preview'
import { previewMill } from './mill-preview'
import { previewRunners, previewRunnerLabel } from './wind-runner-preview'
import { previewPasture, followFlock } from './pasture-preview'
import { previewOrgan } from './organ-preview'
import { previewCrossing } from './bay-preview'
import { previewLetter } from './penny-preview'
import { previewShelf } from './shelf-preview'
import { previewCourt } from './free-play'
import { quietPier } from '../simulation/pier-gulls'
import { shorebirds } from '../simulation/oystercatchers'
import { landscapeSound, listeningActions } from './listen-landscape'
import { almanacLength, moonName } from '../lantern-moon'
import { landscapeControls } from '../assets/recipes/workbench-landscape-views'
import { studioCamera } from '../assets/recipes/workbench-stage'
import { previewWoodland } from './woodland-study'
import { previewField } from './wildlife-preview'
import { previewDriftwood } from './driftwood-preview'
import { landscapeDuration } from '../playtest-link'
import { createJuniperHabitat } from '../juniper-habitat'
import { poseFloating } from '../assets/waterfront'
import { createIslandWorld } from '../island-world'
import { walks } from '../assets/geometry/curiosity'
import { falls, tidePool } from '../terrain'
import { dryMarketRainAge, marketRunoffPreview } from '../market-runoff'
import { createStreamView } from '../stream-view'
import { draftFeatures } from './site-drafts'
import { range, type Entry } from './subject'

const halves = 2
const marketAgeStepSeconds = 0.1
const buoyPhaseStride = 1.67
const tideReadoutRadius = 27
const railReadoutRadius = 12
const railFacing = 0.81
const percentScale = 100

function firstLabel(title: string | undefined, ...samples: ({ label: string } | undefined)[]) {
  return title ?? samples.find(Boolean)?.label
}

export const landscapeStudy: Entry = {
  id: 'landscape',
  name: 'Landscape Workbench',
  group: 'Island',
  source: 'src/island-world.ts',
  description: 'Focus on map coordinates in metres, orbit and pan, and inspect scenery under different skies.',
  readout: 'Island observations',
  landscape: true,
  duration: landscapeDuration,
  angle: -Math.PI / halves,
  actions: listeningActions,
  controls: [
    { type: 'number', key: 'x', label: 'Focus X (m)', value: falls.x, ...landscapeControls.coordinateLimits },
    { type: 'number', key: 'z', label: 'Focus Z (m)', value: falls.z, ...landscapeControls.coordinateLimits },
    { type: 'number', key: 'focusHeight', label: 'Focus above ground (m)', value: studioCamera.landscapeFocusHeight, ...landscapeControls.focusLimits },
    range('islandNight', 'Night of the almanac', 1, 1, almanacLength, 1),
    range('hour', 'Island hour', ...landscapeControls.hour),
    range('rain', 'Rain intensity', ...landscapeControls.rain),
    range('marketRainAge', 'Market · seconds since rain stopped', dryMarketRainAge, 0, dryMarketRainAge, marketAgeStepSeconds),
    { type: 'checkbox', key: 'survey', label: 'Replay a survey visit at the focus', value: false },
    { type: 'checkbox', key: 'sunShafts', label: 'Volumetric sunlight', value: true },
    { type: 'checkbox', key: 'windRise', label: 'Raise from time zero with both drums full', value: false },
    { type: 'checkbox', key: 'schoolSail', label: 'Set the school sail on the harbour skiff', value: false },
    range('blueLoop', 'Wind fish · blue loop (%)', ...landscapeControls.drum),
    range('goldFloat', 'Wind fish · gold float (%)', ...landscapeControls.drum),
    range('shaftIntensity', 'Sun shaft intensity (%)', ...landscapeControls.shaftIntensity),
  ],
  create(meshes, _values, _reportError, observe) {
    const hear = landscapeSound(meshes.scene)
    const preview = previewWoodland()
    const sample = previewField()
    const school = previewDriftwood()
    const offshore = previewShelf()
    const court = previewCourt()
    const post = previewLetter()
    const counter = previewDesk()
    const spring = previewMill()
    const pastureView = previewPasture()
    const organ = previewOrgan()
    const scar = _values.revisit ? previewReturn(meshes) : () => undefined
    const walk = _values.underfoot ? previewUnderfoot(meshes) : undefined
    const world = createIslandWorld(meshes, { features: draftFeatures() })
    const figure = previewFigure(meshes, world.contact)
    // Highwood's streams as a steady storm at the rain slider's share of a cloudburst.
    const showStreams = createStreamView(meshes.scene)
    let habitat = createJuniperHabitat()
    let trackedFerry = false, trackedBird = false
    let previousSky = ''
    return ({ time, delta, rate, camera, track, light, rain, seek }, settings) => {
      poseFloating(world.boat, time)
      world.buoys.forEach((buoy, index) => void poseFloating(buoy, time, index * buoyPhaseStride))
      const weather = { hour: Number(settings.hour), rain }
      const under = walk?.(time, settings)
      const start = Number(settings.clockStart ?? 0)
      const clock = start + time
      const { field, survey, pasture, farmTime, threats, pier, hollow } = visit()
      function visit() {
        const field = settings.survey ? sample({ x: Number(settings.x), z: Number(settings.z) }, start, rain, time) : undefined
        const survey = field && {
          walkers: field.players,
          frogs: field.frogs,
          shore: shorebirds(field.players[0], clock, weather.hour, field.players),
        }
        const pasture = field?.greenLife.pasture ?? pastureView(time, settings, weather)
        const farmTime = field?.islandTime ?? time
        const threats = survey?.walkers.filter((p) => p.grounded) ?? under?.walkers ?? []
        const pier = field?.pier ?? quietPier(clock, weather)
        const sky = weather.hour + '/' + rain
        if (previousSky !== sky) habitat = createJuniperHabitat()
        previousSky = sky
        const hollow = field?.juniper ?? habitat(time, weather, [])
        return { field, survey, pasture, farmTime, threats, pier, hollow }
      }
      const mill = spring(time, settings, weather)
      const desk = counter(time, settings, weather)
      const wood = birdStudy()
      function birdStudy() {
        return settings.policy ? preview(time, settings) : mill ?? desk
      }
      const bird = wood?.frame.animals.find((a) => a.species === settings.watchBird)
      let focus: { x: number, y: number, z: number } | undefined = bird
      const onVisitorPose = bird
        ? (id: string, at: NonNullable<typeof focus>) => {
            if (id === bird.id) focus = at
          }
        : undefined
      const recovery = scar(settings)
      const frame = { survey, windStudy: previewRunners(clock), schoolSail: Boolean(settings.schoolSail), windfish: previewWindfish(settings, clock, time), camp: previewCamp(settings), recovery, onVisitorPose, mill, pasture, farmTime, time: clock, pier, delta: delta * rate, seek, weather, camera, threats, steps: under?.steps, floorSeed: under?.floorSeed, floorQuality: under?.quality }
      world.juniper(hollow, time)
      showStreams({ rain }, time, light, rain)
      const runoff = marketRunoffPreview(rain, Number(settings.marketRainAge ?? dryMarketRainAge))
      const match = settings.pitch ? court(time, settings) : undefined
      const shelf = settings.shelf ? offshore(time, settings) : undefined
      const letter = settings.penny ? post(time, settings, rain) : undefined
      const song = settings.musicBox ? organ(time, settings) : undefined
      const { welcome, packet } = previewCrossing(time, settings, world.ferry.update)
      const placed = figure(settings, { time, clock, delta, seek, weather, camera })
      const landing = packet?.state ?? welcome?.state
      const { garden, label: arrangement, life: layout, home, painted } = previewYard(settings)
      function groups() {
        if (field) return { driftwood: field.driftwood, woodland: field.forest }
        return { driftwood: shelf ? shelf.group : school(time, camera), woodland: wood?.frame }
      }
      const tide = world.updateEnvironment(frame, light, true, runoff, { figures: placed?.figures, layout, song: song?.sample, letter, welcome: landing, ...groups(), book: desk?.book, play: match?.game, observeAnimals: (visible) => hear(delta, weather, { ...visible, seek, survey, windStudy: frame.windStudy, windfish: frame.windfish, schoolSail: frame.schoolSail, camp: frame.camp, mill, pier: frame.pier, flightTime: clock, pasture, garden, home, painted, farmTime }, match?.game, letter, landing, song?.sample) })
      const sampleNote = field ? 'Survey replay · ' + time.toFixed(1) + ' s since arrival' : firstLabel(placed?.label || arrangement, packet, recovery, under)
      // Each focussed study can own the framing and the readout.
      describe()
      function followBird() {
        if (!wood) return
        if (focus) track?.(focus, false, focus.y)
        else if (trackedBird) track?.({ x: Number(settings.x), z: Number(settings.z) }, true)
        trackedBird = Boolean(bird)
      }
      // A survey camera can stand on the headland looking out to sea.
      // Keep the repair instructions with the stage when it is in view.
      function facingBirds() {
        const dx = walks.birds.x - camera.x, dz = walks.birds.z - camera.z
        const reach = Math.hypot(dx, dz)
        if (reach > railReadoutRadius) return false
        const gaze = meshes.scene.activeCamera?.getDirection(Vector3.Forward())
        return gaze && dx * gaze.x + dz * gaze.z > railFacing * reach * Math.hypot(gaze.x, gaze.z)
      }
      function describe() {
        followBird()
        if (settings.pastureBell) {
          const { at, label } = followFlock(settings, pasture)
          track?.(at, true)
          return observe(label)
        }
        if (sampleNote) return observe(sampleNote)
        if (song) {
          track?.(settings.followOrgan ? song.centre : { x: Number(settings.x), z: Number(settings.z) }, true)
          return observe(song.label)
        }
        if (welcome) {
          if (settings.followKestrel) track?.(welcome.vessel)
          else if (trackedFerry) track?.({ x: Number(settings.x), z: Number(settings.z) })
          trackedFerry = Boolean(settings.followKestrel)
          return observe(welcome.label)
        }
        if (letter) {
          if (settings.followLetter) track?.(letter.centre)
          return observe(letter.label)
        }
        if (shelf) {
          if (settings.followFish && shelf.centre) track?.(shelf.centre)
          return observe(shelf.label)
        }
        if (match) return observe(match.label)
        if (facingBirds()) return observe(previewRunnerLabel(clock))
        observe(wood
          ? wood.reason
          : [tidePool, walks.arch].some((p) => Math.hypot(camera.x - p.x, camera.z - p.z) < tideReadoutRadius)
              ? `${tide.phase} · ${Math.round(tide.fraction * percentScale)}% of cycle`
              : moonName(Number(settings.islandNight ?? 1) - 1))
      }
    }
  },
}
