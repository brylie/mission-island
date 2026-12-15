import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { lanternWater as pond } from './geometry/lantern-site.ts'
import { millWorks } from './geometry/lantern-water.ts'
import type { Corner } from './stone-facets.ts'

const half = 0.5
const bed = millWorks.ledges
const jitter = (n: number) => (n - half) * bed.jitter

// A long wedge across the slope. Read each section from the water side
// uphill. Reverse the run on the other bank to preserve the winding.
// Bury every lower edge and both ends, including on an uneven grade.
export function exposedBanks() {
  const rand = seededRandom(bed.seed)
  return bed.beds.map(([cx, cz, length, lean, rise]) => {
    const sign = Math.sign(cx - pond.x)
    const blocks = Math.ceil(length / bed.length)
    const sections: Corner[][] = []
    const tones: number[] = []
    const phase = rand() * Math.PI
    let tone = bed.rim
    for (let i = 0; i <= blocks; ++i) {
      const centre = i / blocks
      const end = !i || i === blocks
      const notch = (rand() - half) * bed.grain
      const height = rise * (bed.top + bed.variation * Math.sin(phase + centre * length / bed.grainSize) + notch)
      const wave = Math.sin(phase + centre * Math.PI) * bed.twist
      const x = cx + sign * (lean * length * (centre - half) + wave)
      const z = cz + sign * length * (centre - half)
      const y = groundHeight({ x, z }) - rise * bed.band
      const tilt = (rand() - half) * bed.incline
      const seam = i > 0 && !end
      const slice = (offset: number, bite: number) => {
        const profile: Corner[] = []
        for (const [out, up] of bed.cut) {
          const px = x + sign * rise * (out + notch + jitter(rand()) + bite)
          const pz = z + sign * (offset + rise * up * tilt)
          const ground = groundHeight({ x: px, z: pz })
          const roof = y + height * (up + jitter(rand()) - bite)
          const py = up < 0 || end ? Math.min(roof, ground) - bed.bury : roof
          profile.push([px, py, pz])
        }
        sections.push(profile)
        tones.push(tone)
      }
      if (seam) slice(-bed.seam, 0)
      slice(0, seam ? bed.dip * rand() : 0)
      tone = bed.rim + bed.grain * rand()
      if (seam) slice(bed.seam, 0)
    }
    return { sections, tones }
  })
}
