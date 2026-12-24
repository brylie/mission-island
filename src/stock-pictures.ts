import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { Camera } from '@babylonjs/core/Cameras/camera'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import { gathering, houseStock } from './assets/geometry/green-life'
import { yard, yardStock } from './assets/geometry/yard'
import { gardenRoomModel } from './assets/garden-room'
import { furnishing } from './assets/yard-ware'
import { createIslandLighting, createMeshFactory, type MeshFactory } from './island-meshes'

const pixels = 184
const orbit = 1.07
const tilt = 1.01
const radius = 8
const margin = 0.62
const rise = 0.42
const furnitureFrame = 1.16
const chairFrame = 1.29
const frames = new Map<string, HTMLCanvasElement>()
let building: Promise<void> | undefined

function models(m: MeshFactory) {
  const fixtures = yardStock.map((piece) => {
    const { root } = furnishing(m, piece.id, yard.colours[piece.colour])
    // At a three-quarter angle the top rail and front foot of a small
    // chair project beyond its tallest side.
    const framing = piece.id === 'blue' || piece.id === 'gold' ? chairFrame : 1
    return { root, id: piece.id, size: Math.max(...piece.size) * framing, height: piece.size[1], z: 0 }
  })
  const cottage = gardenRoomModel(m, { owned: ['seat', 'piano'], wall: 'cream', floor: 'pine' }, false, false)
  const personal = houseStock.filter((item) => item.category === 'music' || item.category === 'seat').map(({ id }) => {
    const root = cottage.getChildTransformNodes().find((node) => node.name === (id === 'seat' ? 'Settle' : 'Piano'))!
    root.parent = null
    root.position.setAll(0)
    const { w, h } = id === 'seat' ? gathering.settle : gathering.piano
    return { root, id, size: w * furnitureFrame, height: h, z: 0 }
  })
  cottage.dispose()
  return [...fixtures, ...personal]
}

// The catalogue uses the actual meshes. Draw a small still once per
// design when the first drawer opens. No extra permanent render loop.
async function expose() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = pixels
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, alpha: true })
  try {
    engine.getCaps().parallelShaderCompile = undefined
    const scene = new Scene(engine)
    scene.shadowsEnabled = false
    scene.clearColor = new Color4(0, 0, 0, 0)
    const { shadows, sunlight, sky } = createIslandLighting(scene)
    sunlight.direction.set(-1, -1, -1).normalize()
    sky.intensity = margin
    const pictures = models(createMeshFactory(scene, shadows))
    const camera = new ArcRotateCamera('Kit’s catalogue', orbit, tilt, radius, Vector3.Zero(), scene)
    camera.mode = Camera.ORTHOGRAPHIC_CAMERA
    await scene.whenReadyAsync()
    for (const { root } of pictures) root.setEnabled(false)
    for (const { root, id, size, height, z } of pictures) {
      root.setEnabled(true)
      camera.orthoRight = camera.orthoTop = size * margin
      camera.orthoBottom = camera.orthoLeft = -camera.orthoTop
      camera.setTarget(new Vector3(0, height * rise, z))
      scene.render()
      const photo = document.createElement('canvas')
      photo.width = photo.height = pixels
      photo.getContext('2d')?.drawImage(canvas, 0, 0)
      frames.set(id, photo)
      root.setEnabled(false)
    }
  }
  finally {
    engine.dispose()
  }
}

export function printStock(container: HTMLElement) {
  building ??= expose().catch((error: unknown) => {
    console.warn('Could not draw the shelf', error)
    building = undefined
  })
  void building.then(() => {
    for (const tile of container.querySelectorAll<HTMLCanvasElement>('canvas[data-stock]')) {
      const photo = frames.get(tile.dataset.stock!)
      if (photo) tile.getContext('2d')?.drawImage(photo, 0, 0, tile.width, tile.height)
    }
  })
}

export function stockPicture(id: string) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = pixels
  tile.setAttribute('aria-hidden', 'true')
  tile.dataset.stock = id
  return tile
}
