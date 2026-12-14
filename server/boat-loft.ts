import { loft } from '../src/assets/geometry/boat-loft.ts'
import { aligned, cleats, createRig, lights, lineInHand, newLantern, tension, type Lantern, type Line, type RigAction } from '../src/boat-loft.ts'
import { firstGreen } from '../src/green-life.ts'
import { heldItem } from '../src/interactions/cargo.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { distance } from '../src/world.ts'
import { stowTool, type CrewBroadcast } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

const { davit: d, marks, flags } = loft
const pair = 2
const clamp = (height: number) => Math.min(d.tip, Math.max(height, d.base))
const inRange = (v: unknown, limit: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < limit
const slots = (v: unknown, limit: number) => Array.isArray(v) && v.length === pair && v.every((index) => inRange(index, limit))

export function validLantern(value: unknown, now = Infinity): value is Lantern | undefined {
  if (value === undefined) return true
  if (value === null || typeof value !== 'object') return false
  const { rung, flags: cloth, hands, voyages, first, passenger } = value as Partial<Lantern>
  if (passenger !== undefined && (!['aboard', 'home', 'landed'].includes(passenger) || first === undefined || (passenger === 'aboard' && rung === marks.length) || (passenger === 'landed' && rung !== marks.length))) return false
  if (first !== undefined && (!Number.isFinite(first) || first < 0 || first > now || !voyages)) return false
  return inRange(rung, marks.length + 1) && slots(cloth, flags.length)
    && Array.isArray(hands) && hands.length === rung && hands.every((handsAtCatch) => slots(handsAtCatch, pair))
    && inRange(voyages, Number.MAX_SAFE_INTEGER) && (rung !== marks.length || Boolean(voyages))
}

function tie(end: Line) {
  end.paid = clamp(end.height)
  delete end.owner
}

function canTend(state: Snapshot, player: Player, index: number) {
  return player.connected && !player.seat && !player.sleeping && !player.swimming && !player.truckSurface
    && !player.onBed && !player.casting && !heldItem(state, player) && distance(player, cleats[index]) < loft.line.release
    && player.z < loft.z && state.farmWork.barrow?.handler !== player.id
}

export function createLoft(state: Snapshot, notify: CrewBroadcast, checkpoint?: () => void) {
  const life = state.greenLife ??= firstGreen()
  const lantern = life.lantern ??= newLantern()
  const rig = state.rig = createRig(lantern.rung, lantern.passenger)
  const { lines } = rig
  const note = (text: string) => notify({ type: 'green-news', text })
  const interactions: InteractionHandlers<RigAction> = {
    'take-line'(member, index) {
      const { player } = member
      if (lineInHand(rig, player.id) >= 0 || !canTend(state, player, index)) return
      stowTool(member)
      const end = lines[index]
      end.owner = end.last = player.id
      end.paid = d.base
      end.strike = state.islandTime
      member.notify?.({ type: 'green-news', text: lantern.passenger === 'aboard' ? 'Match the beads to the diamonds. Closer lets the boat down. E ties the line.' : 'Match the brass beads to the diamonds. E ties a line while you change sides.' })
    },
    'tie-line'(_, index) {
      tie(lines[index])
      lines[index].strike = state.islandTime
    },
    'choose-flag'(_, index) {
      lantern.flags[index] = (lantern.flags[index] + 1) % flags.length
      lines[index].strike = state.islandTime
      checkpoint?.()
    },
    'lower-boat'() {
      lantern.passenger = 'aboard'
      lantern.rung = 0
      lantern.hands = []
      note('A little passenger! Take the lines. Ease her down to the three lights.')
      checkpoint?.()
    },
    'launch-again'() {
      if (lantern.passenger === 'landed') lantern.passenger = 'home'
      lantern.rung = 0
      lantern.hands = []
      for (const end of lines) {
        end.paid = d.base
        delete end.last
      }
      note('The lamps are ready for a new crossing. Try swapping ends.')
      checkpoint?.()
    },
  }

  function tick(dt: number) {
    if (rig.landing !== undefined) {
      rig.landing += dt
      if (rig.landing >= 1) delete rig.landing
    }
    const targets = lights(lantern)[lantern.rung]
    if (!targets || !lines.some((end) => end.last !== undefined || end.speed || end.height !== end.paid)) return
    const forces = lines.map((end, index) => {
      const player = end.owner !== undefined ? state.players.find((member) => member.id === end.owner) : undefined
      if (end.owner !== undefined && (!player || !canTend(state, player, index))) tie(end)
      const holding = player && end.owner !== undefined
      if (holding) {
        const at = cleats[index]
        player.heading = Math.atan2(at.x - player.x, at.z - player.z)
        player.reaching = true
      }
      const pull = holding ? clamp(tension(end, index, player)) : end.paid
      const goal = Math.abs(pull - targets[index]) < d.play ? targets[index] : pull
      return goal - end.height
    })
    let both = true, steady = true
    for (const [index, end] of lines.entries()) {
      // The hanging hull responds to the pull and also rolls away from a
      // tug at the opposite end. Use the same pre-step forces at both ends.
      const was = aligned(end, targets[index])
      const force = forces[index] * d.spring - forces[1 - index] * d.torque
      end.speed += (force - d.drag * end.speed) * dt
      end.height += dt * end.speed
      if (end.height < d.min || end.height > d.maximum) {
        end.height = Math.min(d.maximum, Math.max(d.min, end.height))
        end.speed *= -d.slack
      }
      if (!was && aligned(end, targets[index])) end.strike = state.islandTime
      if (end.owner === undefined) both = false
      if (!aligned(end, targets[index]) || Math.abs(end.speed) > d.slow || end.last === undefined) steady = false
    }
    rig.still = steady ? rig.still + dt : 0
    if (rig.still < (both ? d.together : d.latch)) return
    catchLights(targets)
  }

  function catchLights(targets: readonly number[]) {
    lantern.hands.push(lines.map((end) => end.last!))
    lantern.rung++
    rig.still = 0
    rig.chime = state.islandTime
    const done = lantern.rung === marks.length
    for (const [i, end] of lines.entries()) {
      end.height = targets[i]
      end.speed = 0
      if (done || end.owner === undefined) {
        tie(end)
        delete end.last
      }
    }
    const rescue = done && lantern.passenger === 'aboard'
    if (rescue) {
      lantern.passenger = 'landed'
      rig.landing = 0
      note('Safe on the quilt. Who left that little blue collar? Try asking Kit.')
    }
    else if (done) {
      lantern.voyages++
      lantern.first ??= state.islandTime
    }
    if (!rescue) note(done ? 'Home across the water! Choose your flags at the two lines.' : 'Caught! Follow the next pair of lights.')
    checkpoint?.()
  }
  return { tick, interactions }
}
