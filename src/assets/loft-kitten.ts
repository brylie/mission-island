import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { onCabin, sides, type Lantern, type Rig } from '../boat-loft'
import type { MeshFactory } from '../island-meshes'
import { assembly } from './garden-room'
import { kitten as k } from './geometry/loft-kitten'

const half = 0.5
const across = Math.PI * half
const height = 2

function tabby(m: MeshFactory, root: TransformNode) {
  m.sphere(0, k.hipY, k.back, ...k.hips, k.smoke, root).rotation.x = k.backTilt
  m.sphere(0, k.breastY, k.breastZ, ...k.bib, k.milk, root)
  m.cylinder(0, k.collarY, k.breastZ, k.neck, k.neck, k.band, k.n, k.sea, root)
  m.sphere(0, k.collarY, k.tagZ, ...k.tag, k.gold, root)
  for (const sign of sides) {
    m.sphere(sign * k.stride, k.elbowY, k.fore, ...k.leg, sign > 0 ? k.ginger : k.smoke, root)
    m.sphere(sign * k.stride, k.toeY, k.toeZ, ...k.paw, k.milk, root)
  }
  for (const [i, [x, z]] of k.tail.entries()) {
    if (!i) continue
    const [px, pz] = k.tail[i - 1]
    const colour = i === k.tail.length - 1 ? k.milk : i % height ? k.smoke : k.ginger
    const d = k.root - k.taper * i
    const segment = m.cylinder((x + px) * half, k.tailY, (z + pz) * half, d, d + k.taper, Math.hypot(x - px, z - pz), k.n, colour, root)
    segment.rotation.set(across, Math.atan2(x - px, z - pz), 0)
    m.sphere(x, k.tailY, z, d, d, d, colour, root)
  }
}

function face(m: MeshFactory, root: TransformNode) {
  m.sphere(0, 0, 0, ...k.head, k.smoke, root)
  for (const sign of sides) {
    const patch = sign > 0 ? k.ginger : k.smoke
    const angle = -sign * k.earAngle
    m.cylinder(sign * k.earX, k.earY, k.earZ, ...k.ear, patch, root).rotation.z = angle
    m.cylinder(sign * k.earX, k.earY, k.blushZ, ...k.inner, k.pink, root).rotation.z = angle
    m.sphere(sign * k.browX, k.browY, k.browZ, ...k.brow, patch, root)
    m.sphere(sign * k.lipX, k.lipY, k.lipZ, ...k.cheek, k.milk, root)
  }
  m.sphere(0, 0, k.bridge, ...k.blaze, k.milk, root)
  m.sphere(0, k.sniffY, k.sniffZ, ...k.nose, k.pink, root)
}

export function button(m: MeshFactory, root: TransformNode, hull: TransformNode) {
  const cat = assembly(m, 'Button', (node) => tabby(m, node))
  const head = assembly(m, 'Listening', (node) => face(m, node))
  const eyes = assembly(m, 'Blink', (node) => {
    for (const sign of sides) {
      m.sphere(sign * k.eyeX, 0, k.eyeZ, ...k.eye, k.ink, node)
      m.sphere(sign * k.eyeX + k.dot, k.dot, k.dotZ, ...k.glint, k.milk, node)
    }
  })
  head.parent = cat
  eyes.parent = head
  return (rig: Rig, lantern: Lantern, time: number, clock: number) => {
    const aboard = onCabin(lantern, clock)
    cat.setEnabled(aboard || Boolean(lantern.passenger))
    if (!cat.isEnabled()) return
    const jump = aboard ? 0 : rig.landing ?? 1
    const rest = jump >= 1
    const breath = Math.cos(k.purr * time)
    cat.parent = aboard ? hull : root
    cat.position.set(...k.cabin)
    if (!aboard) {
      cat.position.addInPlace(hull.position)
      cat.position.scaleInPlace(1 - jump)
      cat.position.x += jump * k.quilt[0]
      cat.position.y += jump * k.quilt[1] + Math.sin(jump * Math.PI) * k.jump
      cat.position.z += jump * k.quilt[height]
    }
    cat.rotation.y = k.yaw * jump
    cat.scaling.y = (rest ? k.doze : 1) + k.breath * breath
    head.position.set(0, rest ? k.tuck : k.headY, rest ? k.curlZ : k.headZ)
    head.rotation.set(rest ? -k.tilt : 0, rest ? k.yaw : k.sweep * Math.sin(time * k.gaze), k.tilt * breath)
    eyes.scaling.y = rest || Math.sin(k.blinkBeat * time) > k.blink ? k.lids : 1
  }
}
