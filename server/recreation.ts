import { inThrowBox } from '../src/playgrounds.ts'
import { grounds, playPieces, summerKit } from '../src/assets/geometry/recreation.ts'
import { atHand, atRim, canCarry, carriedPiece, freshPiece, insideYard, newPlayground, radius, type GameAction, type Ground, type Piece, type Playground } from '../src/recreation.ts'
import { courtNoise, dunkHeight, rest, slam, stepPlay, toss } from '../src/simulation/playground.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { walkingHeight } from '../src/terrain.ts'
import { distance, offset } from '../src/world.ts'
import { stopPrimary, stowTool, type CrewMember } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

const { dynamics: d } = summerKit
const gesture = 270
const keys = Object.keys(grounds) as Ground[]
const range = 1.15
const fieldReach = 2.4
const selfCatch = 0.79
const secondsToTick = 0.15
const measurement = 100
const tie = 0.005

const overhead = 1.97
const catchBelow = 0.24

function alley(player: Player, ball: Piece) {
  return ball.shot === 'Pass' && ball.thrownBy !== player.id && !player.grounded && atRim(player, player.heading)
    && distance(ball, player) < selfCatch && ball.y > player.y - catchBelow && ball.vy <= 0
}

function carry(member: CrewMember, ball: Piece) {
  stopPrimary(member)
  stowTool(member)
  const { player } = member
  if (alley(player, ball)) ball.shot = 'Alley-oop'
  else delete ball.shot
  delete ball.three
  if (!ball.asleep) courtNoise(ball, 'catch', d.flat)
  rest(ball, player.y + d.rest)
  ball.owner = player.id
  delete ball.thrownBy
  delete ball.scored
  delete ball.bank
  Object.assign(ball, atHand(player, ball.id))
}

function drop(ball: Piece, player: Player) {
  const pos = offset(player, 0, d.hold)
  delete ball.owner
  delete ball.shot
  Object.assign(ball, pos)
  rest(ball, walkingHeight(pos) + radius(ball.id))
}

function passer(state: Snapshot, ball: Piece, crew: readonly CrewMember[]) {
  if (ball.asleep || ball.vy > 0 || ball.thrownBy === undefined || !['hoops', 'beach'].includes(playPieces[ball.id].site) || ball.scored) return
  const partner = crew.find(({ player }) => player.id !== ball.thrownBy && insideYard(player, playPieces[ball.id].site) && distance(ball, player) < selfCatch
    && (ball.y > player.y + d.hold || alley(player, ball)) && ball.y < player.y + d.hang && canCarry(state, player)
    && !carriedPiece(state, player) && !player.equipped)
  if (partner && !partner.primary) carry(partner, ball)
}

function report(crew: readonly CrewMember[], key: Ground, text: string) {
  for (const { notify, player } of crew) {
    if (player.connected && insideYard(player, key, fieldReach)) notify?.({ type: 'green-news', text })
  }
}

// Compare only played bowls, including ones nudged by the last roll.
// A bumped pallino changes the whole result.
function measure(game: Playground) {
  const balls = game.pieces.filter((p) => playPieces[p.id].site === 'bowls')
  const target = balls.find((p) => playPieces[p.id].tint === 'light')
  if (!target || target.owner !== undefined || balls.some((p) => !p.asleep)) return
  const gap = (p: Piece) => distance(p, target)
  const rank = balls.filter((p) => p !== target && p.owner === undefined && p.thrownBy !== undefined).sort((a, b) => gap(a) - gap(b))
  if (!rank.length) return
  const lead = gap(rank[0])
  if (rank.some((p) => playPieces[p.id].tint !== playPieces[rank[0].id].tint && gap(p) < lead + tie)) return 'Both colours share the lead!'
  return playPieces[rank[0].id].name + ' closest · ' + Math.round(lead * measurement) + ' cm from the pallino'
}

function activeSites(state: Snapshot, game: Playground) {
  const waits = new Map<number, number>()
  // A stray ball returns to its rack. An abandoned court tidies itself
  // after everyone leaves, including a reconnect with nobody nearby.
  return (piece: Piece, delta: number) => {
    const key = playPieces[piece.id].site
    const site = grounds[key]
    const nearby = state.players.some((player) => player.connected && distance(site, player) < d.close)
    const lost = !insideYard(piece, key, range)
    if (piece.owner !== undefined || (!lost && nearby)) {
      waits.delete(piece.id)
      return
    }
    const age = (waits.get(piece.id) ?? 0) + delta
    if (age >= (lost ? d.sendBack : d.abandon)) {
      waits.delete(piece.id)
      game.pieces[piece.id] = freshPiece(piece.id)
    }
    else waits.set(piece.id, age)
  }
}

