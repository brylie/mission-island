import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { crankAngle } from './crew-reach'
import { snag, cartPose, emptyCart, emptySong, musicPhase, nellAt, type MusicFrame } from '../goldfinch'
import { shoesAt } from '../crew-floor'
import { groundHeight, walkingHeight } from '../terrain'
import type { MeshFactory } from '../island-meshes'
import type { WildlifeFrame } from '../wildlife'
import { distance, offset, type Point, type Pose } from '../world'
import { handSong } from './audio/goldfinch'
import { groundWalkers } from './contact-shade'
import { createCrew, poseCrew } from './crew'
import { haulingLine } from './trace'
import { handOrgan } from './hand-organ'
import { personalise } from './neighbours'
import { assembly } from './garden-room'
import { goldfinch as g, organKit as k } from './geometry/goldfinch'

const half = 0.5
const segmentEnds = 2
const sides = [-1, 1]

function slope(node: TransformNode, at: Pose, w: number, d: number) {
  const fall = groundHeight(offset(at, 0, -d)) - groundHeight(offset(at, 0, d))
  const cross = groundHeight(offset(at, w, 0)) - groundHeight(offset(at, -w, 0))
  node.rotation.set(Math.atan2(fall, d + d), at.heading, Math.atan2(cross, w + w))
}

function planks(m: MeshFactory) {
  const r = k.tracks
  return assembly(m, 'Mud and corduroy', (root) => {
    for (let i = 0; i < r.ties; i++) {
      const along = g.stage - r.lead + i * r.gap
      const pose = { ...offset(g.hollow, g.offset, along), heading: g.hollow.heading + r.angle * Math.sin(i) }
      const top = groundHeight(pose)
      const board = m.box(pose.x, top, pose.z, ...r.board, m.paintSurface('wood', r.colours[i % r.colours.length]), root)
      slope(board, pose, r.edge, r.gap)
      for (const sign of sides) {
        const p = offset(pose, sign * r.edge, 0)
        m.box(p.x, groundHeight(p), p.z, ...r.peg, k.oak, root).rotation.y = pose.heading
      }
    }
    for (const { at, side } of g.ruts) {
      const rootAt = offset(g.hollow, g.offset + side * r.spread, at)
      const branch = offset(g.hollow, g.offset + side * (r.spread + r.gap), at + r.fang)
      m.sphere(rootAt.x, groundHeight(rootAt), rootAt.z, ...k.root, k.oak, root).rotation.y = g.hollow.heading + side * k.rootTurn
      m.sphere(branch.x, groundHeight(branch), branch.z, ...k.rootCap, k.oak, root).rotation.y = g.hollow.heading - side * k.wave
    }
  })
}

// Two low strips share the same soft edge as contact shade. Rebuild only
// when another section of track is pressed or the study is scrubbed.
function wheelPrints(m: MeshFactory, contact: ShaderMaterial) {
  let previous = '', mesh: Mesh | undefined
  return (visible: boolean, samples?: number[]) => {
    mesh?.setEnabled(visible)
    if (!visible) return
    const key = samples?.join('/') ?? ''
    if (previous === key) return
    previous = key
    mesh?.dispose()
    mesh = undefined
    if (!samples || samples.length < segmentEnds) return
    const r = k.ruts
    const vertices: number[] = [], faces: number[] = [], uv: number[] = [], shades: number[] = []
    const width = r.edge + r.inset
    const columns = [-width, 0, width]
    let n = 0
    for (const side of sides) {
      for (const [i, mark] of samples.entries()) {
        const mid = g.offset + mark / g.mark.precision + side * g.axle
        for (const x of columns) {
          const at = offset(g.hollow, mid + x, i * g.mark.gap)
          vertices.push(at.x, groundHeight(at) + r.lift, at.z)
          uv.push(x, 0)
          shades.push(r.inset + r.tremble * Math.sin(i + side), 0, r.edge, r.dark)
          if (i && x !== width) {
            const j = n - columns.length
            faces.push(j, j + 1, n, n, j + 1, n + 1)
          }
          n++
        }
      }
    }
    mesh = m.surface('Wheel marks', vertices, faces, contact, undefined, uv)
    mesh.setVerticesData(VertexBuffer.ColorKind, shades)
  }
}

