import { supperScore } from '../mill-song.ts'
import { millStrings } from '../assets/geometry/mill-strings.ts'
import { passageSounds } from './passage-sounds.ts'
import { playPieces } from '../assets/geometry/recreation.ts'
import { countryside as a } from '../assets/audio/countryside.ts'
import { lanternWater as pond } from '../assets/geometry/lantern-site.ts'
import { roost } from '../assets/geometry/roost.ts'
import { loft } from '../assets/geometry/boat-loft.ts'
import { fold } from '../assets/geometry/sky-fold.ts'
import { atFold } from '../sky-fold.ts'
import { alderMarsh } from '../worlds/starter/layout/wildlife.ts'
import { reachFlowAt } from '../stream-flow.ts'
import { streamLines } from '../stream-lines.ts'
import { groundHeight } from '../terrain.ts'
import { inPool, millFloor, waterAt } from '../lantern-water.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { distance, type Point } from '../world.ts'
import type { Snapshot, Weather } from '../protocol.ts'
import { batFlight } from '../simulation/twilight.ts'
import { millShelter } from '../mill-hall.ts'
import { walkInRooms } from '../walk-in-rooms.ts'
import type { AudioEngine, Lane, Point3 } from './engine.ts'
import type { LoopVoice } from './loop-voice.ts'
import { countryCue, type CountrySound, type WaterBed } from './countryside-recipes.ts'
import { half, jitter, variantRandom } from './recipe-kit.ts'

const s = a.soundscape
const reach = s.reach
const beds: WaterBed[] = ['outside', 'shelter', 'race', 'lap']
const { hall, deck } = pond
const porch = { x: loft.x, z: loft.z + loft.berth.z, w: loft.wall.w, d: loft.berth.d }
const strings = a.string
const fullTurn = Math.PI + Math.PI

// At most one nearby reach. Index by a listening radius, never by a
// stream id: a rebake can renumber every channel.
interface Sample extends Point { index: number }
const audiences = new Map<string, Sample[]>()
const cell = (x: number, z: number) => x + '/' + z
function indexWater() {
  if (audiences.size) return
  for (const [index, points] of streamLines.entries()) for (const point of points) {
    if (inPool(point)) continue
    const key = cell(Math.floor(point.x / reach), Math.floor(point.z / reach))
    const list = audiences.get(key) ?? []
    list.push({ ...point, index })
    audiences.set(key, list)
  }
}

export function runningWater(at: Point, clock: number) {
  indexWater()
  let closest: Sample | undefined
  let gap: number = reach
  const x = Math.floor(at.x / reach), z = Math.floor(at.z / reach)
  for (let i = x - 1; i <= x + 1; i++) for (let j = z - 1; j <= z + 1; j++) {
    for (const p of audiences.get(cell(i, j)) ?? []) {
      const d = distance(p, at)
      if (d >= gap) continue
      closest = p
      gap = d
    }
  }
  if (!closest) return
  const { velocityMps, widthM } = reachFlowAt(closest.index, clock)
  const flow = Math.min(1, velocityMps * s.creek + widthM * s.opening)
  return { position: { ...closest, y: groundHeight(closest) + s.lift }, gain: smoothstep(1 - gap / reach) * (s.bridge + flow) }
}

const overhang = atFold(fold.brow)
export function roofShare(actor: Point3) {
  const under = (box: Point & { w: number, d: number }) => {
    const edge = Math.max(Math.abs(actor.x - box.x) - box.w * half, Math.abs(actor.z - box.z) - box.d * half)
    return smoothstep(half - edge / s.apron)
  }
  const rock = Math.abs(actor.x - fold.x) < fold.brow.w && actor.y < groundHeight(fold) + fold.brow.bottom ? under(overhang) : 0
  const indoors = walkInRooms.map(({ building, plan }) => actor.y < plan.storey ? under(building) : 0)
  return Math.max(...indoors, rock, actor.y < millShelter.y ? under(hall) : 0, actor.y < loft.wall.h ? under(porch) : 0)
}

function channel(engine: AudioEngine, name: WaterBed) {
  let lane: Lane | null = null, voice: LoopVoice | null = null
  let quiet = 0
  const cue = countryCue(name, 0)
  return {
    sound(level: number, time: number, delta: number, point?: Point3) {
      if (level < s.quiet) {
        if (!voice) return
        if (!quiet) lane?.setGain(0, s.fade)
        quiet += delta
        if (quiet > s.stop) {
          voice.stop(s.fade)
          voice = null
        }
        return
      }
      quiet = 0
      lane ??= engine.lane('ambience', Boolean(point))
      if (!lane) return
      if (point) lane.setPosition(point)
      if (!voice?.alive()) {
        voice = engine.loop(cue, lane, time % a.loops[name].length)
        voice?.setLevel(cue.gain, s.fade)
      }
      lane.setGain(level, s.level)
    },
    dispose() {
      voice?.stop(s.fade)
      lane?.dispose()
    },
  }
}

