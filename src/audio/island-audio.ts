import { millFloor } from '../lantern-water.ts'
import { countryside } from '../assets/audio/countryside.ts'
import { countrysidePlayer, roofShare } from './countryside-player.ts'
import { afterDark } from './night-voices.ts'
import { alderMarsh } from '../worlds/starter/layout/wildlife.ts'
import { hearRidge } from './ridge-song.ts'
import { hearSail } from './westfell.ts'
import { hearSpring } from './spring.ts'
import { hearFarm } from './farmyard.ts'
import { hearPasture } from './pasture.ts'
import { motionTime, calendarRate } from '../weather.ts'
import { onCabin } from '../boat-loft.ts'
import { loft } from '../assets/geometry/boat-loft.ts'
import { songFrame } from '../goldfinch.ts'
import { roadSong, musicSpace, whistleCue, whistleHeight, whistleLevel, whistleRange } from './road-song.ts'
import { gardenSounds } from './garden.ts'
import { hearSchoolBell, schoolBellCue } from './school-bell.ts'
import { baySounds, harbourMix } from './bay-bells.ts'
import { createFerryMusic, ferryCue, hearPianoKey } from './ferry-tune.ts'
import { distance } from '../world.ts'
import { groundHeight } from '../terrain.ts'
import { starterResidentSites } from '../worlds/starter/layout/sites.ts'
import type { Player, ServerMessage, Snapshot, Weather } from '../protocol.ts'
import { hearDrum } from './drum.ts'
import { hearCove } from './cove.ts'
import { createAudioEngine, type Point3 } from './engine.ts'
import { createImpactInbox } from './impact-inbox.ts'
import { footstepRecipe } from '../assets/audio/footsteps.ts'
import type { SoundSettings } from './mix.ts'
import { crateCue, footstepCue, swellCue, type Rendered } from './recipes.ts'
import { footGround } from './surface.ts'
import type { FootSurface } from './footstep-recipes.ts'
import { createSurfPlayer, swellSeed, swellVariants } from './surf-player.ts'
import type { Tracks } from './rolling-sound.ts'
import { roadAudio, type MotorPositions } from './road-audio.ts'
import { createWindPlayer } from './wind-player.ts'
import { windCue } from './wind-recipes.ts'
import { createFoliageContacts, rustleAt } from './foliage-contact.ts'
import { foliageCue, type FoliageKind } from './foliage-recipes.ts'
import { createBirdCalls } from './bird-calls.ts'
import { deskSounds } from './desk-sounds.ts'
import { birdCue } from './bird-recipes.ts'
import type { UnderstoryPlant } from '../island-wildlife.ts'
import { motorCue } from './motor-recipes.ts'
import { flatbedEngineDrive } from '../assets/audio/flatbed-engine.ts'
import { surfVoices } from './shore.ts'

const softFootstepStrength = 0.15
const mediumFootstepStrength = 0.5
const firmFootstepStrength = 0.85
const { clear: clearWeatherSurfStrength, gain: rainSurfStrengthGain } = countryside.preview
const footfallEmitterLiftMetres = 0.1
const localFootstepGain = 0.7

type CrateImpactNotice = Extract<ServerMessage, { type: 'crate-impact' }>

// What the renderer hands the mix each frame. Time is the smoothed island clock the visible effects use,
// so wind and wildlife sounds stay in step with what players see.
type AudioFrame = {
  pier?: Snapshot['pier']
  actor?: Point3
  listener: Point3
  forward: Point3
  weather: Weather
  time: number
  weatherAt?: (time: number) => Weather
  delta: number
  state?: Snapshot
  tracks?: Tracks
  motors?: MotorPositions
}

const variants = 4
const foliageKinds: FoliageKind[] = ['fern', 'rushes', 'marram', 'trunk']
const footSurfaces: FootSurface[] = ['gravel', 'sand', 'boards', 'pavement', 'grass', 'litter', 'shallows', 'fallback']
// Rain at which footsteps start to sound soaked; damp variants are rendered ahead only in rain.
const dampWarmRain = 0.3
// Walking pace in metres per second, where footsteps reach full strength.
const brisk = 12
// One level inside each strength tier, used to render every variant ahead of need.
const tierLevels = [softFootstepStrength, mediumFootstepStrength, firmFootstepStrength]