function pages(m: MeshFactory) {
  const s = k.sheets, scarf = k.scarf
  const root = new TransformNode('The wrong notes', m.scene)
  const pole = offset(g.hollow, scarf.side, scarf.gap), y = groundHeight(pole)
  m.cylinder(pole.x, y + scarf.pole[2] * half, pole.z, ...scarf.pole, k.oak, root)
  const ribbon = assembly(m, 'Butter yellow', (flag) => {
    m.box(scarf.fly[0] * half, 0, 0, ...scarf.fly, k.ribbon, flag)
    m.box(0, -scarf.fall[1] * half, 0, ...scarf.fall, k.ribbon, flag).rotation.z = scarf.tail
    m.box(scarf.fly[0] * half + scarf.end, 0, 0, ...scarf.streak, k.wine, flag)
  })
  ribbon.parent = root
  ribbon.position.set(pole.x, y + scarf.y, pole.z)
  const loose = s.at.map(([along, side], i) => {
    const pose = { ...offset(g.hollow, side, along), heading: s.yaw * i }
    const leaf = assembly(m, 'Sheet music', (sheet) => {
      m.box(0, 0, 0, ...s.book, k.ivory, sheet)
      for (let n = 0; n < s.rules; n++) m.box(0, half * s.book[1], s.spacing * (n - s.rules * half), ...s.stave, k.iron, sheet)
    })
    leaf.parent = root
    leaf.position.set(pose.x, groundHeight(pose) + k.lift, pose.z)
    slope(leaf, pose, s.book[0] * half, s.book[2] * half)
    return { leaf, bank: leaf.rotation.z, base: leaf.position.y }
  })
  return { root, flutter(t: number, calling: boolean) {
    ribbon.rotation.y = g.hollow.heading + scarf.angle + scarf.pitch * Math.cos(t * scarf.flutter)
    for (const [i, { leaf, base, bank }] of loose.entries()) {
      const breeze = Math.max(0, Math.sin(t * scarf.flutter + i)) * (calling ? 1 : k.sway)
      leaf.position.y = base + breeze * s.rise
      leaf.rotation.z = bank + breeze * k.wave
    }
  } }
}

function musician(m: MeshFactory, contact: ShaderMaterial) {
  const figure = createCrew(m, k.guest)
  const feet = groundWalkers(m, contact, [figure])
  const look = { uniform: 'default', skin: 'medium', face: 'oval', eyes: 'lifted', mouth: 'wide', nose: 'straight', brows: 'arch', iris: 'amber', hair: 'bun', hairColor: 'black', hat: 'picnic-boater', shirt: 'bramble-cardigan', trousers: 'sand', shoes: 'brown' } as const
  figure.setAppearance(look)
  personalise(m, figure, 'nell')
  return (at: Point, frame: WildlifeFrame, active: boolean, wave: boolean, viewer: Point) => {
    const visible = active && distance(at, frame.camera) < k.near
    figure.root.setEnabled(visible)
    if (!visible) return feet(frame.camera)
    const { camera, time } = frame
    const heading = Math.atan2(viewer.x - at.x, viewer.z - at.z)
    const beat = Math.sin(time * k.beat)
    figure.root.rotation.y = heading
    figure.root.position.set(at.x, walkingHeight(at), at.z)
    poseCrew(figure, 0, 0, false, undefined, 0, 1, 0, false, wave, { ...shoesAt(figure.root), interest: Number(wave) })
    if (wave) {
      figure.arms[1].rotation.set(k.signal.raise, 0, k.signal.outward + beat * k.signal.motion)
      figure.hands[1].rotation.x = k.signal.elbow - k.signal.motion * Math.cos(time * k.beat)
      figure.fitSwimwear()
    }
    figure.look(k.sway * beat, 0, k.sway * Math.cos(time * k.blink), 1)
    figure.blink(time, frame.weather.rain, 1)
    feet(camera)
  }
}

function sing(bird: TransformNode, index: number, age: number) {
  const b = k.birds
  const notes = index ? handSong.high : handSong.low
  let pulse = 0
  if (age < g.call) {
    for (const [at] of notes) {
      const t = age - at
      if (t >= 0 && t <= b.t) pulse = Math.max(pulse, Math.sin(Math.PI * t / b.t))
    }
  }
  bird.position.y = b.perch + pulse * b.lift
  bird.rotation.y = sides[index] * pulse * b.sway
}

// A scrub-able cast for the Workbench. Gameplay supplies its own
// networked actors and never allocates these stand-ins.
function playersAtKeys(m: MeshFactory, contact: ShaderMaterial) {
  const rigs = sides.map((sign, hand) => {
    const rig = createCrew(m, hand)
    const keys = k.keysAtMarket
    rig.root.position.set(g.market.x + sign * keys.reachX, 0, g.market.z + keys.threshold)
    rig.root.rotation.y = Math.PI
    return rig
  })
  const feet = groundWalkers(m, contact, rigs)
  return (camera: Point, playing: boolean, time: number, bass: number, treble: number) => {
    rigs.forEach((rig, hand) => {
      rig.root.setEnabled(playing)
      if (!playing) return
      const age = hand ? treble : bass
      const crank = age >= 0 && age < g.call ? { hand, age, direct: true } : undefined
      rig.blink(time)
      poseCrew(rig, 0, 0, false, undefined, 0, 1, 0, false, false, { ...shoesAt(rig.root), crank })
    })
    feet(camera)
  }
}