type Emit = (name: CountrySound, at: Point3, seed: number, gain?: number, effect?: boolean) => void

const contacts = {
  board: 'backboard',
  court: 'leather',
  rim: 'rim',
  ground: 'earth',
  basket: 'hemp',
  sand: 'sand',
  net: 'hemp',
  iron: 'iron',
  ring: 'ringer',
  knock: 'bowls',
  catch: 'leather',
} as const

// Mark the first frame silently on join. The serial changes on each
// impact, even when two bounces have identical speed and material.
function sports(emit: Emit) {
  const serials = new Map<number, number>()
  const gravel = new Map<number, number>()
  const mix = a.court
  return (play: Snapshot['play'], listener: Point3, delta: number) => {
    if (!play) {
      serials.clear()
      gravel.clear()
      return
    }
    for (const piece of play.pieces) {
      const previous = serials.get(piece.id)
      const sound = piece.sound
      serials.set(piece.id, sound?.serial ?? 0)
      // The follow camera is behind the thrower. Restore the body of
      // close contacts through the far end of this court, then hand
      // back to the ordinary spatial rolloff for passing listeners.
      const gap = distance(listener, piece)
      const reach = smoothstep((gap - mix.inside) / (mix.edge - mix.inside))
      const local = 1 - smoothstep((gap - mix.edge) / (mix.hush - mix.edge))
      const lift = mix.feet + (mix.carry - mix.feet) * reach
      const strength = smoothstep(1 - gap / mix.reach) * (1 + local * (lift - 1))
      if (strength <= 0) continue
      if (playPieces[piece.id].site === 'bowls' && piece.owner === undefined && !piece.asleep && piece.vy === 0) {
        const speed = Math.hypot(piece.vx, piece.vz)
        const wait = (gravel.get(piece.id) ?? 0) - delta
        if (wait <= 0 && speed > mix.dry) {
          const seed = Math.floor(piece.phase * s.variants) % s.variants
          emit('grit', piece, seed, mix.gain * strength * Math.min(1, speed / mix.speed), true)
          gravel.set(piece.id, mix.interval * jitter(variantRandom('grit', seed, piece.id), mix.skip))
        }
        else gravel.set(piece.id, wait)
      }
      else gravel.delete(piece.id)
      if (!sound || previous === undefined || previous === sound.serial) continue
      emit(contacts[sound.kind], piece, sound.serial % s.variants, strength * Math.sqrt(sound.level), true)
    }
  }
}

// The water entry comes from a transition, never from joining mid-swim.
// Stroke sounds accumulate real distance separately for each crew member.
function swimming(emit: Emit) {
  interface Swimmer extends Point { metres: number, count: number, wet: boolean }
  const swimmers = new Map<number, Swimmer>()
  return (players: Snapshot['players']) => {
    for (const p of players) {
      if (!p.connected || p.seat) {
        swimmers.delete(p.id)
        continue
      }
      const last = swimmers.get(p.id)
      const delta = last ? distance(last, p) : 0
      const next = { x: p.x, z: p.z, metres: 0, count: last?.count ?? 0, wet: Boolean(p.swimming) }
      swimmers.set(p.id, next)
      if (!last || !p.swimming || p.under !== undefined || delta > s.maxStride) continue
      const at = { x: p.x, z: p.z, y: waterAt(p) + s.lift }
      next.metres = last.metres + delta
      if (!last.wet) emit('plunge', at, p.id, 1, true)
      else if (next.metres > s.splash * jitter(variantRandom('swim', next.count, p.id), s.skip)) {
        const hand = variantRandom('shoulder', next.count, p.id)
        emit('stroke', at, ++next.count % s.variants, s.stroke * jitter(hand, s.effort), true)
        next.metres = 0
      }
    }
  }
}

