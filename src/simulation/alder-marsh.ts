import { createAnimalRun, type AnimalSnapshot } from '../animals/animal-behavior.ts'
import type { Player, Weather } from '../protocol.ts'
import { distance } from '../world.ts'
import { alderMarsh } from '../worlds/starter/layout/wildlife.ts'

export const frogBanks = [...alderMarsh.refuges, ...alderMarsh.quietBanks]
const wakeRange = 34
const refugeRadius = 0.67

// These are small, separate freshwater pockets above the sea. Keep the kit's wander
// and escape within the lip of each one. The host clock stops while the valley is empty.
export function createMarsh() {
  const runs = frogBanks.map((home, index) => createAnimalRun('common-frog', alderMarsh.seed + index, home, { radius: refugeRadius, settle: 'alert' }))
  let elapsed = 0
  return (world: { players: readonly Pick<Player, 'connected' | 'sleeping' | 'x' | 'z'>[], weather: Weather }, delta: number): AnimalSnapshot[] | undefined => {
    const nearby = world.players.filter((p) => p.connected && !p.sleeping && frogBanks.some((home) => distance(p, home) < wakeRange))
    if (!nearby.length) return
    elapsed += delta
    return runs.map((run) => {
      const at = run.position()
      const threat = nearby.reduce((best, player) => distance(player, at) < distance(best, at) ? player : best)
      return run.at(elapsed, { ...world.weather, threat })
    })
  }
}