function traces(m: MeshFactory, root: TransformNode) {
  const hand = new Vector3(), anchor = new Vector3()
  return g.handles.map((x, i) => {
    const knot = new Vector3(x, g.towHeight, g.pad)
    const draw = haulingLine(m, k.cords[i])
    return (grip?: TransformNode) => {
      if (!grip || !root.isEnabled()) return draw(anchor)
      grip.computeWorldMatrix(true)
      hand.copyFrom(grip.getAbsolutePosition())
      Vector3.TransformCoordinatesToRef(knot, root.computeWorldMatrix(true), anchor)
      draw(anchor, hand)
    }
  })
}

// The same footprint, grip positions, wheels and phrases drive both views.
// Build the cabinet textures and the musician with the other scenery.
// Crossing the visibility boundary must never stop a passing vehicle.
export function roadMusic(m: MeshFactory, contact: ShaderMaterial) {
  const prints = wheelPrints(m, contact)
  const fallback = emptySong(), stopped = emptyCart()
  function build() {
    const organ = handOrgan(m, contact)
    return { ...organ, nell: musician(m, contact), leads: traces(m, organ.root) }
  }
  let cast: ReturnType<typeof playersAtKeys> | undefined
  function rehearsal(frame: WildlifeFrame, active: boolean, bass: number, treble: number) {
    if (active) cast ??= playersAtKeys(m, contact)
    cast?.(frame.camera, active, frame.time, bass, treble)
  }
  const stage = build()
  let clues: ReturnType<typeof pages> | undefined, boards: TransformNode | undefined
  return (frame: WildlifeFrame, sample?: MusicFrame, grips?: readonly TransformNode[]) => {
    const { camera, weather, time } = frame
    const view = sample ?? { song: fallback, cart: stopped, hour: weather.hour, time, now: time }
    const { song, cart } = view
    const { open, atMarket, bass, treble, calling } = musicPhase(view)
    const woods = Boolean(sample) && distance(camera, g.hollow) <= k.show
    prints(woods, song.trail)
    roadClues()
    function roadClues() {
      if (woods) {
        boards ??= planks(m)
        if (!atMarket) clues ??= pages(m)
      }
      boards?.setEnabled(woods)
      clues?.root.setEnabled(woods && !atMarket)
      if (woods && !atMarket) clues?.flutter(time, bass < g.call)
    }
    const at = atMarket ? g.market : cartPose(song)
    const show = Boolean(sample) && distance(camera, at) <= k.show
    rehearsal(frame, show && Boolean(view.rehearsal), bass, treble)
    const { root, handles, double, nell, runners, turns, leaders, leads, birds } = stage
    root.setEnabled(show)
    nell(atMarket ? g.musician : nellAt, frame, show && open, Math.min(bass, treble, calling) < g.call, view.watching ?? at)
    const moving = song.free === undefined
    if (!show) {
      for (const draw of leads) draw()
      return
    }
    handles.setEnabled(moving)
    stage.stop.setEnabled(atMarket)
    double.setEnabled(moving && Boolean(song.line))
    const y = groundHeight(at) + (atMarket ? 0 : moving ? -k.settle : k.damp)
    root.position.set(at.x, y, at.z)
    slope(root, at, g.axle, g.pad)
    const travel = song.along / g.roll
    const lip = snag(song)
    if (lip) {
      const heave = k.damp * (1 - lip.room) * Math.cos((song.along - lip.at) * Math.PI * half / g.bog)
      root.rotation.z += lip.side * heave / g.axle
      root.position.y += heave
    }
    root.rotation.z += k.lean * cart.speed * Math.sin(k.wobble * song.along)
    for (const [index, draw] of leads.entries()) {
      const hand = atMarket ? view.pulls?.[index] : cart.grips[index]
      draw(grips?.[hand ?? -1])
    }
    for (const wheel of runners) wheel.rotation.x = travel
    turns.forEach((handle, i) => {
      const since = Math.min(i === 0 ? bass : treble, calling)
      sing(birds[i], i, atMarket ? (i ? treble : bass) : song.free !== undefined ? bass : Infinity)
      handle.setEnabled(!atMarket)
      handle.rotation.x = since < g.call ? since * k.crank.rpm : 0
      const crank = leaders[i]
      crank.setEnabled(atMarket)
      crank.rotation.z = crankAngle(since)
    })
  }
}