const surfStrength = (rain: number) => clearWeatherSurfStrength + Math.min(1, Math.max(0, rain)) * rainSurfStrengthGain

// Every footstep, crate and current surf variant, rendered in the background once audio starts,
// so no cue in play waits on a buffer.
function islandVariants(rain: number) {
  const cues: Rendered[] = [whistleCue(), schoolBellCue]
  for (const layer of ['low', 'high', 'leaves', 'needles'] as const) cues.push(windCue({ layer }, 1))
  for (const call of ['owl', 'pipe', 'kitten', 'ledge', 'slate', 'paper', 'kek', 'mew', 'flap', 'song', 'croak', 'bell', 'jay', 'bark'] as const) for (let seed = 0; seed < variants; seed++) cues.push(birdCue({ call }, seed))
  for (const layer of ['idle', 'load'] as const) cues.push(motorCue({ layer, roughness: flatbedEngineDrive.roughness }, 1))
  for (let voice = 0; voice < surfVoices; voice++) {
    for (let count = 0; count < swellVariants; count++) cues.push(swellCue({ strength: surfStrength(rain) }, swellSeed(count, voice)))
  }
  for (const strength of tierLevels) {
    for (const kind of foliageKinds) for (let seed = 0; seed < variants; seed++) cues.push(foliageCue({ kind, strength }, seed))
    for (let seed = 0; seed < variants; seed++) {
      for (const surface of footSurfaces) {
        cues.push(footstepCue({ surface, strength }, seed))
        if (rain >= dampWarmRain || surface === 'sand') cues.push(footstepCue({ surface, strength, damp: true }, seed))
      }
      for (const surface of ['ground', 'bed'] as const) cues.push(crateCue({ strength, surface }, seed))
    }
  }
  return cues
}

// Sound must never stop the game. A failing audio step is reported once and skipped, and the render
// loop that called it carries on.
function guardAudio() {
  let reported = false
  return <A extends unknown[]>(step: (...args: A) => void) => (...args: A) => {
    try {
      step(...args)
    }
    catch (error) {
      if (!reported) console.error('Island audio skipped a step', error)
      reported = true
    }
  }
}

