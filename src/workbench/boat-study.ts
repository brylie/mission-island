import { daySeconds } from '../weather'
import { boatLoft } from '../assets/boat-loft'
import { loft } from '../assets/geometry/boat-loft'
import { createRig, newLantern } from '../boat-loft'
import { control, range, type Entry, type Values } from './subject'

const stage = 3
const step = 0.01
const bow = 1.63
const stern = 1.09
const half = 0.5
const { focus, radius } = loft.studio
const palette = Object.fromEntries(loft.flags.map((flag, i) => [String(i), flag.name]))

export const boatStudy: Entry = {
  id: 'boat-loft',
  group: 'Site furnishings',
  name: 'The Weather Boat',
  source: 'src/assets/boat-loft.ts',
  description: 'Balance the little ferry between the two berths. Compare flag dyes, line angles and lamp positions at each catch.',
  angle: -Math.PI * half,
  cameraBeta: Math.PI * half,
  cameraFocus: focus,
  cameraRadius: radius,
  relatedOptions(key, values): Values | undefined {
    const { visit } = values
    if (key === 'rung' && visit !== 'empty') {
      const caught = Number(values.rung)
      const [left, right] = loft.lower[Math.max(0, caught - 1)]
      return { visit: caught === stage ? 'landed' : 'aboard', bow: left, stern: right }
    }
    if (key !== 'visit') return
    if (visit === 'empty') return { rung: 0, bow, stern }
    const waiting = visit === 'awake', sleeping = visit === 'landed'
    const [left, right] = waiting ? loft.marks[stage - 1] : loft.lower[sleeping ? stage - 1 : 0]
    return { rung: waiting || sleeping ? stage : 1, bow: left, stern: right }
  },
  controls: [
    control('visit', 'Passenger', 'empty', { empty: 'First crossing', awake: 'Next morning', aboard: 'On the way down', landed: 'On the quilt' }),
    range('rung', 'Catches', 0, 0, stage, 1),
    range('bow', 'Bow height (m)', bow, loft.davit.min, loft.davit.maximum, step),
    range('stern', 'Stern height (m)', stern, loft.davit.min, loft.davit.maximum, step),
    control('left', 'Bow flag', '0', palette),
    control('right', 'Stern flag', '1', palette),
  ],
  create(meshes) {
    const theatre = boatLoft(meshes)
    const rig = createRig(0)
    const lantern = newLantern()
    return ({ time }, v) => {
      lantern.rung = v.visit === 'awake' || v.visit === 'landed' ? stage : Number(v.rung)
      lantern.passenger = v.visit === 'aboard' || v.visit === 'landed' ? v.visit : undefined
      lantern.first = v.visit === 'empty' ? undefined : 0
      lantern.voyages = Number(v.visit !== 'empty' || lantern.rung === stage)
      lantern.flags = [Number(v.left), Number(v.right)]
      rig.lines[0].height = Number(v.bow)
      rig.lines[1].height = Number(v.stern)
      theatre.update(rig, lantern, time, daySeconds)
    }
  },
}
