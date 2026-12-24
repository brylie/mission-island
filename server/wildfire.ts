import { starterFinished } from '../src/storylines/starter.ts'
import { rememberFire } from '../src/fire-ground.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { plotBearing, seesPlume } from '../src/watch-bearings.ts'
import { nextPair, pairCue, stillWatching } from '../src/night-watch.ts'
import { urgentCallout } from '../src/odd-jobs.ts'
import { closestWatch } from '../src/fire-watch.ts'
import { seededRandom } from '../src/seeded-random.ts'
import { calendarRate, daySeconds, dryHoursAt, hoursPerDay } from '../src/weather.ts'
import { windAt } from '../src/island-wind.ts'
import { distance, type Point } from '../src/world.ts'
import { starterFireSites } from '../src/worlds/starter/layout/fire-sites.ts'
import {
  burningHotspots,
  ignitionFirstHour,
  ignitionLastHour,
  ignitionMaxRain,
  minimumDryHours,
  fireCentre,
  fireSightRangeM,
  fireSite,
  finderReading,
  spreadCandidates,
  sprayTarget,
  wildfireSizes,
  type IslandEvents,
  type Wildfire,
  type WildfireSize,
} from '../src/wildfire.ts'
import type { FireIntensity, WildfireChoice } from '../src/playtest-events.ts'
import type { CrewNotice } from './crew.ts'

// Fires wait at least this long after the last one, then a random share of the window more.
const cooldownDays = 3
const randomWindowDays = 8
// The first fire after the starter shift comes sooner, so a new crew meets one in its first sessions.
const firstFireDays = 1
const firstWindowDays = 2
const retrySeconds = 30
// After a long dry spell the next fire comes early, by up to a day.
const drySpellStartsHours = 12
const earlyDaysPerDryDay = 0.75
const mostEarlyDays = 1
const spotChance = 0.55
const patchChance = 0.33
const minimumPeak = 0.55
const peakRange = 0.45
const firstHeatShare = 0.4
const caughtHeatShare = 0.25
// An unattended fire grows to its peak heat, then catches the next hotspot.
const heatRiseSeconds = 45
const spreadShare = 0.7
const spreadSeconds = 20
// Embers carry a little randomly, so close calls between downwind hotspots vary.
const spreadJitter = 0.25
// Rain slowly douses a fire and stops it spreading.
export const dousingRain = 0.35
const rainDouseSeconds = 80
// One crewmate's spray takes a hotspot from full heat to out in this time.
const sprayKnockdownSeconds = 6
const burnoutDays = 1.5
const seedRange = 2147483648
const half = 0.5

export function initialEvents(random: () => number = Math.random): IslandEvents {
  return { seed: Math.floor(random() * seedRange), nextFireAt: null, fire: null, firesOut: 0 }
}

// Each draw advances the saved seed, so a reload continues the same sequence.
function draw(events: IslandEvents) {
  const random = seededRandom(events.seed)
  const value = random()
  events.seed = Math.floor(random() * seedRange)
  return value
}

function chooseSize(roll: number): WildfireSize {
  if (roll < spotChance) return 'spot'
  return roll < spotChance + patchChance ? 'patch' : 'blaze'
}

function scheduleNextFire(events: IslandEvents, islandTime: number) {
  const first = events.firesOut === 0
  const days = first ? firstFireDays + draw(events) * firstWindowDays : cooldownDays + draw(events) * randomWindowDays
  events.nextFireAt = islandTime + days * daySeconds
}

// Pay drops by a coin for each hotspot that caught after the first, so a quick response earns the most.
export function wildfirePay(fire: Wildfire) {
  const spread = fire.hotspots.filter((spot) => spot.caught).length - 1
  return Math.max(1, wildfireSizes[fire.size].coins - spread)
}

// A playtest can ask for a mild or fierce fire: its hotspots then peak in the lower or upper half of the range.
const intensityShare = { mild: 0, fierce: half } as const satisfies Record<FireIntensity, number>

export function igniteFire(events: IslandEvents, islandTime: number, choice?: Omit<WildfireChoice, 'located'>): Wildfire {
  const site = choice?.site ? fireSite(choice.site) : starterFireSites[Math.floor(draw(events) * starterFireSites.length)]
  const size = choice?.size ?? chooseSize(draw(events))
  const hotspots = site.hotspots.slice(0, wildfireSizes[size].hotspots).map(([dx, dz], index) => {
    const share = choice?.intensity ? intensityShare[choice.intensity] + draw(events) * half : draw(events)
    const peak = minimumPeak + share * peakRange
    return { x: site.x + dx, z: site.z + dz, peak, heat: index ? 0 : peak * firstHeatShare, caught: !index }
  })
  const fire = { id: events.firesOut + 1, site: site.id, size, startedAt: islandTime, located: false, hotspots }
  events.fire = fire
  events.nextFireAt = null
  return fire
}

