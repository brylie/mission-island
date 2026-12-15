import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain'
import { distance, type Point } from '../world'
import { fingerpost as f, forks } from './geometry/wayfinding'

function paint(m: MeshFactory, post: TransformNode, text: string, side: number) {
  const { width, height, font, white, base, left, right, head, foot, uv, indices, depth, glow } = f.print
  const label = new DynamicTexture(text, { width, height }, m.scene, true)
  label.drawText(text, null, base, font, white, f.paint, true)
  const face = new StandardMaterial(text, m.scene)
  face.diffuseTexture = label
  face.emissiveTexture = label
  face.emissiveColor.set(glow, glow, glow)
  face.specularColor.setAll(0)
  const x = side * left, end = side * right, z = -side * depth
  m.surface(text, [x, foot, z, end, foot, z, end, head, z, x, head, z], [...indices], face, post, [...uv])
}

export function vergePosts(m: MeshFactory) {
  const posts = forks.map((site) => {
    const post = new TransformNode(site.out, m.scene)
    post.position.set(site.x, groundHeight(site), site.z)
    post.rotation.y = site.heading
    m.box(0, f.height, 0, ...f.post, f.wood, post)
    m.box(0, f.crown, 0, ...f.cap, f.cream, post)
    m.box(0, f.stripe, 0, ...f.strap, f.cream, post)
    m.box(0, f.belt, 0, ...f.strap, f.ochre, post)
    m.box(0, f.boardY, 0, ...f.board, f.cream, post)
    m.batchModel(post)
    paint(m, post, site.out, 1)
    paint(m, post, site.back, -1)
    return { post, site }
  })
  return (eye: Point) => {
    for (const { post, site } of posts) post.setEnabled(distance(eye, site) < f.reach)
  }
}
