import { grounds, playPieces, summerKit } from '../assets/geometry/recreation.ts'
import { hoop, post, stake } from '../playgrounds.ts'
import { beyondArc, inLane, radius, type Hit, type Piece, type Playground } from '../recreation.ts'
import { walkingHeight } from '../terrain.ts'
import type { Player } from '../protocol.ts'
import { distance, offset, type Point } from '../world.ts'

const { dynamics: d, rim, peg, volley } = summerKit
const half = 0.5
const across = 2
const boardZ = hoop.z + rim.setback - rim.depth * half
const softImpact = 0.72
const throwSlope = 0.45
const maxReach = 12
const pitchVariation = 0.72
const followThrough = 0.69
const lobSpeed = 4.65
const rollBoost = 4.68
const drag = 0.85
const softSand = 0.49
const lowToss = 0.63
const circle = Math.PI * across
export const courtNoise = (ball: Piece, kind: Hit, level = 1) => {
  ball.sound = { serial: (ball.sound?.serial ?? 0) + 1, kind, level }
}

function ballistics(ball: Piece, angle: number, run: number, rise: number, top: number) {
  const jump = Math.sqrt(across * d.gravity * Math.max(top, rise))
  const time = (jump + Math.sqrt(Math.max(0, jump * jump - across * d.gravity * rise))) / d.gravity
  ball.vy = jump
  ball.vx = Math.sin(angle) * run / time
  ball.vz = Math.cos(angle) * run / time
}

// A broad shooting window helps the first few throws. Outside it the
// departure speed varies continuously. Rim and board contacts decide every shot.
function shoot(ball: Piece, heading: number, power: number, target: Point & { y: number }, arc: number) {
  const aim = Math.atan2(target.x - ball.x, target.z - ball.z)
  const error = Math.atan2(Math.sin(heading - aim), Math.cos(heading - aim))
  const trim = Math.max(0, 1 - Math.abs(error) / d.angle)
  const angle = heading - error * trim
  const gap = distance(target, ball)
  const difference = power - d.line
  const excess = Math.max(0, Math.abs(difference) - d.bend)
  const range = gap + difference * d.speed + Math.sign(difference) * excess * d.stride
  const raw = d.minimum + power * d.length
  const run = Math.min(maxReach, Math.max(d.minimum, range * trim + raw * (1 - trim)))
  const rise = target.y - ball.y
  ballistics(ball, angle, run, rise, Math.max(0, rise) + arc + difference * pitchVariation)
}

const aimWindow = 0.22
const assistedError = 0.012
const layupArc = 0.64
const jumpArc = 1.13
const descent = 0.32
const shortfall = 0.6
const twoPoints = 2
const threePoints = 3
const dunkSpeed = 4.2
const reach = 0.85
const closeRelease = 0.94
export const dunkHeight = hoop.y + rim.radius

// A jumping player gathers first. Drive down from the extended hand, leaving
// enough sideways velocity to reach the centre but no correction after release.
export function slam(ball: Piece, player: Player) {
  const aim = Math.atan2(hoop.x - player.x, hoop.z - player.z)
  const gap = distance(player, hoop)
  player.heading = aim
  Object.assign(ball, offset(player, 0, Math.min(gap, reach)))
  ball.y = dunkHeight
  const time = (Math.sqrt(dunkSpeed * dunkSpeed + across * d.gravity * rim.radius) - dunkSpeed) / d.gravity
  ball.vy = -dunkSpeed
  ball.vx = (hoop.x - ball.x) / time
  ball.vz = (hoop.z - ball.z) / time
  ball.asleep = false
  ball.thrownBy = player.id
  delete ball.owner
}

type Thrower = Pick<Player, 'x' | 'z' | 'y' | 'id'> & Partial<Pick<Player, 'grounded'>>

function basketball(ball: Piece, player: Thrower, heading: number, power: number, moving: boolean) {
  const aim = Math.atan2(hoop.x - player.x, hoop.z - player.z)
  const error = Math.atan2(Math.sin(heading - aim), Math.cos(heading - aim))
  const assist = Math.max(0, Math.abs(error) - aimWindow)
  const angle = aim + error * assistedError + Math.sign(error) * assist
  const layup = moving && inLane(player) && Math.abs(error) <= aimWindow + d.angle
  ball.shot = player.grounded === false ? 'Jump shot' : layup ? 'Layup' : 'Set shot'
  ball.three = beyondArc(player)
  // Keep the release on the approach side so the ball clears the underside.
  const forward = Math.abs(error) <= aimWindow ? Math.min(d.release, distance(player, hoop) - closeRelease) : d.release
  Object.assign(ball, offset({ ...player, heading: angle }, 0, forward))
  const arc = ball.shot === 'Jump shot' ? jumpArc : layup ? layupArc : d.arc
  // Longer shots need more height to clear the front lip on descent.
  const effort = power < d.line ? d.line + (power - d.line) * shortfall : power
  const top = power >= d.bank ? arc : Math.max(arc, descent * distance(ball, hoop))
  shoot(ball, angle, effort, hoop, top)
}