// Juniper Island's client mix: owns the audio context, its gesture and visibility lifecycle,
// and turns host notices and local world state into cues.
export function createIslandAudio(target: Window = window, plants: readonly UnderstoryPlant[] = []) {
  const engine = createAudioEngine()
  const guarded = guardAudio()
  const inbox = createImpactInbox(() => performance.now())
  // A new host or checkpoint starts its farm sequence at one. Returning
  // to a hidden tab only quiets the inbox, keeping the run intact.
  let farmRun = 0
  let ear: Point3 | undefined
  let revision: number | undefined
  const steps = new Map<number, number>()
  const lastStep = new Map<number, number>()
  const surf = createSurfPlayer(engine)
  const fleet = roadAudio(engine)
  const wind = createWindPlayer(engine)
  const country = countrysidePlayer(engine)
  const birds = createBirdCalls(engine)
  let drum = hearDrum(engine)
  let cove = hearCove(engine)
  let neighbourhood = localCalls(engine)
  const foliage = createFoliageContacts(plants)
  let brushes = 0
  let rain = 0
  engine.onState((state) => {
    if (state === 'running') engine.warm(islandVariants(rain))
  })

  // Every pointer or key press is a chance to unlock audio; resume must happen inside the handler.
  const wake = () => void engine.resumeFromGesture()
  const visibility = () => {
    engine.setHidden(target.document.hidden)
    if (!target.document.hidden) inbox.reset()
  }
  target.addEventListener('pointerdown', wake, true)
  target.addEventListener('keydown', wake, true)
  target.document.addEventListener('visibilitychange', visibility)

  return {
    engine,
    // A reconnect or checkpoint restart begins a new listening run and silences what came before.
    resetRun() {
      farmRun++
      ear = undefined
      engine.stopAll()
      country.reset()
      drum = hearDrum(engine)
      cove = hearCove(engine)
      neighbourhood = localCalls(engine)
      lastStep.clear()
      inbox.reset()
    },
    snapshot(next: Snapshot) {
      const current = next.playtest?.revision
      if (current !== revision) {
        if (revision !== undefined) this.resetRun()
        revision = current
      }
    },
    hearNotice(message: ServerMessage) {
      if (message.type === 'welcome') this.resetRun()
      else if (message.type === 'crew-signal' && message.signal === 'whistle') this.whistle(message)
      else if (message.type === 'piano-key') this.piano(message)
      else if (message.type === 'crate-impact') this.impact(message)
      else if (message.type === 'farm-news') this.farm(message)
    },
    piano: guarded(({ room, note }: Extract<ServerMessage, { type: 'piano-key' }>) => hearPianoKey(engine, ear, room, note)),
    whistle: guarded(({ x, z }: { x: number, z: number }) => {
      if (ear && distance(ear, { x, z }) <= whistleRange && engine.state() === 'running') engine.play(whistleCue(), { position: { x, y: groundHeight({ x, z }) + whistleHeight, z }, gain: whistleLevel })
    }),
    farm: guarded(({ cause }: Extract<ServerMessage, { type: 'farm-news' }>) => {
      if (cause && inbox.accept('farm:' + farmRun + ':' + cause.serial, engine.state() === 'running')) hearFarm(engine, ear, cause)
    }),
    impact: guarded((notice: CrateImpactNotice) => {
      if (!inbox.accept(notice.id, engine.state() === 'running')) return
      const seed = Number.parseInt(notice.id.split(':').pop() ?? '0', 10) % variants
      engine.play(crateCue(notice, seed), { position: notice })
    }),
    // Called each frame with the feet that landed in the visible gait; speed sets how firmly they land.
    footsteps: guarded((footfalls: number, player: Player, point: Point3, speed: number, own: boolean, ferryOpen: boolean) => {
      const brush = engine.state() === 'running' ? foliage.step(player.id, point, speed, engine.now()) : null
      if (brush) engine.play(foliageCue(brush, ++brushes % variants), { position: rustleAt(brush, point), gain: own ? localFootstepGain : 1 })
      // Every sound lands on a real footfall, but a brisk gait is thinned so steps do not rattle.
      const now = engine.now()
      if (footfalls <= 0 || engine.state() !== 'running' || now - (lastStep.get(player.id) ?? -Infinity) < footstepRecipe.playback.minimumIntervalSeconds) return
      const ground = footGround(point, player, rain, ferryOpen)
      if (!ground) return
      lastStep.set(player.id, now)
      const count = (steps.get(player.id) ?? 0) + 1
      steps.set(player.id, count)
      country.foot(point, ground.surface, ground.damp, count % variants, own ? localFootstepGain : 1)
      if (ground.surface === 'boards' && millFloor(point)) return
      const cue = footstepCue({ ...ground, strength: Math.min(1, speed / brisk) }, count % variants)
      engine.play(cue, { position: { x: point.x, y: point.y + footfallEmitterLiftMetres, z: point.z }, gain: own ? localFootstepGain : 1 })
    }),
    // Per frame: the listener follows the camera, rain raises the surf, and each driver's motion drives that engine.
    frame: guarded(({ pier, actor, listener, forward, weather, weatherAt, time, delta, state, motors, tracks }: AudioFrame) => {
      ear = listener
      engine.setListener(listener, forward)
      cove(listener, state)
      const atSea = drum(listener, state?.greenLife?.windfish, state?.islandTime, state?.canvasUp, state?.skiff, state?.dayMinutes)
      rain = weather.rain
      const cover = roofShare(actor ?? listener)
      const { lee, birds: level } = harbourMix(listener, state, cover)
      surf.frame(listener, { strength: surfStrength(rain), spacing: 1, cover: Math.max(lee, atSea) }, delta)
      wind.frame(listener, time, rain, delta, { shelter: cover })
      country.frame(listener, time, delta, weather, state, actor)
      birds.frame(listener, time, weather, weatherAt, level * musicSpace(listener, songFrame(state)), pier ?? state?.pier, { walkers: state?.players })
      if (state) neighbourhood(listener, state, actor)
      if (state && motors && delta > 0) fleet.frame(state, motors, delta, tracks)
    }),
    setSound(settings: SoundSettings) {
      engine.setSettings(settings)
    },
    dispose() {
      target.removeEventListener('pointerdown', wake, true)
      target.removeEventListener('keydown', wake, true)
      target.document.removeEventListener('visibilitychange', visibility)
      surf.dispose()
      fleet.dispose()
      country.dispose()
      wind.dispose()
      engine.dispose()
    },
  }
}

