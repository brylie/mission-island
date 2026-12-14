import { createAnimalRun, type AnimalSnapshot } from '../animals/animal-behavior.ts'
import type { Snapshot } from '../protocol.ts'
import { distance, type Point } from '../world.ts'
import { alderMarsh } from '../worlds/starter/layout/wildlife.ts'

const wakeRange = 34
const refugeRadius = 0.67

// These are small, separate freshwater pockets above the sea. Keep the kit's wander
// and escape within the lip of each one. The host clock stops while the valley is empty.
export function createMarsh() {
  const runs = alderMarsh.refuges.map((home, index) => createAnimalRun('common-frog', alderMarsh.seed + index, home))
  let elapsed = 0
  return (world: Pick<Snapshot, 'players' | 'weather'>, delta: number): AnimalSnapshot[] | undefined => {
    const nearby = world.players.filter((p) => p.connected && !p.sleeping && distance(p, alderMarsh.outlet) < wakeRange)
    if (!nearby.length) return
    elapsed += delta
    return runs.map((run, i) => {
      const home = alderMarsh.refuges[i]
      const threat = nearby.reduce((best, player) => distance(player, home) < distance(best, home) ? player : best)
      const frog = run.at(elapsed, { ...world.weather, threat })
      return bankPosition(home, frog)
    })
  }
}

function bankPosition(home: Point, frog: AnimalSnapshot) {
  const span = distance(home, frog)
  if (span <= refugeRadius) return frog
  const factor = refugeRadius / span
  return { ...frog, x: home.x + (frog.x - home.x) * factor, z: home.z + (frog.z - home.z) * factor }
}
