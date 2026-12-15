import { lineInHand } from './boat-loft.ts'
import { grounds, playPieces, summerKit } from './assets/geometry/recreation.ts'
import { heldItem } from './interactions/cargo.ts'
import type { InteractionOption, InteractionPolicies } from './interactions/definition.ts'
import type { Player, Snapshot } from './protocol.ts'
import { walkingHeight } from './terrain.ts'
import { distance, offset, type Point } from './world.ts'

const { dynamics: d, peg } = summerKit
const half = 0.5
export const sportsActions = { 'take-piece': 'default', 'drop-piece': 'default', 'return-set': 'default' } as const satisfies InteractionPolicies
export type GameAction = keyof typeof sportsActions
export type Ground = keyof typeof grounds
export type Hit = 'board' | 'court' | 'rim' | 'basket' | 'sand' | 'net' | 'iron' | 'ring' | 'knock' | 'catch' | 'ground'
export interface Piece extends Point {
  id: number
  y: number
  owner?: number
  vx: number
  vy: number
  vz: number
  phase: number
  asleep: boolean
  thrownBy?: number
  scored?: boolean
  bank?: boolean
  sound?: { serial: number, kind: Hit, level: number }
}
export type Playground = { pieces: Piece[], baskets: number, ringers: number }
export const carriedPiece = (state: Pick<Snapshot, 'play'>, player: Player) => state.play?.pieces.find((ball) => ball.owner === player.id)
export const radius = (i: number) => playPieces[i].site === 'shoes' ? peg.flat : playPieces[i].r

export function freshPiece(id: number): Piece {
  const item = playPieces[id], site = grounds[item.site]
  const at = { x: site.x + item.x, z: site.z + item.z }
  return { id, ...at, y: walkingHeight(at) + radius(id), vx: 0, vy: 0, vz: 0, asleep: true, phase: 0 }
}

export function newPlayground(): Playground {
  return { pieces: playPieces.map((_, i) => freshPiece(i)), baskets: 0, ringers: 0 }
}

// Coarse possession point on the host. Toss chooses the actual launch point.
function armSwing(id: number, power: number) {
  const [pose, lift] = summerKit.swing[playPieces[id].site]
  return pose + power * lift
}

export function atHand(p: Player, id: number) {
  const { side, shoulder, toe, reach } = summerKit.grip
  const lift = armSwing(id, p.charge?.power ?? 0)
  return { ...offset(p, side, toe + reach * Math.sin(lift)), y: p.y + shoulder - reach * Math.cos(lift) }
}

export function canCarry(state: Snapshot, player: Player) {
  return lineInHand(state.rig, player.id) < 0 && player.connected && !player.seat && !player.swimming && !player.sleeping && !player.casting
    && !heldItem(state, player) && !player.onBed && !player.truckSurface && state.farmWork.barrow?.handler !== player.id
}

const title = (site: Ground) => {
  switch (site) {
    case 'hoops': return 'Tap to pass · release at half the bar to shoot · E sets down'
    case 'shoes': return 'Release at half the bar by the line · E sets down'
    case 'bowls': return 'Hold to roll farther · E sets down'
    case 'beach': return 'Hold to lob over the net · E sets down'
  }
}

export function insideYard(p: Point, key: Ground, margin = 0) {
  const court = grounds[key]
  return Math.abs(p.x - court.x) <= court.w * half + margin && Math.abs(p.z - court.z) <= court.d * half + margin
}

export function sportsOptions(state: Snapshot, player: Player): InteractionOption<GameAction>[] {
  const play = state.play
  if (!play || !canCarry(state, player)) return []
  const held = carriedPiece(state, player)
  if (held) {
    const { name, site } = playPieces[held.id]
    return [{ action: 'drop-piece', key: 'Left click or G', name, label: title(site), subject: held.id }]
  }
  const options: InteractionOption<GameAction>[] = []
  for (const piece of play.pieces) {
    const { name } = playPieces[piece.id]
    if (piece.owner !== undefined || distance(player, piece) > d.grab || Math.abs(piece.y - player.y) > d.hang) continue
    options.push({ action: 'take-piece', key: 'E', subject: piece.id, at: piece, radius: d.speed, name, label: (piece.asleep ? 'Pick up ' : 'Catch ') + name })
  }
  // Offer a reset within a court once all equipment has settled.
  if (!options.length) {
    for (const piece of play.pieces) {
      const key = playPieces[piece.id].site
      if (piece.thrownBy === undefined || !piece.asleep || !insideYard(player, key, d.grab)) continue
      const set = play.pieces.filter((p) => playPieces[p.id].site === key)
      if (set.every((p) => p.owner === undefined && p.asleep)) {
        return [{ action: 'return-set', key: 'E', name: grounds[key].title, label: 'Return the set to the starting marks', subject: piece.id }]
      }
    }
  }
  return options.sort((a, b) => distance(a.at!, player) - distance(b.at!, player))
}

export function chargeHint(state: Snapshot, player: Player) {
  const piece = carriedPiece(state, player)
  if (!piece) return 'Throw power'
  const power = player.charge?.power ?? 0
  switch (playPieces[piece.id].site) {
    case 'bowls': return 'Roll'
    case 'beach': return 'Lob'
    case 'shoes': return 'Toss'
    case 'hoops': return power < d.pass ? 'Pass' : power < d.bank ? 'Shot' : 'Bank shot'
  }
}
