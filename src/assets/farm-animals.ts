import { farmStance } from '../animals/farm-stance'
import { articulateAnimal } from '../animals/animal-rig'
import type { MeshFactory } from '../island-meshes'
import { smoothstep } from '../math/smoothstep'
import { bramble } from './geometry/dairy-goat'
import { clover } from './geometry/dairy-cow'
import { dot, poppy } from './geometry/laying-hens'
import { stableMotion as tune } from './recipes/farm-motion'

export const farmAnimals = { clover, bramble, poppy, dot } as const
export type Animal = keyof typeof farmAnimals

const axis = (x = 0, y = 0, z = 0) => ({ x, y, z })
const ease = (value: number, target: boolean, dt: number) => value + (Number(target) - value) * (1 - Math.exp(-dt * tune.fade))

export function createFarmAnimal(m: MeshFactory, id: Animal) {
  const rig = articulateAnimal(m, farmAnimals[id])
  const p = id === 'clover' ? tune.cow : id === 'bramble' ? tune.goat : tune.hen
  const bird = p === tune.hen
  const index = Object.keys(farmAnimals).indexOf(id)
  const reach = id === 'clover' ? tune.walk.cow : tune.walk.goat
  let eating = 0, rest = 0, watching = 0, stepping = 0, low = 0
  function pose(clock: number, feeding: boolean, resting: boolean, visitor: boolean, delta?: number, stride = 0, walking = false, grazing = false) {
    stepping = delta === undefined ? Number(walking) : ease(stepping, walking, delta)
    low = delta === undefined ? Number(grazing) : ease(low, grazing, delta)
    eating = delta === undefined ? Number(feeding) : ease(eating, feeding, delta)
    rest = delta === undefined ? Number(resting) : ease(rest, resting, delta)
    watching = delta === undefined ? Number(visitor) : ease(watching, visitor, delta)
    const t = clock * p.beat
    const slow = clock * tune.graze
    const look = Math.sin(t * tune.watch)
    const breathe = Math.cos(t)
    const blink = Math.max(0, (Math.sin(t * tune.eyelid) - tune.blink) / (1 - tune.blink))
    const bite = Math.sin(clock * p.bite)
    const twitch = Math.sin(clock * tune.ears) * smoothstep((Math.sin(t) - tune.pause) / tune.weight)
    const peck = smoothstep(bite * tune.peck)
    const munch = smoothstep(Math.cos(slow) + tune.interest)
    const dip = (bird ? peck * (tune.weight + (1 - tune.weight) * eating) : eating * munch) * (1 - stepping)
    const graze = dip * low
    const attentive = (1 - dip) * (1 - rest)
    const nod = p.nod * breathe + tune.tuck * rest
    const face = (watching * p.sway + look * p.sway) * attentive
    const nose = bird ? tune.walk.hen.peck : reach.nose
    const tilt = p.bow * (dip - graze) + p.sniff * (1 - graze) + nose * graze + nod
    const lower = bird ? p.dip * dip : p.dip * (dip - graze) + reach.flex * graze
    const tail = Math.sin(clock * tune.tail) * p.flick * (1 - rest * tune.graze)
    rig.pose(farmStance(index, {
      lift: p.breath * breathe,
      roll: 0,
      pitch: bird ? dip * tune.duck : 0,
      speed: 0,
      lid: Math.max(blink, rest * smoothstep(Math.sin(slow) + tune.weight)),
      joints: {
        'body': axis(),
        'neck': axis(tilt, face * tune.weight),
        'head': axis(lower - nod * tune.watch, face * (1 - tune.weight), tune.tip * look),
        'jaw': axis(tune.chew * eating * (1 + bite)),
        'tail': bird ? axis(tail) : axis(0, 0, tail),
        'ear.left': axis(0, twitch * tune.twitch, -twitch * tune.twitch),
        'ear.right': axis(0, -twitch * tune.twitch, -twitch * tune.twitch),
      },
    }, stride, stepping, graze))
  }
  return { root: rig.root, pose }
}
