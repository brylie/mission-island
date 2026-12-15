import type { Point } from '../world.ts'
import type { Weather } from '../protocol.ts'
import { brush } from '../assets/geometry/returning-light.ts'
import { groundHeight } from '../terrain.ts'

const { sun } = brush
type Vec3 = readonly [number, number, number]
const half = 0.5
const jitter = 4.65
const breeze = 0.153
const span = 0.457
const retreat = 0.537
const unit = (value: number) => Math.min(1, Math.max(0, value))
const ease = (n: number) => n * n * (1 + 1 + 1 - n - n)

// A stop on the sunny side of each flower. Both the approach and the retreat
// are functions of shared motion time and both players, not camera position.
export function firstWings(heads: Vec3[], visitors: readonly Point[], weather: Weather, time: number) {
  if (!heads.length || weather.hour < sun.early || weather.hour >= sun.late || weather.rain >= sun.drizzle) return
  const visit = Math.floor(time / sun.cycle)
  const phase = time - visit * sun.cycle
  const end = heads[(visit + 1) % heads.length]
  const start = heads[visit % heads.length]
  const t = unit((phase - sun.landing) / (sun.cycle - sun.landing))
  const f = ease(t)
  const turn = time * sun.turn
  const crownX = start[0] + (end[0] - start[0]) * f
  const crownZ = start[2] + (end[2] - start[2]) * f
  let alarm = 0
  for (const p of visitors) alarm = Math.max(alarm, ease(unit((sun.alarm - Math.hypot(crownX - p.x, crownZ - p.z)) / retreat)))
  const arc = Math.sin(t * Math.PI)
  const out = arc * arc
  const h = Math.max(out, alarm)
  const radius = h * (span + breeze * Math.cos(jitter * turn)) + alarm * sun.retreat * half
  const x = crownX + Math.cos(turn) * radius
  const z = crownZ + Math.sin(turn) * radius
  const headY = start[1] + (end[1] - start[1]) * f
  const y = Math.max(headY, groundHeight({ x, z })) + sun.margin + h * (sun.height + alarm + breeze * Math.sin(jitter * turn))
  const activity = alarm ? 'fleeing' : h ? 'fluttering' : phase < sun.landing * half ? 'feeding' : 'basking'
  return { x, y, z, heading: -Math.PI * f + Math.sin(turn) * (breeze + h) - Math.PI * visit, activity }
}
