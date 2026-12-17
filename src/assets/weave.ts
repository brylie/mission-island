import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { Scene } from '@babylonjs/core/scene'
import { tailor as t } from './geometry/tailor'

const clothMaps = new WeakMap<Scene, Map<string, RawTexture>>()
const { thread } = t
function cloth(scene: Scene, cut: string) {
  let maps = clothMaps.get(scene)
  if (!maps)clothMaps.set(scene, maps = new Map<string, RawTexture>())
  const old = maps.get(cut)
  if (old) return old
  const { n, turn, threads, feed, fold, channels, white } = thread
  const pixels = new Uint8Array(n * n * channels)
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      const x = col * turn * Math.PI / n, y = row * turn * Math.PI / n
      const twill = Math.sin(threads * (x + y) + Math.sin(feed * y))
      const crossing = Math.sin(feed * x) * Math.cos(threads * y)
      const warp = Math.cos(fold * y + Math.sin(x) + Math.cos(fold * x))
      const edge = Math.max(0, Math.sin(x * thread.blocks)) ** thread.power
      const yarn = cut === 'apron' ? thread.cotton : cut === 'oilskin' ? thread.wax : thread.canvas
      const stripe = cut === 'apron' ? (Number(Math.sin(x * thread.blocks) > 0) + Number(Math.sin(y * thread.blocks) > 0)) * thread.checks : 0
      const tone = white - yarn * (1 + twill + crossing * thread.cross) - thread.shade * (1 + warp) - stripe - edge * yarn
      const i = channels * (row * n + col)
      pixels[i] = pixels[i + 1] = pixels[i + turn] = Math.min(white, tone)
      pixels[i + t.step] = white
    }
  }
  const map = RawTexture.CreateRGBATexture(pixels, n, n, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE)
  map.wrapU = map.wrapV = Texture.WRAP_ADDRESSMODE
  map.name = 'Woven ' + cut
  maps.set(cut, map)
  return map
}

// Fold the weave at the side seams so front and back wrap without a UV streak.
export function clothMap(mesh: Mesh, cut: string) {
  const positions = mesh.getVerticesData(VertexBuffer.PositionKind)!
  const uv: number[] = []
  for (let i = 0; i < positions.length; i += t.step) {
    const x = positions[i], z = positions[i + t.turn]
    uv.push(Math.atan2(x, Math.abs(z)) * thread.width, positions[i + 1] * thread.drop)
  }
  mesh.setVerticesData(VertexBuffer.UVKind, uv)
  return cloth(mesh.getScene(), cut)
}