// How much sooner the scheduled fire comes after a long dry spell.
function dryLeadSeconds(islandTime: number) {
  const dryDays = Math.max(0, dryHoursAt(islandTime) - drySpellStartsHours) / hoursPerDay
  return Math.min(mostEarlyDays, dryDays * earlyDaysPerDryDay) * daySeconds
}

function crewAwake(state: Pick<Snapshot, 'players'>) {
  return state.players.some((player) => player.connected && !player.sleeping)
}

function canIgnite(state: Pick<Snapshot, 'mission' | 'weather' | 'players' | 'islandTime'>) {
  const { hour, rain } = state.weather
  return starterFinished(state) && hour >= ignitionFirstHour && hour < ignitionLastHour && rain <= ignitionMaxRain && crewAwake(state)
    && dryHoursAt(state.islandTime) >= minimumDryHours
}

// Picks the unburnt hotspot the wind is most likely to carry the fire to next.
export function downwindHotspot(events: IslandEvents, fire: Wildfire, islandTime: number) {
  let best: { spot: Wildfire['hotspots'][number], score: number } | undefined
  for (const { spot, score: lean } of spreadCandidates(fire, windAt(islandTime))) {
    const score = lean + (draw(events) - half) * spreadJitter
    if (!best || score > best.score) best = { spot, score }
  }
  return best?.spot
}

