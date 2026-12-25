import type { Snapshot } from '../src/protocol.ts'
import { residentAt } from '../src/residents/schedule.ts'
import { isInsideTruck } from '../src/simulation/movement.ts'
import { cushionFor, type Cushion } from '../src/sitting.ts'
import { teaInvitation, teaRoute } from '../src/garden-guest.ts'
import { dawnsBetween, eveningHour } from '../src/weather.ts'
import { distance, type Point } from '../src/world.ts'
import { belonging } from '../src/yard.ts'
import { wrenSchedule, teaDrive } from '../src/worlds/starter/residents/wren-route.ts'

const closing = 18.63
const shower = 0.62
const clear = 0.58

const cart = 1.24
const parcel = 0.53
const stride = 0.32
const padding = 0.42

function nearLine(a: Point, b: Point, person: Point, margin: number) {
  const x = b.x - a.x, z = b.z - a.z
  const square = x * x + z * z
  const along = square && Math.min(1, Math.max(0, ((person.x - a.x) * x + (person.z - a.z) * z) / square))
  return Math.hypot(person.x - a.x - x * along, person.z - a.z - z * along) < margin
}

// Decide once before leaving. Include the way across Harbor Road and behind Blue,
// the entire run between turns, and the step from the path onto the pad.
function blocked(state: Snapshot, seat: Cushion, path: Point[]) {
  const walk = [...teaDrive.map((leg) => leg.point), ...path, seat]
  const wheels = [state.truck, ...Object.values(state.vehicles ?? {})].filter(Boolean)
  const barrow = state.farmWork?.barrow
  for (let i = 1; i < walk.length; i++) {
    const a = walk[i - 1], b = walk[i]
    if (state.players.some((p) => p.sitting === seat.id || (p.connected && nearLine(a, b, cushionFor(state, p.sitting) ?? p, clear)))) return true
    if (state.items?.some((p) => !p.delivered && p.holder === null && nearLine(a, b, p, parcel))) return true
    if (barrow && nearLine(a, b, barrow, cart)) return true
    const steps = Math.max(1, Math.ceil(distance(a, b) / stride))
    for (let j = 0; j <= steps; j++) {
      const probe = { x: a.x + (b.x - a.x) * j / steps, z: a.z + (b.z - a.z) * j / steps }
      if (wheels.some((truck) => isInsideTruck(truck, probe, padding))) return true
    }
  }
  return false
}

export function teaTime(state: Snapshot) {
  const garden = state.greenLife?.garden
  if (!garden?.flowers) return false
  const visit = garden.visit
  if (visit) {
    const here = teaRoute(state, teaDrive)
    if (!here) {
      delete garden.visit
      return true
    }
    if (visit.bloom !== undefined) return false
    if (!here.pause || garden.flowers.bud || !belonging(garden, 'petals')?.at) return false
    visit.bloom = garden.flowers.show
    garden.patch = { bloom: visit.bloom, colour: visit.colour, seat: visit.seat, when: state.islandTime }
    return true
  }
  if (garden.patch && !dawnsBetween(garden.patch.when, state.islandTime)) return false
  const { hour, rain } = state.weather
  if (hour < eveningHour || hour > closing || rain > shower || state.gateRepair.swelling) return false
  const wren = residentAt(wrenSchedule, state)
  if (wren.indoors || wren.walking || wren.stop !== 'home') return false
  const stop = teaInvitation(garden, state.islandTime, (seat, path) => blocked(state, seat, path))
  if (!stop) return false
  garden.visit = stop
  return true
}
