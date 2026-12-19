import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain.ts'
import { boardUVs } from './board-uvs.ts'
import { fingerpost as f, forks } from './geometry/wayfinding.ts'

const sides = ['out', 'back'] as const
const half = 0.5

function paint(m: MeshFactory) {
  const { width, height, font, white, base, glow, borderX, borderY } = f.print
  const size = { width: width * sides.length, height: height * forks.length }
  const label = new DynamicTexture('Fingerposts', size, m.scene, true)
  const brush = label.getContext() as CanvasRenderingContext2D
  brush.fillStyle = f.cream
  brush.fillRect(0, 0, size.width, size.height)
  brush.font = font
  brush.textAlign = 'center'
  forks.forEach((site, row) => {
    sides.forEach((side, column) => {
      const x = column * width, y = row * height
      brush.fillStyle = f.paint
      brush.fillRect(x + borderX, y + borderY, width - borderX - borderX, height - borderY - borderY)
      brush.fillStyle = white
      brush.fillText(site[side], x + width * half, y + base, width - borderX - borderX)
    })
  })
  label.update()
  const face = new StandardMaterial('Fingerposts', m.scene)
  face.diffuseTexture = label
  face.emissiveTexture = label
  face.emissiveColor.set(glow, glow, glow)
  face.specularColor.setAll(0)
  return face
}

export function vergePosts(m: MeshFactory) {
  const lettering = paint(m)
  forks.forEach((site, row) => {
    const post = new TransformNode(site.out, m.scene)
    post.position.set(site.x, groundHeight(site), site.z)
    post.rotation.y = site.heading
    m.box(0, f.height, 0, ...f.post, f.wood, post)
    m.box(0, f.crown, 0, ...f.cap, f.cream, post)
    m.box(0, f.stripe, 0, ...f.strap, f.cream, post)
    m.box(0, f.belt, 0, ...f.strap, f.ochre, post)
    boardUVs(m.box(0, f.boardY, 0, ...f.board, lettering, post), row, forks.length, sides.length)
    m.batchModel(post)
  })
}