export function toss(ball: Piece, player: Thrower, heading: number, power: number, moving = false) {
  const { site } = playPieces[ball.id]
  Object.assign(ball, offset({ ...player, heading }, 0, d.release))
  ball.y = player.y + d.shoulder
  ball.asleep = false
  ball.thrownBy = player.id
  ball.phase = 0
  delete ball.owner
  delete ball.scored
  delete ball.bank
  delete ball.three
  if (site === 'hoops' && power >= d.pass) basketball(ball, player, heading, power, moving)
  else if (site === 'shoes') shoot(ball, heading, power, { ...stake, y: walkingHeight(stake) + peg.flat }, d.arc)
  else if (site === 'bowls') {
    ball.y = walkingHeight(ball) + radius(ball.id) + d.up
    ball.vy = d.up
    ball.vx = Math.sin(heading) * (d.push + power * rollBoost)
    ball.vz = Math.cos(heading) * (d.push + power * rollBoost)
  }
  else {
    if (site === 'hoops') ball.shot = 'Pass'
    const beach = site === 'beach'
    const run = (beach ? d.loft : d.air) + power * (beach ? lobSpeed : d.length)
    ballistics(ball, heading, run, 0, beach ? lowToss + power * d.arc : d.push + power * throwSlope)
  }
}

function bounce(ball: Piece, nx: number, ny: number, nz: number, overlap: number, restitution: number, sound: Hit) {
  ball.x += nx * overlap
  ball.y += ny * overlap
  ball.z += nz * overlap
  const approach = ball.vx * nx + ball.vy * ny + ball.vz * nz
  if (approach >= 0) return
  const impulse = approach * (1 + restitution)
  ball.vx -= impulse * nx
  ball.vy -= impulse * ny
  ball.vz -= impulse * nz
  if (approach < -softImpact) courtNoise(ball, sound, Math.min(1, -approach / lobSpeed))
}

function basket(game: Playground, ball: Piece, r: number, previous: number) {
  const side = ball.x - hoop.x, height = ball.y - hoop.y
  if (Math.abs(side) < rim.width * half + r && height > -rim.bottom - r && height < rim.rise - rim.bottom + r) {
    const depth = ball.z - boardZ
    if (depth > -r && depth < rim.depth + r) {
      const front = depth < rim.depth * half
      bounce(ball, 0, 0, front ? -1 : 1, front ? r + depth : r + rim.depth - depth, rim.board, 'board')
      ball.bank = true
    }
  }
  const support = Math.hypot(side, ball.z - post.z)
  const contact = r + post.w * half
  if (support > 0 && support < contact && ball.y < post.h + r) {
    bounce(ball, side / support, 0, (ball.z - post.z) / support, contact - support, d.wall, 'board')
  }
  const along = ball.z - hoop.z
  const range = Math.hypot(side, along)
  const ring = range - rim.radius
  const gap = Math.hypot(ring, height)
  if (gap < r + rim.gauge && gap > 0 && range > 0) {
    const outward = ring / gap / range
    bounce(ball, side * outward, height / gap, along * outward, r + rim.gauge - gap, rim.bounce, 'rim')
  }
  if (ball.scored || ball.thrownBy === undefined || ball.vy >= 0 || previous <= hoop.y || ball.y > hoop.y || range > rim.radius - r) return
  ball.scored = true
  game.baskets++
  game.points += ball.three ? threePoints : twoPoints
  ball.vx *= d.push
  ball.vz *= d.push
  ball.vy *= followThrough
  courtNoise(ball, 'basket')
}

function net(ball: Piece, previous: number, r: number) {
  const x = ball.x - grounds.beach.x
  const height = ball.y - walkingHeight(grounds.beach)
  if (Math.abs(ball.z - grounds.beach.z) > grounds.beach.d * half || Math.abs(x) > r || height > volley.top + r || height < volley.top - volley.depth - r) return
  const direction = previous < grounds.beach.x ? -1 : 1
  bounce(ball, direction, 0, 0, r - x * direction, volley.lift, 'net')
  ball.vy *= volley.flutter
}