function phrases(emit: Emit) {
  const heard = new Map<string, number>()
  function due(name: string, tick: number) {
    const last = heard.get(name)
    heard.set(name, tick)
    return last !== undefined && last !== tick
  }
  function supper(time: number, listener: Point3, weather: Weather) {
    if (distance(listener, hall) > strings.reach) return
    const song = supperScore(time, weather.hour)
    if (!song || !due('song', song.tick) || song.note === undefined) return
    const { table, string, play } = millStrings
    const hand = song.note < Math.floor(strings.hz.length * half) ? -1 : 1
    const pos = { x: hall.x + table.x + hand * play.reach, y: hall.y + table.y + table.top + string.height, z: hall.z + table.z + string.first - song.note * string.step }
    emit('string', pos, song.note + strings.hz.length * song.pressure, 1)
  }
  return (time: number, weather: Weather, listener: Point3, cover: number, world?: Snapshot) => {
    supper(time, listener, weather)
    const slot = Math.floor(time / s.step)
    const random = variantRandom('valley', slot, 0)
    if (due('drop', slot) && random() < weather.rain * s.random) {
      const angle = random() * fullTurn
      const at = { x: listener.x + Math.cos(angle) * s.spread, y: listener.y + s.eave, z: listener.z + Math.sin(angle) * s.spread }
      emit(cover > half ? 'roof' : 'dew', at, slot % s.variants, weather.rain)
    }
    const chirp = Math.floor(time / s.chirp)
    if (due('dusk', chirp) && weather.hour >= s.dusk && weather.hour < s.midnight && weather.rain < s.damp && random() < s.listen) {
      const bank = distance(listener, pond) < distance(listener, alderMarsh.reed) ? pond : alderMarsh.reed
      const p = { x: bank.x + s.scatter * Math.sin(chirp), z: bank === pond ? deck.z : bank.z }
      if (distance(p, listener) < s.drop) emit('grass', { ...p, y: groundHeight(p) + s.move }, chirp % s.variants)
    }
    if (due('wake', slot) && distance(listener, deck) < s.drop && random() < s.wake) {
      const along = random() * deck.d
      const x = deck.x + (random() < half ? -1 : 1) * deck.w * half
      emit('laplet', { x, y: pond.level, z: deck.z + along * half }, slot % s.variants)
    }
    if (!world || distance(roost, listener) > s.drop || !due('evening', Math.floor(time / s.wing))) return
    const leaving = batFlight(world).find((b) => b?.behavior === 'emerging')
    if (leaving) emit('wing', leaving, slot % s.variants, s.visitor)
  }
}

export function countrysidePlayer(engine: AudioEngine) {
  const lanes = new Map(beds.map((name) => [name, channel(engine, name)]))
  const emit: Emit = (name, position, seed, gain = 1, effect) => {
    engine.play(countryCue(name, seed), { bus: effect ? 'effects' : 'ambience', position, gain, lateness: s.late })
  }
  let passage = passageSounds(emit)
  let play = phrases(emit), swim = swimming(emit), court = sports(emit)
  let water: ReturnType<typeof runningWater>
  let next = 0, prior = -Infinity
  function reset() {
    passage = passageSounds(emit)
    play = phrases(emit)
    swim = swimming(emit)
    court = sports(emit)
    next = 0
    prior = -Infinity
  }
  return {
    reset,
    letter: (...args: Parameters<typeof passage>) => passage(...args),
    court: (...args: Parameters<typeof court>) => court(...args),
    foot(at: Point3, surface: string, wet: boolean, seed: number, gain: number) {
      if (surface === 'boards' && millFloor(at)) emit('board', at, seed, gain, true)
      else if (wet && (surface === 'litter' || surface === 'grass')) emit('mud', at, seed, gain, true)
    },
    frame(listener: Point3, time: number, delta: number, weather: Weather, world?: Snapshot, actor = listener) {
      if (engine.state() !== 'running') return
      if (time < prior || time - prior > s.maxJump) reset()
      prior = time
      const cover = roofShare(actor)
      const rain = weather.rain
      next -= delta
      if (next <= 0) {
        next = s.step
        water = runningWater(listener, world?.islandTime ?? time)
      }
      const dry = 1 - s.under * cover
      const lap = { x: deck.x, y: pond.level, z: deck.z + deck.d * half }
      lanes.get('race')?.sound((water?.gain ?? 0) * dry, time, delta, water?.position)
      lanes.get('lap')?.sound(smoothstep(1 - distance(lap, listener) / s.drop) * (s.lap + s.spray * rain), time, delta, lap)
      lanes.get('outside')?.sound(rain * dry, time, delta)
      lanes.get('shelter')?.sound(rain * cover, time, delta)
      if (world) passage(listener, world.greenLife?.penny, world.mailboat)
      if (world) swim(world.players)
      if (world) court(world.play, listener, delta)
      play(time, weather, listener, cover, world)
    },
    dispose() {
      for (const lane of lanes.values()) lane.dispose()
    },
  }
}
