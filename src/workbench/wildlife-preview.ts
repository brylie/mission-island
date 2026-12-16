import { initialGateRepair } from '../gate-repair.ts'
import { firstGreen } from '../green-life.ts'
import { createJuniperHabitat } from '../juniper-habitat.ts'
import { landscapeDuration } from '../playtest-link.ts'
import { secondsAtIslandHour } from '../residents/schedule.ts'
import { createMarsh } from '../simulation/alder-marsh.ts'
import { createDriftwoodSchool } from '../simulation/driftwood-school.ts'
import { tickSeconds } from '../simulation/host-clock.ts'
import { neighborhood } from '../simulation/neighborhood.ts'
import { firstPasture, grazingStep, stepPasture } from '../simulation/pasture.ts'
import { createPierGulls, type PierVisit } from '../simulation/pier-gulls.ts'
import { groundHeight, waterLevel } from '../terrain.ts'
import { weatherAt } from '../weather.ts'
import { census, type Census, type Track } from '../wildlife-frame.ts'
import { skiffStart, type Point } from '../world.ts'

const seed = 1693
// The survey and its 3D replay run the same visitor, clock and schools.
// Only the flat census goes to the chart. The scene keeps full poses locally.
function runField(at: Point, start: number, rain: number) {
  const life = neighborhood(), hollow = createJuniperHabitat(), marsh = createMarsh()
  const bay = createDriftwoodSchool(seed), pier = createPierGulls()
  const hour = weatherAt(start).hour
  const greenLife = firstGreen()
  const pasture = greenLife.pasture = firstPasture(start)
  const y = groundHeight(at)
  const players = [{ x: at.x, z: at.z, y, grounded: y >= waterLevel, throwing: false, swimming: y < waterLevel, connected: true, sleeping: false, seat: null, id: 0 }]
  const world = {
    players,
    islandTime: start,
    weather: { hour, rain },
    greenLife,
    gateRepair: initialGateRepair().gateRepair,
    skiff: { ...skiffStart, speed: 0 },
    pier: undefined as PierVisit[] | undefined,
  }
  let ticks = 0
  return () => {
    let driftwood = bay.step(players)
    for (let i = 1; i < Math.round(grazingStep / tickSeconds); i++) driftwood = bay.step(players)
    const time = ++ticks * grazingStep
    world.islandTime = start + time
    world.weather.hour = weatherAt(world.islandTime).hour
    stepPasture(pasture, world.islandTime, world.weather, players)
    world.pier = pier(world, grazingStep)
    return { ...world, driftwood, forest: life(world, grazingStep), frogs: marsh(world, grazingStep), juniper: hollow(time, world.weather, players) }
  }
}

// Perch heights stay local. The host still sends its two-dimensional census.
export type FieldFrame = Census & { heights?: ReadonlyMap<string, number> }
export function fieldSample(at: Point, hour: number, rain: number) {
  const step = runField(at, secondsAtIslandHour(hour), rain)
  return () => {
    const sample = step()
    const heights = new Map(sample.forest?.animals.map(({ id, y }) => [id, y]))
    return { ...census(sample, sample.players), heights }
  }
}

// A fixed focus keeps the visitor still while the camera orbits. Scrubbing
// back, moving the visitor or changing the weather restarts only this run.
export function previewField() {
  let run: ReturnType<typeof runField> | undefined
  let frame: ReturnType<ReturnType<typeof runField>> | undefined
  let key = '', ticks = 0
  return (at: Point, start: number, rain: number, elapsed: number) => {
    const recipe = [at.x, at.z, start, rain].join('/')
    const target = Math.max(1, Math.round(Math.min(elapsed, landscapeDuration) / grazingStep))
    if (!run || recipe !== key || target < ticks) {
      key = recipe
      ticks = 0
      run = runField(at, start, rain)
    }
    while (ticks < target) {
      frame = run()
      ticks++
    }
    return frame
  }
}

export interface RecordLine {
  animal: Track
  first: Point
  since: number
  last: number
  present: boolean
  path: Point[]
}
const tail = 90
const fade = 15
const limit = 256
export function fieldBook() {
  const lines = new Map<string, RecordLine>()
  let time = -1
  function read(frame: Census) {
    if (frame.time < time) lines.clear()
    if (frame.time === time) return
    time = frame.time
    const here = new Set(frame.tracks.map((p) => p.id))
    for (const [id, line] of lines) {
      if (here.has(id)) continue
      line.present = false
      if (time - line.last > fade) lines.delete(id)
    }
    for (const animal of frame.tracks) {
      const { x, z, id } = animal
      const old = lines.get(id)
      const line: RecordLine = old?.present ? old : { animal, first: { x, z }, since: time, last: time, path: [], present: true }
      line.last = time
      line.animal = animal
      line.path.push({ x, z })
      if (line.path.length > tail) line.path.shift()
      lines.set(id, line)
    }
    if (lines.size > limit) for (const [id, line] of lines) if (!line.present) lines.delete(id)
  }
  return { lines, read }
}