// Flat throws keep the open ends up the pitch. Only a shoe that comes
// to rest around the peg rings. A centred launch alone earns nothing.
function horseshoe(game: Playground, ball: Piece, floor: number) {
  const gap = distance(stake, ball)
  if (ball.y - floor > peg.height) return
  const open = gap < peg.opening - peg.radius
  const betweenArms = Math.abs(ball.x - stake.x) < peg.opening - peg.radius && ball.z < stake.z
  if (!betweenArms && !open && gap < playPieces[ball.id].r + peg.radius && gap > 0) {
    bounce(ball, (ball.x - stake.x) / gap, 0, (ball.z - stake.z) / gap, playPieces[ball.id].r + peg.radius - gap, d.wall, 'iron')
  }
  if (ball.y > floor) return
  ball.phase = 0
  if (open && !ball.scored && ball.thrownBy !== undefined) {
    ball.scored = true
    game.ringers++
    courtNoise(ball, 'ring')
  }
  else courtNoise(ball, 'ground', d.flat)
  rest(ball, floor)
}

export function rest(ball: Piece, y: number) {
  Object.assign(ball, { y, vx: 0, vy: 0, vz: 0, asleep: true })
}

function pairs(game: Playground, ball: Piece) {
  for (const other of game.pieces) {
    if (other.id === ball.id || other.owner !== undefined || playPieces[other.id].site !== 'bowls') continue
    // A coloured bowl only joins play once rolled, even if set down on the lane.
    if (other.thrownBy === undefined && playPieces[other.id].tint !== 'light') continue
    const gap = distance(ball, other)
    const overlap = radius(ball.id) + radius(other.id) - gap
    if (overlap <= 0 || !gap || Math.abs(ball.y - other.y) > radius(ball.id)) continue
    const x = (other.x - ball.x) / gap, z = (other.z - ball.z) / gap
    const approach = (ball.vx - other.vx) * x + (ball.vz - other.vz) * z
    ball.x -= x * overlap
    ball.z -= z * overlap
    if (approach <= 0) continue
    const impulse = approach * d.loss
    ball.vx -= impulse * x
    ball.vz -= impulse * z
    other.vx += impulse * x
    other.vz += impulse * z
    other.asleep = false
    if (approach > d.speed) courtNoise(other, 'knock')
  }
}

function walls(ball: Piece, r: number, atY: number) {
  const site = grounds[playPieces[ball.id].site]
  const x = ball.x - site.x, z = ball.z - site.z
  const wide = Math.abs(x) + r - site.w * half, deep = Math.abs(z) + r - site.d * half
  const { guard, art } = summerKit
  const stop = (direction: number) => atY < (site === grounds.hoops ? (direction > 0 ? guard.height : 0) : art.rail)
  const contact = site === grounds.hoops ? 'board' : 'knock'
  if (wide > 0 && wide < r && stop(x) && deep < r) bounce(ball, -Math.sign(x), 0, 0, wide, d.wall, contact)
  if (deep > 0 && deep < r && stop(z) && wide < r) bounce(ball, 0, 0, -Math.sign(z), deep, d.wall, contact)
}

function floorContact(ball: Piece, floor: number, dt: number) {
  const { site, bounce: loss } = playPieces[ball.id]
  const speed = Math.hypot(ball.vx, ball.vz)
  ball.y = floor
  if (ball.shot === 'Pass') delete ball.shot
  if (ball.vy < -d.settle) {
    courtNoise(ball, site === 'beach' ? 'sand' : site === 'hoops' ? 'court' : 'knock', Math.min(1, -ball.vy / lobSpeed))
    ball.vy *= -loss
    const friction = site === 'beach' ? softSand : drag
    ball.vx *= friction
    ball.vz *= friction
  }
  else {
    ball.vy = 0
    if (speed < d.stop) return rest(ball, floor)
    const left = Math.max(0, 1 - d.roll * dt / speed)
    ball.vx *= left
    ball.vz *= left
  }
}

function advance(game: Playground, ball: Piece, dt: number) {
  const { site, r } = playPieces[ball.id]
  const previous = ball.y, side = ball.x
  ball.vy -= dt * d.gravity
  ball.x += ball.vx * dt
  ball.y += ball.vy * dt
  ball.z += ball.vz * dt
  if (site !== 'shoes') ball.phase = (ball.phase + dt * Math.hypot(ball.vx, ball.vz) / r) % circle
  const floor = walkingHeight(ball) + radius(ball.id)
  if (site === 'hoops') {
    basket(game, ball, r, previous)
    walls(ball, r, ball.y - floor)
  }
  if (site === 'beach') net(ball, side, r)
  if (site === 'shoes') return horseshoe(game, ball, floor)
  if (site === 'bowls') {
    walls(ball, r, 0)
    pairs(game, ball)
  }
  if (ball.y <= floor) floorContact(ball, floor, dt)
}

// At most six milliseconds of travel per collision check. Do not advance
// sleeping or held pieces, or integrate missing time on reconnection.
export function stepPlay(game: Playground, seconds: number) {
  const count = Math.ceil(seconds / d.quantum)
  for (let frame = 0; frame < count; frame++) {
    for (const ball of game.pieces) {
      if (ball.asleep || ball.owner !== undefined) continue
      advance(game, ball, seconds / count)
    }
  }
}
