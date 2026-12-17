import { Engine } from '@babylonjs/core/Engines/engine'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import { createCrew, poseCrew, poseSwimming } from '../assets/crew'
import { longAcreGardenPlacement } from '../worlds/saltwind/layout/scenery'
import * as view from './view-settings'
import { createInspectionCameras } from './inspection-cameras'
import { createAtmosphere } from '../island-atmosphere'
import { createIslandLighting, createMeshFactory } from '../island-meshes'
import { clearCameraDistance, placeWalker, ScenerySolids, walkSaltwind } from './walking'
import { villageWalks } from './footways'
import { displayCrewBank } from './crew-bank'
import { brinewickRainRoof } from './brinewick-market-art'
import { createOreHauling } from './ore-hauling'
import { createHoneyDelivery } from './honey-delivery'
import { saltwindLiveWeather, saltwindRainAt, saltwindWeather } from './weather'
import { createLandscape } from './landscape'
import { createWorldLabels } from './world-labels'
import { createChart } from './map'
import { routes, sampleRoute } from './routes'
import { createScenery } from './scenery'
import { arrival, discoveryWalks, islandName, landmarks, sites, waterfront, waterBounds } from './sites'
import type { MapPoint } from './sites'
import { dryLandKm2, groundHeight, waterHeight } from './terrain'
import { createSaltwindEffects } from './place-effects'
import { tour } from './tour'
import { bindPlaytestCopy, readSaltwindView, saltwindLink } from '../playtest-link'
import './style.css'

const half = 0.5
function daylightAt(point: MapPoint & { y: number }) {
  const roof = brinewickRainRoof
  const sheltered = point.y < roof.y && Math.abs(point.x - roof.x) < roof.width * half && Math.abs(point.z - roof.z) < roof.depth * half
  return sheltered ? 0 : 1
}