export function createWildfire(
  state: Snapshot,
  notifyAll: (notice: CrewNotice) => void,
  checkpoint?: () => void,
) {
  let call: ReturnType<typeof nextPair>

  function finish(outcome: 'extinguished' | 'burned-out' | 'rained-out') {
    const { events } = state
    const fire = events.fire
    if (!fire) return
    events.fire = null
    events.firesOut = fire.id
    const burned = fire.hotspots.flatMap((spot, index) => spot.caught ? [index] : [])
    rememberFire(events, { id: fire.id, site: fire.site, size: fire.size, endedAt: state.islandTime, outcome, burned })
    scheduleNextFire(events, state.islandTime)
    const place = fireSite(fire.site).name
    if (outcome === 'extinguished') {
      const coins = wildfirePay(fire)
      state.crewCoins += coins
      notifyAll({ type: 'wildfire', event: 'out', place, size: fire.size, coins })
    }
    else notifyAll({ type: 'wildfire', event: outcome, place, size: fire.size })
    checkpoint?.()
  }

  function locate(fire: Wildfire, by?: Player) {
    if (fire.located) return
    fire.located = true
    const reading = finderReading(fire)
    notifyAll({ type: 'wildfire', event: 'located', place: reading.place, size: fire.size, degrees: reading.degrees, direction: reading.direction, metres: reading.metres, ...(by && { playerId: by.id }) })
    checkpoint?.()
  }

  function grow(fire: Wildfire, tickSeconds: number) {
    const rain = state.weather.rain
    if (rain > dousingRain) {
      for (const spot of fire.hotspots) spot.heat = Math.max(0, spot.heat - tickSeconds * rain / rainDouseSeconds)
      return
    }
    for (const spot of burningHotspots(fire)) spot.heat = Math.min(spot.peak, spot.heat + tickSeconds / heatRiseSeconds)
    const hot = fire.hotspots.some((spot) => spot.heat >= spot.peak * spreadShare)
    const next = fire.hotspots.some((spot) => !spot.caught)
    // The countdown is saved with the fire, so a reloaded fire spreads on the same schedule.
    fire.spreadElapsed = hot && next ? (fire.spreadElapsed ?? 0) + tickSeconds : 0
    const caught = next && fire.spreadElapsed >= spreadSeconds ? downwindHotspot(state.events, fire, state.islandTime) : undefined
    if (caught) {
      fire.spreadElapsed = 0
      Object.assign(caught, { caught: true, heat: caught.peak * caughtHeatShare })
      notifyAll({ type: 'wildfire', event: 'spread', place: fireSite(fire.site).name, size: fire.size, burning: burningHotspots(fire).length })
    }
  }

  function tick(tickSeconds: number) {
    if (call && !stillWatching(state, call)) call = undefined
    const { events } = state
    if (!starterFinished(state)) return
    if (events.nextFireAt === null && !events.fire) scheduleNextFire(events, state.islandTime)
    const fire = events.fire
    if (!fire) {
      // One emergency at a time: the fire waits for Jo's walk home and for an urgent callout.
      if (state.greenLife?.west?.outing?.practice === false || urgentCallout(state)) return
      // Only a fire within a day of its scheduled time can be pulled forward, so dryness is checked rarely.
      if (events.nextFireAt === null || state.islandTime < events.nextFireAt - mostEarlyDays * daySeconds
        || state.islandTime < events.nextFireAt - dryLeadSeconds(state.islandTime)) return
      if (!canIgnite(state)) {
        events.nextFireAt = state.islandTime + retrySeconds
        return
      }
      const lit = igniteFire(events, state.islandTime)
      notifyAll({ type: 'wildfire', event: 'smoke', place: fireSite(lit.site).name, size: lit.size })
      checkpoint?.()
      return
    }
    // A fire waits while nobody is awake to see it, so a crew that logs off or sleeps does not lose it unseen.
    if (!crewAwake(state)) {
      fire.startedAt += tickSeconds * calendarRate(state.dayMinutes)
      return
    }
    grow(fire, tickSeconds)
    if (!burningHotspots(fire).length) {
      finish(state.weather.rain > dousingRain ? 'rained-out' : 'burned-out')
      return
    }
    if (state.islandTime - fire.startedAt > burnoutDays * daySeconds) {
      finish('burned-out')
      return
    }
    const spotter = state.players.find((player) => player.connected && !player.sleeping
      && burningHotspots(fire).some((spot) => distance(spot, player) < fireSightRangeM))
    if (spotter) locate(fire, spotter)
  }

  // A crewmate's spray knocks down the nearest burning hotspot. Returns whether it hit one.
  function spray(player: Player, tickSeconds: number) {
    const fire = state.events.fire
    const target = sprayTarget(fire, player)
    if (!fire || !target) return false
    player.heading = Math.atan2(target.x - player.x, target.z - player.z)
    target.heat = Math.max(0, target.heat - tickSeconds / sprayKnockdownSeconds)
    locate(fire, player)
    if (!burningHotspots(fire).length) finish('extinguished')
    return true
  }

  function sightFireFinder(player: Player) {
    const fire = state.events.fire
    if (!fire) {
      call = nextPair(state, call)
      if (call) notifyAll({ type: 'green-news', text: `Look ${call.name} (${call.letter}) above the trees. ${pairCue(call)}` })
      else notifyAll({ type: 'wildfire', event: 'clear', playerId: player.id })
      return
    }
    const watch = closestWatch(player)
    const reading = finderReading(fire, watch)
    if (!seesPlume(fireCentre(fire), watch)) {
      notifyAll({ type: 'wildfire', event: 'obscured', playerId: player.id })
      return
    }
    if (fire.located) notifyAll({ type: 'wildfire', event: 'bearing', place: reading.place, size: fire.size, degrees: reading.degrees, direction: reading.direction, metres: reading.metres, playerId: player.id })
    else if (plotBearing(fire, watch, reading.degrees)) locate(fire, player)
    else {
      notifyAll({ type: 'wildfire', event: 'line', place: watch.name, degrees: reading.degrees })
      checkpoint?.()
    }
  }

  // A crew mark close to a burning hotspot fixes the fire, the same as walking up to it. Returns whether it marks a fire.
  function sightMark(point: Point, player: Player) {
    const fire = state.events.fire
    if (!fire || !burningHotspots(fire).some((spot) => distance(spot, point) < fireSightRangeM)) return false
    locate(fire, player)
    return true
  }

  // A playtest starts a fire on demand, skipping the schedule, the hour and the weather checks.
  function start(choice: WildfireChoice) {
    if (!starterFinished(state)) return { ok: false, text: 'Finish the starter shift before starting a wildfire.' }
    if (state.events.fire) return { ok: false, text: 'A wildfire is already burning. End it first.' }
    if (urgentCallout(state)) return { ok: false, text: 'Finish the urgent callout first.' }
    call = undefined
    const lit = igniteFire(state.events, state.islandTime, choice)
    const place = fireSite(lit.site).name
    notifyAll({ type: 'wildfire', event: 'smoke', place, size: lit.size })
    if (choice.located) locate(lit)
    checkpoint?.()
    return { ok: true, text: `${wildfireSizes[lit.size].label} started at ${place}.` }
  }

  // Ends the current fire as if it burned out: no pay, and it leaves a scar.
  function end() {
    if (!state.events.fire) return { ok: false, text: 'No wildfire is burning.' }
    finish('burned-out')
    return { ok: true, text: 'The wildfire burned out.' }
  }

  return { tick, spray, sightFireFinder, sightMark, start, end }
}
