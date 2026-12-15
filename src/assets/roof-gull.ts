import { birdRecipe } from './audio/birds'
import type { MeshFactory } from '../island-meshes'
import type { WoodAnimal } from '../simulation/forest-life'
import { createGull } from './gull'

const yearling = 1
const flap = 12.31
const stroke = 0.61
const glide = 0.21
const lean = -0.035

export function roofGull(m: MeshFactory) {
  const model = createGull(m, yearling)
  const { root } = model
  let spread = 0, interest = 0
  function move(activity: string, time: number, mix: number, _speed: number, bird: WoodAnimal) {
    spread += ((bird.spread ?? 0) - spread) * mix
    const lifted = activity === 'mewing' ? Math.sin(Math.PI * (bird.phrase ?? 0) / birdRecipe.mew.seconds) : Number(activity === 'alert')
    interest += (lifted - interest) * mix
    const landed = activity !== 'flying'
    const { x, y, z } = root.position
    model.pose({
      x,
      y,
      z,
      heading: root.rotation.y,
      phase: landed ? 'Resting' : 'Flare',
      grounded: landed,
      fold: 1 - spread,
      sweep: spread * glide,
      flap: Math.sin(time * flap) * stroke * spread,
      bank: bird.lean ?? 0,
      pitch: lean * spread,
      tuck: spread,
      crouch: 0,
      attentive: interest,
    }, time)
  }
  return { root, pose: move }
}