function start() {
  const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  document.title = `${islandName} · Mission Island`
  const canvas = get<HTMLCanvasElement>('island')
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true })
  const scene = new Scene(engine)
  scene.clearColor.set(view.skyRed, view.skyGreen, view.skyBlue, 1)
  scene.fogColor.set(view.skyRed, view.skyGreen, view.skyBlue)
  scene.fogMode = Scene.FOGMODE_LINEAR
  const lighting = createIslandLighting(scene)
  const atmosphere = createAtmosphere(scene, lighting.sky, lighting.sunlight, lighting.shadows, view.atmosphereFarRange, brinewickRainRoof)
  lighting.sunlight.shadowMaxZ = view.shadowFarPlane
  lighting.sunlight.shadowOrthoScale = view.shadowFrustumPadding
  lighting.shadows.getShadowMap()?.resetRefreshCounter()
  const meshes = createMeshFactory(scene, lighting.shadows, atmosphere.daylight)
  const crew = createCrew(meshes, 0)
  const solids = new ScenerySolids()
  const updateWater = createLandscape(meshes, solids)
  const updateScenery = createScenery(meshes, solids, 'hauler')
  const updateEffects = createSaltwindEffects(meshes, solids)
  const { follow, overview } = createInspectionCameras(scene)
  scene.activeCamera = follow

  const atlas = get<HTMLDialogElement>('atlas')
  const select = get<HTMLSelectElement>('site')
  const climate = get<HTMLSelectElement>('survey-weather')
  const drawMini = createChart(get<HTMLCanvasElement>('mini'), false)
  const drawMap = createChart(get<HTMLCanvasElement>('map'), true)
  const boot = get('boot'), journey = get('journey'), coordinates = get('coordinates')
  const discoveries = get('discoveries'), stage = get('stage-label'), place = get('place'), direction = get('direction')
  const tourButton = get<HTMLButtonElement>('tour'), overviewButton = get<HTMLButtonElement>('overview')
  const labels = get('world-labels'), performanceLabel = get('performance')
  displayCrewBank(get('crew-bank'))
  const showPerformance = new URLSearchParams(location.search).has('perf')
  const area = dryLandKm2().toFixed(view.areaDecimalPlaces)
  get('map-scale').textContent = `${area} km² of dry land · North is +Z · 1 unit = 1 metre`
  const known = new Set<string>(['ferry'])
  const keys = new Set<string>()
  const shared = readSaltwindView(new URLSearchParams(location.search))
  const resume = get<HTMLButtonElement>('resume-preview')
  let frozen = Boolean(shared), speed = shared?.speed ?? 0, inspectedSite = ''
  let fixedEye = shared?.eye
  function resumePreview() {
    fixedEye = undefined
    frozen = false
    resume.hidden = true
  }
  resume.addEventListener('click', resumePreview)
  const point = placeWalker(arrival)
  let yaw = 0, orbit = 0, pitch = view.walkingOrbitPitch, arm = view.walkingOrbitArm, cycle = 0, sceneTime = 0, lastDraw = -1
  let broad = false, stop = 0, playing = false, leg = 0, progress = 0, drag: PointerEvent | undefined
  let jump = false, snapCamera = true
  const honey = createHoneyDelivery(meshes, crew, () => {
    resumePreview()
    canvas.focus()
  })
  const freight = createOreHauling(meshes, solids, point, (driving, heading) => {
    resumePreview()
    stopTour()
    jump = false
    keys.clear()
    yaw = orbit = heading
    arm = driving ? view.drivingOrbitArm : view.walkingOrbitArm
    snapCamera = true
    journey.classList.toggle('in-cab', driving)
    for (const id of ['reset', 'inspect', 'tour']) get<HTMLButtonElement>(id).disabled = driving
    get('walk-keys').hidden = driving
    get('haul-keys').hidden = !driving
    canvas.focus()
  })
  const updateLabels = createWorldLabels(scene, canvas, labels, known)
  const stopLabels = tour.map(({ short }) => {
    const label = document.createElement('span')
    label.textContent = short
    get('stops').append(label)
    return label
  })
  for (const landmark of landmarks) if (!landmark.discoverable) select.add(new Option(landmark.name, landmark.id))
  select.value = 'ferry'

  function syncTour() {
    inspectedSite = ''
    place.textContent = tour[stop].name
    direction.textContent = playing ? `Following the road to ${tour[stop + 1].name}. Walk at any time to take over.` : tour[stop].detail
    stage.textContent = playing ? 'Guided tour' : 'Development preview'
    tourButton.textContent = playing ? 'Pause tour' : stop === 0 && !leg && !progress ? 'Start tour' : stop === tour.length - 1 ? 'Restart tour' : 'Continue tour'
    tourButton.title = playing
      ? 'Pause at this point on the route'
      : stop === tour.length - 1
        ? 'Return to the ferry and start again'
        : 'Follow the route from the last tour position'
    stopLabels.forEach((label, i) => void (i === stop ? label.setAttribute('aria-current', 'step') : label.removeAttribute('aria-current')))
  }

  function setPoint(at: MapPoint, heading: number) {
    Object.assign(point, placeWalker(at))
    jump = false
    snapCamera = true
    yaw = orbit = heading
    lastDraw = -1
  }

  function setOverview(value: boolean) {
    broad = value
    overviewButton.setAttribute('aria-pressed', String(value))
    scene.activeCamera = value ? overview : follow
    scene.fogStart = value ? view.overviewFogStart : view.walkingFogStart
    scene.fogEnd = value ? view.overviewFogEnd : view.walkingFogEnd
    scene.shadowsEnabled = !value
    lastDraw = -1
  }

  function reset() {
    resumePreview()
    setPoint(arrival, 0)
    arm = view.walkingOrbitArm
    pitch = view.walkingOrbitPitch
    stop = leg = progress = 0
    playing = false
    setOverview(false)
    syncTour()
    canvas.focus()
  }

  function stopTour() {
    if (!playing) return
    playing = false
    syncTour()
  }

  function syncMap() {
    const landmark = landmarks.find(({ id }) => id === select.value) ?? landmarks[0]
    const site = sites.find(({ id }) => id === landmark.id)
    get('site-info').textContent = `${Math.round(landmark.x)} m X · ${Math.round(landmark.z)} m Z${site ? ` · ${site.width} × ${site.depth} m reserve. ${site.assets}.` : ''}`
    drawMap(point, known, landmark.id, freight.target())
  }
  function openMap() {
    if (atlas.open) return
    keys.clear()
    jump = false
    stopTour()
    atlas.showModal()
    syncMap()
  }

  get('atlas-button').addEventListener('click', openMap)
  get('mini-button').addEventListener('click', openMap)
  get('atlas-close').addEventListener('click', () => atlas.close())
  overviewButton.addEventListener('click', () => setOverview(!broad))
  get('reset').addEventListener('click', reset)
  select.addEventListener('change', syncMap)
  get('inspect').addEventListener('click', () => {
    const landmark = landmarks.find(({ id }) => id === select.value)
    if (!landmark) return
    resumePreview()
    const site = sites.find(({ id }) => id === landmark.id)
    const walk = villageWalks.find(({ name }) => name === landmark.id)
    const trail = discoveryWalks.find((route) => route.id === landmark.id)
    const target = trail?.path[0] ?? walk?.points.at(-1) ?? site?.access ?? landmark
    const nearest = routes.flatMap(({ samples }) => samples).reduce((best, p) =>
      Math.hypot(p.x - target.x, p.z - target.z) < Math.hypot(best.x - target.x, best.z - target.z) ? p : best)
    const approach = landmark.id === 'ferry' ? arrival : landmark.id === 'apiary' ? longAcreGardenPlacement.inspectionApproach : nearest
    const sight = walk?.points[0] ?? (landmark.id === 'rescue' ? waterfront.skiffLaunch : landmark)
    const dx = sight.x - approach.x, dz = sight.z - approach.z
    setPoint(approach, Math.hypot(dx, dz) < 1 ? nearest.yaw : Math.atan2(dx, dz))
    arm = landmark.id === 'airport' || landmark.id === 'mine' || landmark.id === 'falls' ? view.majorLandmarkArm : view.standardLandmarkArm
    pitch = view.landmarkOrbitPitch
    stopTour()
    setOverview(false)
    showSite(landmark.id)
    atlas.close()
    canvas.focus()
  })
  tourButton.addEventListener('click', () => {
    resumePreview()
    if (playing) {
      stopTour()
      return
    }
    // Walking and site inspection leave the route cursor intact. Continue returns to that cursor.
    if (stop === tour.length - 1) reset()
    playing = true
    setOverview(false)
    syncTour()
    canvas.focus()
  })
  window.addEventListener('keydown', (event) => {
    if (atlas.open || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement || event.target instanceof HTMLInputElement) return
    const key = event.key.toLowerCase()
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(key)) {
      event.preventDefault()
      resumePreview()
      keys.add(key)
    }
    if (key === ' ' && (event.target === canvas || event.target === document.body)) {
      event.preventDefault()
      if (freight.driving) keys.add(key)
      else if (!event.repeat) {
        resumePreview()
        stopTour()
        jump = true
      }
    }
    if (key === 'f' && !event.repeat) freight.toggleSeat()
    if (key === 'e' && !event.repeat && !freight.interact()) honey.interact()
    if (key === 'c' && !event.repeat) setOverview(!broad)
    if (key === 'm' && !event.repeat) openMap()
  })
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase())
  })
  window.addEventListener('blur', () => {
    keys.clear()
    jump = false
  })
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return
    canvas.setPointerCapture(event.pointerId)
    drag = event
  })
  canvas.addEventListener('pointermove', (event) => {
    if (!drag || drag.pointerId !== event.pointerId || broad) return
    fixedEye = undefined
    orbit -= (event.clientX - drag.clientX) * view.yawDragSensitivity
    pitch = Math.max(view.minimumOrbitPitch, Math.min(view.maximumOrbitPitch, pitch + (event.clientY - drag.clientY) * view.pitchDragSensitivity))
    drag = event
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = undefined
  })
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault()
    fixedEye = undefined
    arm = Math.max(view.minimumOrbitArm, Math.min(view.maximumOrbitArm, arm + event.deltaY * view.wheelZoomSensitivity))
  }, { passive: false })

  function walk(dt: number) {
    if (freight.driving) {
      const pose = freight.drive(keys, dt)
      yaw = pose.heading
      if (!drag && Math.abs(pose.speed) > view.steeringFollowMinSpeed) orbit += Math.atan2(Math.sin(yaw - orbit), Math.cos(yaw - orbit)) * Math.min(1, dt * view.yawFollowRate)
      return 0
    }
    const side = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'))
    const forward = Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown'))
    if (side || forward) stopTour()
    if (playing) return 0
    const angle = orbit + Math.atan2(side, forward)
    const pace = point.swimming ? view.swimPace : (keys.has('shift') ? view.sprintPace : view.walkPace) * (point.y < waterHeight(point.x, point.z) ? view.wadePaceFactor : 1)
    const speed = side || forward ? pace : 0
    if (speed) yaw = angle
    const moved = walkSaltwind(point, solids, Math.sin(angle) * speed, Math.cos(angle) * speed, jump, dt)
    jump = false
    return moved
  }

  function advance(dt: number) {
    const segment = tour[stop + 1].legs[leg]
    const speed = stop === 0 ? view.firstTourPace : view.tourPace
    const direction = Math.sign(segment.to - segment.from)
    progress = Math.min(progress + dt * speed, Math.abs(segment.to - segment.from))
    const p = sampleRoute(segment.route, segment.from + progress * direction)
    const heading = p.yaw + (direction < 0 ? Math.PI : 0)
    Object.assign(point, placeWalker(p))
    yaw = heading
    orbit += Math.atan2(Math.sin(heading - orbit), Math.cos(heading - orbit)) * Math.min(1, dt * view.yawFollowRate)
    if (progress < Math.abs(segment.to - segment.from)) return
    progress = 0
    leg++
    if (leg === tour[stop + 1].legs.length) {
      stop++
      leg = 0
      playing = false
      syncTour()
    }
  }

  const cameraGoal = Vector3.Zero(), subject = Vector3.Zero()
  function updateCamera(dt: number) {
    if (broad) return
    const distance = playing ? view.tourCameraArm : arm, angle = playing ? view.tourCameraPitch : pitch
    const trailing = Math.cos(angle) * distance
    subject.set(point.x, point.y + (playing ? view.tourSubjectHeight : view.walkingSubjectHeight), point.z)
    if (fixedEye) {
      follow.position.copyFromFloats(fixedEye[0], fixedEye[1], fixedEye[2])
      follow.setTarget(subject)
      return
    }
    const x = point.x - Math.sin(orbit) * trailing, z = point.z - Math.cos(orbit) * trailing
    const y = Math.max(point.y + view.cameraArmBaseRise + Math.sin(angle) * distance, groundHeight(x, z) + view.cameraGroundClearance)
    cameraGoal.set(x, y, z)
    for (let i = view.initialSightSample; i <= view.sightSampleCount; i++) {
      const t = i / view.sightSampleCount
      const px = subject.x + t * (x - subject.x), pz = subject.z + t * (z - subject.z)
      const obstruction = groundHeight(px, pz)
      if (obstruction + view.sightObstructionGap > subject.y + t * (cameraGoal.y - subject.y)) cameraGoal.y = subject.y + (obstruction - subject.y + view.sightObstructionGap) / t
    }
    if (!playing) {
      const fraction = clearCameraDistance(point, solids, x - point.x, cameraGoal.y - subject.y, z - point.z)
      Vector3.LerpToRef(subject, cameraGoal, fraction, cameraGoal)
    }
    if (snapCamera || Vector3.DistanceSquared(cameraGoal, subject) < Vector3.DistanceSquared(follow.position, subject)) {
      follow.position.copyFrom(cameraGoal)
      snapCamera = false
    }
    else Vector3.LerpToRef(follow.position, cameraGoal, 1 - Math.exp(-dt * (playing ? view.tourCameraBlendRate : view.walkingCameraBlendRate)), follow.position)
    follow.setTarget(subject)
  }

  function resize() {
    engine.resize()
    const aspect = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight())
    const half = Math.max(view.overviewMinimumHalfWidth, (waterBounds.maxX - waterBounds.minX) / (view.overviewDiameterFactor * aspect) - view.overviewWaterInset)
    overview.orthoTop = half
    overview.orthoBottom = -half
    overview.orthoLeft = -half * aspect
    overview.orthoRight = half * aspect
  }
  new ResizeObserver(resize).observe(canvas)
  resize()
  setOverview(false)
  syncTour()
  function showSite(id: string) {
    const landmark = landmarks.find((pin) => pin.id === id)
    if (!landmark) return
    inspectedSite = id
    if (![...select.options].some((option) => option.value === id)) select.add(new Option(landmark.name, id))
    known.add(id)
    select.value = id
    place.textContent = landmark.name
    stage.textContent = 'Site inspection'
    direction.textContent = discoveryWalks.find((walk) => walk.id === id)?.detail ?? sites.find((site) => site.id === id)?.assets ?? 'Walk from the access point to survey the landmark.'
  }
  if (shared) {
    Object.assign(point, shared.point)
    yaw = shared.yaw
    orbit = shared.orbit
    pitch = shared.pitch
    arm = shared.arm
    cycle = shared.cycle
    sceneTime = shared.time
    climate.value = shared.weather
    stop = Math.min(shared.tour.stop, tour.length - 1)
    const segment = tour[stop + 1]?.legs[shared.tour.leg]
    if (segment) {
      leg = shared.tour.leg
      progress = Math.min(shared.tour.progress, Math.abs(segment.to - segment.from))
      playing = shared.tour.playing
    }
    syncTour()
    updateCamera(1)
    setOverview(shared.overview)
    showSite(shared.site)
    resume.hidden = false
  }
  bindPlaytestCopy(() => saltwindLink(location.href, { point, yaw, orbit, pitch, arm, cycle, speed, time: sceneTime, eye: follow.position.asArray(), tour: { stop, leg, progress, playing }, weather: climate.value, overview: broad, site: inspectedSite }))
  updateCamera(1)
  function poseWalkingCrew(walking: number, dt: number) {
    if (point.swimming) poseSwimming(crew, sceneTime, Math.min(1, walking / view.swimPace))
    else poseCrew(crew, cycle, walking ? Math.min(view.maxStride, walking * view.stridePerPace) : 0, !point.grounded, honey.carrying() ? 'tool' : undefined, 0, frozen ? 1 : Math.min(1, dt * view.crewPoseResponse))
  }
  function discoverLandmarks() {
    for (const pin of landmarks) if (!known.has(pin.id) && Math.hypot(point.x - pin.x, point.z - pin.z) <= pin.radius) {
      known.add(pin.id)
      if (pin.discoverable) {
        if (playing || freight.driving) select.add(new Option(pin.name, pin.id))
        else {
          showSite(pin.id)
          stage.textContent = 'Discovered on foot'
        }
      }
    }
  }
  engine.runRenderLoop(() => {
    const dt = Math.min(view.maxFrameSeconds, engine.getDeltaTime() / view.millisecondsPerSecond)
    const simulationDelta = frozen ? 0 : dt
    sceneTime += simulationDelta
    if (!frozen) speed = atlas.open ? 0 : walk(dt)
    const walking = speed
    if (playing && !frozen) advance(dt)
    cycle += simulationDelta * walking / view.walkCycleMetres
    crew.root.setEnabled(!broad && !playing && !freight.driving)
    crew.root.position.set(point.x, point.y + (point.swimming ? view.swimBobHeight * Math.sin(sceneTime * Math.PI * view.swimBobRate) : view.standingLift), point.z)
    crew.root.rotation.x = 0
    crew.root.rotation.y = yaw
    crew.blink(sceneTime, 0, daylightAt(point))
    poseWalkingCrew(walking, dt)
    honey.update(point, !broad && !playing && !freight.driving)
    freight.update(freight.driving || (!playing && !broad && !honey.carrying() && !frozen))
    discoverLandmarks()
    updateCamera(dt)
    const camera = scene.activeCamera ?? follow
    const weather = saltwindWeather(climate.value, sceneTime)
    const light = atmosphere.update(sceneTime, weather, camera.position, !broad, { fogScale: view.fogScale })
    const threats = point.y < waterHeight(point.x, point.z) - view.fishThreatDepth ? [point] : []
    const frame = { time: sceneTime, delta: simulationDelta, weather, camera: camera.position, threats, weatherAt: climate.value === 'live' ? saltwindLiveWeather : undefined }
    updateScenery(frame, broad, climate.value === 'live' ? saltwindRainAt : undefined)
    updateEffects(frame, point, broad, frozen)
    updateWater(sceneTime, light)
    scene.render()
    updateLabels(point, broad)
    if (sceneTime - lastDraw > view.chartRefreshSeconds) {
      lastDraw = sceneTime
      const edge = point.swimming ? ' · Swimming' : point.y < waterHeight(point.x, point.z) ? ' · Wading' : ''
      coordinates.textContent = `X ${Math.round(point.x)} · Z ${Math.round(point.z)} · ${point.y.toFixed(1)} m${edge}`
      discoveries.textContent = `${known.size}/${landmarks.length} found`
      drawMini(point, known, undefined, freight.target())
      if (showPerformance) performanceLabel.textContent = `${Math.round(engine.getFps())} FPS`
    }
    if (!boot.hidden && scene.isReady()) {
      performance.mark('saltwind-ready')
      boot.hidden = true
      journey.hidden = get('mini-button').hidden = get('readout').hidden = false
      performanceLabel.hidden = !showPerformance
    }
  })
}

try {
  start()
}
catch (error) {
  document.getElementById('boot-message')!.textContent = 'The preview could not start. Reload with WebGL enabled.'
  console.error(error)
}
