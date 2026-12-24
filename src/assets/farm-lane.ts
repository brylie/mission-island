import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain'
import { farmSigns } from '../worlds/starter/layout/sites'
import { farmBoard } from './farm'
import { painted, pumpkin } from './farm-produce'
import { farmFingerpost as post } from './geometry/farmstead'

const half = 0.5
function direction(m: MeshFactory, root: TransformNode, name: string, y: number, heading: number, colour: string, offset = 0) {
  // The cut point is a solid piece of wood, so it faces the right
  // direction even when the words are read from the reverse face.
  const finger = painted(m, name, (part) => {
    m.box(post.length, 0, 0, ...post.tip, post.timber, part).rotation.z = post.angle
    m.box(post.length, 0, 0, ...post.pin, post.gold, part).rotation.z = post.angle
  }, root)
  const board = farmBoard(m, finger, name, post.board, colour)
  board.position.x = -post.shift
  finger.position.set(Math.sin(heading) * offset, y, Math.cos(heading) * offset)
  finger.rotation.y = heading
}

export function countryLane(m: MeshFactory) {
  const root = new TransformNode('Island Farm · Highwood turning', m.scene)
  for (const sign of farmSigns) {
    const shared = !('returnHeading' in sign)
    const thickness = shared ? post.board[2] * half : 0
    const postBody = painted(m, 'Squash finial', (part) => {
      // Socket the boards into the post so the upright never obscures
      // a word when the player looks back from the other direction.
      const [width, height, depth] = post.upright
      const shaft = (low: number, high: number) => m.box(0, (high + low) * half, 0, width, high - low, depth, post.timber, part)
      const edge = post.board[1] * half
      shaft(0, (shared ? post.forward : post.back) - edge)
      if (!shared) shaft(post.back + edge, post.forward - edge)
      shaft(post.forward + edge, height)
      m.box(0, post.base[1] * half, 0, ...post.base, post.shade, part)
      for (const y of post.bands) m.box(0, y, 0, ...post.ring, post.iron, part)
      m.box(0, post.ledge, 0, ...post.head, post.gold, part)
      pumpkin(m, part, 0, post.fruitY, 0, post.scale)
    }, root)
    postBody.position.set(sign.x, groundHeight(sign), sign.z)
    direction(m, postBody, 'ISLAND FARM', post.forward, sign.heading, post.farm, -thickness)
    direction(m, postBody, 'SEABROOK', shared ? post.forward : post.back, shared ? sign.heading : sign.returnHeading, post.market, thickness)
  }
  return root
}