export function treeCalls(engine: ReturnType<typeof createAudioEngine>) {
  const volume = 0.39
  const falloff = 32
  const nearDesk = deskSounds(engine)
  let previous = new Set<string>()
  return (listener: Point3, state: Pick<Snapshot, 'forest' | 'islandTime'>) => {
    nearDesk(listener, state)
    if (!state.forest && !previous.size) return
    const voices = new Set<string>()
    for (const animal of state.forest?.animals ?? []) {
      const call = animal.activity === 'probing' ? 'bark' : animal.activity === 'calling' ? 'jay' : undefined
      if (!call) continue
      voices.add(animal.id)
      if (!previous.has(animal.id) && !animal.phrase && distance(listener, animal) <= falloff) engine.play(birdCue({ call }, Math.floor(state.islandTime) % variants), { bus: 'ambience', position: animal, gain: volume * (1 - distance(listener, animal) / falloff) })
    }
    previous = voices
  }
}

export function loftCalls(engine: ReturnType<typeof createAudioEngine>) {
  const hear = 11
  const beyond = 18
  const volume = 0.41
  const height = 3.2
  let heard = false
  return (listener: Point3, state: Snapshot) => {
    const lantern = state.greenLife?.lantern
    const gap = distance(listener, loft)
    if (gap > beyond || !lantern || !onCabin(lantern, state.islandTime)) heard = false
    else if (!heard && gap < hear) {
      heard = engine.play(birdCue({ call: 'kitten' }, Math.floor(state.islandTime) % variants), { bus: 'ambience', position: { x: loft.x, y: groundHeight(loft) + height, z: loft.z }, gain: volume })
    }
  }
}

function localCalls(engine: ReturnType<typeof createAudioEngine>) {
  const night = afterDark(engine)
  const music = createFerryMusic(engine)
  const garden = gardenSounds(engine)
  const lesson = hearSchoolBell(engine)
  const bay = baySounds(engine, ferryCue)
  const ridge = hearRidge(engine)
  const sail = hearSail(engine)
  const spring = hearSpring(engine)
  const farm = hearPasture(engine)
  const organ = roadSong(engine)
  const kitten = loftCalls(engine)
  const chorus = treeCalls(engine)
  const bellHeight = 5
  const bellGain = 0.29
  const frogGain = 0.35
  const hearing = 19
  const opening = 7
  const closing = 18
  const callInterval = 2.7
  const vocalRain = 0.3
  const darkHour = 20
  let lastSlot: number | undefined, lastHour: number | undefined
  return (listener: Point3, state: Snapshot, actor?: Point3) => {
    music(state)
    ridge(listener, state)
    sail(listener, motionTime(state), state.greenLife?.fold)
    spring(listener, motionTime(state), state.greenLife?.rill, state.forest, calendarRate(state.dayMinutes))
    farm(listener, motionTime(state), state.greenLife?.pasture, bellTime(state))
    const duo = songFrame(state)
    if (duo) organ(listener, duo)
    garden(listener, state)
    lesson(listener, state)
    bay(listener, state, actor)
    chorus(listener, state)
    night(listener, state)
    kitten(listener, state)
    const { weather, frogs } = state
    const slot = Math.floor(motionTime(state) / callInterval), hour = Math.floor(weather.hour)
    const at = starterResidentSites.tove.hatch
    if (hour !== lastHour && lastHour !== undefined && hour >= opening && hour <= closing && distance(listener, at) < hearing) {
      engine.play(birdCue({ call: 'bell' }, 0), { bus: 'ambience', position: { ...at, y: bellHeight }, gain: bellGain })
    }
    lastHour = hour
    if (slot === lastSlot) return
    lastSlot = slot
    const frog = frogs?.[slot % alderMarsh.refuges.length]
    if (!frog || frog.state === 'fleeing' || frog.state === 'alert' || distance(listener, frog) > hearing) return
    if (weather.rain < vocalRain && hour >= opening && hour < darkHour && slot % variants) return
    engine.play(birdCue({ call: 'croak' }, slot % variants), { bus: 'ambience', position: { ...frog, y: groundHeight(frog) }, gain: frogGain })
  }
}

function bellTime(state: Snapshot) {
  const rung = state.greenLife?.pasture?.rang
  return rung === undefined ? undefined : rung / calendarRate(state.dayMinutes)
}