function gather(ball: Piece, member: CrewMember, heading: number) {
  const { player } = member
  if (playPieces[ball.id].site !== 'hoops' || player.grounded || !atRim(player, heading)) return false
  ball.shot = 'Dunk'
  return true
}

export function startGameThrow(state: Snapshot, member: CrewMember, now: number) {
  const ball = carriedPiece(state, member.player)
  if (!ball || !canCarry(state, member.player)) return false
  if (playPieces[ball.id].site === 'bowls' && !inThrowBox(member.player)) return true
  if (ball.shot || gather(ball, member, member.input.aim ?? member.player.heading)) return true
  member.primary = { kind: 'throw', since: now, piece: ball.id }
  member.player.charge = { kind: 'throw', power: 0 }
  return true
}

export function releaseGameThrow(state: Snapshot, member: CrewMember, id: number, heading: number, power: number, now: number) {
  const { player } = member
  const piece = carriedPiece(state, player)
  if (piece?.id !== id || !canCarry(state, player)) return
  if (playPieces[id].site === 'bowls' && !inThrowBox(player)) return
  player.heading = heading
  if (gather(piece, member, heading)) return
  toss(piece, player, heading, power, !!(member.input.x || member.input.z))
  player.throwing = true
  member.throwUntil = now + gesture
}

function finishDunk(ball: Piece, member: CrewMember, now: number) {
  const { player } = member
  if (player.y + overhead >= dunkHeight && !player.grounded && atRim(player, player.heading)) {
    slam(ball, player)
    player.throwing = true
    member.throwUntil = now + gesture
  }
  else if (member.verticalSpeed <= 0) delete ball.shot
}

function announceBasket(game: Playground, crew: readonly CrewMember[]) {
  const ball = game.pieces.find((p) => p.scored && playPieces[p.id].site === 'hoops')
  const finish = ball?.bank ? 'Off the board' : ball?.shot ?? 'Basket'
  report(crew, 'hoops', finish + '! +' + (ball?.three ? '3' : '2') + ' · ' + game.points + ' together')
}

// Free play has no inventory or saved reward. A reconnect sees the live
// rally. Reloading the world starts with the equipment at each ground.
export function createRecreation(state: Snapshot) {
  const game = newPlayground()
  const tidy = activeSites(state, game)
  const interactions: InteractionHandlers<GameAction> = {
    'take-piece'(member, id) {
      carry(member, game.pieces[id])
    },
    'drop-piece'(member, id) {
      stopPrimary(member)
      drop(game.pieces[id], member.player)
    },
    'return-set'(_, id) {
      const key = playPieces[id].site
      for (const piece of game.pieces) {
        if (playPieces[piece.id].site === key && piece.owner === undefined) game.pieces[piece.id] = freshPiece(piece.id)
      }
    },
  }
  let wait = 0
  let away = 0
  let rolling = false
  return {
    interactions,
    tick(delta: number, crew: readonly CrewMember[], now: number) {
      wait -= delta
      if (wait <= 0) {
        const awake = state.players.some((p) => p.connected && keys.some((key) => insideYard(p, key, d.close)))
        if (awake) {
          state.play = game
          away = 0
        }
        else if (away >= d.abandon && state.play) {
          delete state.play
          Object.assign(game, newPlayground())
          rolling = false
        }
        wait = secondsToTick
      }
      if (!state.play) return
      away += delta
      const { baskets, ringers } = game
      rolling ||= game.pieces.some((p) => !p.asleep && playPieces[p.id].site === 'bowls')
      stepPlay(game, delta)
      if (game.baskets > baskets) announceBasket(game, crew)
      if (game.ringers > ringers) report(crew, 'shoes', 'Ringer! · ' + game.ringers + ' together')
      if (rolling && !game.pieces.some((p) => !p.asleep && playPieces[p.id].site === 'bowls')) {
        const text = measure(game)
        if (text) report(crew, 'bowls', text)
        rolling = false
      }
      for (const ball of game.pieces) {
        if (ball.owner !== undefined) {
          const member = crew.find(({ player }) => player.id === ball.owner)
          const player = member?.player
          if (!player || !canCarry(state, player) || !insideYard(player, playPieces[ball.id].site, fieldReach)) {
            if (member?.primary?.piece === ball.id) stopPrimary(member)
            game.pieces[ball.id] = freshPiece(ball.id)
            continue
          }
          Object.assign(ball, atHand(player, ball.id))
          if (ball.shot && member) finishDunk(ball, member, now)
          tidy(ball, delta)
        }
        else {
          passer(state, ball, crew)
          tidy(ball, delta)
        }
      }
    },
  }
}
