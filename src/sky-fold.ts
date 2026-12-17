import { westJoint } from './assets/geometry/west-ledge.ts'
import { fold, foldArt } from './assets/geometry/sky-fold.ts'
import type { Snapshot } from './protocol.ts'
import { calendarRate, dawnsBetween } from './weather.ts'
import type { Point } from './world.ts'

const half = 0.5
const { planks, board, deck } = fold
export const atFold = <T extends Point>(p: T): Omit<T, 'x' | 'z'> & Point => ({ ...p, x: fold.x + p.x, z: fold.z + p.z })
export const sidesOfFold = [-1, 1] as const
const paired = <T extends Point>(piece: T) => sidesOfFold.map((sign) => atFold({ ...piece, z: sign * piece.z }))
export const blankets = paired(fold.bed)
const { tray } = westJoint
const screen = atFold({ x: fold.screen.x, z: 0, w: foldArt.rim, d: fold.screen.w, h: fold.screen.y + fold.screen.h * half })
export const foldSolids = [screen, atFold({ ...tray, h: tray.slat + tray.h }), atFold(fold.rear), atFold(fold.root), ...paired(fold.spur), ...paired(fold.toe), ...paired(fold.cheek), ...blankets, ...paired(fold.post)]

export function overlapsFoldClearing(p: Point, reach: number) {
  const x = p.x - fold.x
  const pad = fold.clearing
  return x >= pad.back - reach && x <= pad.end + reach && Math.abs(p.z - fold.z) <= pad.side + reach
}

export function underFold(p: Point) {
  return overlapsFoldClearing(p, 0)
}

// The brow is a ceiling, not a second walkable terrain layer. Lower the
// arc before the first lip and taper it back out over the exposed boards.
export function foldCeiling(p: Point) {
  const x = p.x - fold.x
  const { end, lift, taper } = fold.headroom
  if (x > deck.end || x < deck.back || Math.abs(p.z - fold.z) > deck.side) return Infinity
  return lift + Math.max(0, x - end) * taper
}

export function foldFloor({ x, z }: Point) {
  const d = x - fold.x
  if (d < deck.back || d > deck.end + deck.step || Math.abs(z - fold.z) > deck.side) return
  return d <= deck.end ? deck.top : deck.lower
}

// Only the pictures, credit for each cutout and the first crossing need
// keeping. A rocker rests wherever it was left, including between guests.
export interface ShadowPlay {
  image: number[]
  artist: (number | null)[]
  joined?: number
}
export const emptyStage = (): ShadowPlay => ({ image: [...fold.start], artist: planks.map(() => null) })
export function afterNight(stage: ShadowPlay | undefined, now: number) {
  return stage?.joined !== undefined && dawnsBetween(stage.joined, now) > 0
}

export function cutoutOffset(stage: ShadowPlay | undefined, index: number, now: number, rate: number) {
  const fall = stage?.joined === undefined ? 1 : Math.max(0, 1 - (now - stage.joined) / (rate * fold.glide))
  return (stage ?? foldDefault).image[index] * fall
}
const foldDefault = emptyStage()

// Sample the moving surface at each end of the sole. The host can walk
// across both planks as flat decking, even as the picture settles.
export function rockerLift(point: Point, state: Pick<Snapshot, 'islandTime' | 'dayMinutes' | 'greenLife'>) {
  if (foldFloor(point) === undefined) return 0
  const i = steppingOn(point)
  if (i < 0) return 0
  const dx = point.x - fold.x - planks[i].x
  const dz = point.z - fold.z - planks[i].z
  if (Math.abs(dx) > board.w * half || Math.abs(dz) > board.d * half) return 0
  const offset = cutoutOffset(state.greenLife?.fold, i, state.islandTime, calendarRate(state.dayMinutes))
  return foldArt.rim - dx * Math.tan(offset * board.tilt)
}

export function steppingOn(point: Point) {
  return planks.findIndex((p) => Math.abs(point.x - fold.x - p.x) <= board.w * half + board.reach
    && Math.abs(point.z - fold.z - p.z) <= board.d * half + board.reach)
}

const tilt = (p: Point, side: number) => Math.max(-1, Math.min(1, (p.x - fold.x - planks[side].centre) / board.travel))
const engaged = (p: Snapshot['players'][number]) => p.connected && p.grounded && !p.seat && !p.sleeping && !p.onBed && !p.truckSurface && p.sitting === undefined
export const meet = board.balance / board.travel
const threshold = 0.004
const hold = 0.52
const swing = 7.6
const lightSpeed = 1.47

// A foot can trim an image from either end. Leave it there and go to
// the other lamp, or call the turn while your partner eases it into place.
export function lanternStage() {
  let steady = 0
  return (state: Snapshot, dt: number) => {
    const world = state.greenLife
    if (!world || world.fold?.joined !== undefined || !state.players.some((p) => Math.abs(p.x - fold.x) <= deck.end && Math.abs(p.z - fold.z) <= deck.side)) {
      steady = 0
      return false
    }
    const riders = state.players.filter((p) => engaged(p) && steppingOn(p) >= 0)
    if (!riders.length) {
      steady = 0
      return false
    }
    const show = world.fold ??= emptyStage()
    let settled = true
    for (const [i] of planks.entries()) {
      const company = riders.filter((p) => steppingOn(p) === i)
      if (!company.length) continue
      const target = company.reduce((n, p) => n + tilt(p, i), 0) / company.length
      const diff = target - show.image[i]
      const travel = Math.min(lightSpeed * dt, Math.abs(diff) * (1 - Math.exp(-swing * dt)))
      if (Math.abs(diff) > threshold) show.image[i] += Math.sign(diff) * travel
      else show.image[i] = target
      if (Math.abs(target) > meet || Math.abs(diff) > threshold) settled = false
      show.artist[i] = company[0].id
    }
    steady = settled && show.image.every((x) => Math.abs(x) <= meet) && show.artist.every((a) => a !== null) ? steady + dt : 0
    if (steady < hold) return false
    show.joined = state.islandTime
    return true
  }
}

export function validStage(raw: unknown, now: number) {
  if (raw === undefined) return true
  if (!raw || typeof raw !== 'object') return false
  const { image, artist, joined } = raw as ShadowPlay
  return Array.isArray(image) && image.length === planks.length && image.every((x) => typeof x === 'number' && Math.abs(x) <= 1)
    && Array.isArray(artist) && artist.length === planks.length && artist.every((id) => id === 0 || id === 1 || (id === null && joined === undefined))
    && (joined === undefined || (typeof joined === 'number' && joined >= 0 && joined <= now && image.every((x) => Math.abs(x) <= meet)))
}
