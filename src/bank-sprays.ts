import type { Planting } from './worlds/starter/highwood-planting.ts'
import { millWorks } from './assets/geometry/lantern-water.ts'
import { lanternWater as pond } from './assets/geometry/lantern-site.ts'
import { seededRandom } from './seeded-random.ts'
import { groundHeight } from './terrain.ts'
import { ledgeTop } from './ledge-top.ts'

const { beds, growth: g } = millWorks.ledges
const half = 0.5
const fullTurn = Math.PI + Math.PI
const variants = 2

// Small plants, attached to ground pockets between the rock exposures.
// Follow the bank's texture and shape from the landing to the old bridge.
// Keep the lower shelves and the walking line inland of them free.
export function bankSprays() {
  const rand = seededRandom(g.seed)
  const plants: Planting[] = []
  for (const [cx, cz, length, lean] of beds) {
    for (let k = 0; k < length * g.density / g.group; k++) {
      const along = length * (rand() - half)
      const u = cx + along * lean + (rand() - half) * g.depth
      const v = cz + along
      const coarse = rand() < g.over
      const shade = rand() < g.shade
      for (let j = 0; j < g.group; ++j) {
        const x = u + (rand() - half) * g.side
        const z = v + (rand() - half) * g.side
        const y = groundHeight({ x, z })
        if (y < pond.level + g.clearance || ledgeTop({ x, z }) > y + g.height) continue
        const shoot = coarse && !j
        const skirt = !shade && j % variants === 0
        const species = shoot ? 'birch-sapling' : skirt ? 'juniper' : shade ? 'bilberry' : 'heather'
        const scale = (g.low + rand() * g.growth) * (shoot ? half : g.scale)
        plants.push({ x, z, scale, species, variant: k % variants, layer: 'understory', age: shoot ? 'young' : 'mature', exposure: skirt ? 'exposed' : 'sheltered', heading: rand() * fullTurn })
      }
    }
  }
  return plants
}
