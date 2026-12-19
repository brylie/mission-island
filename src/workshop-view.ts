import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Engine } from '@babylonjs/core/Engines/engine'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import { assembly, gardenRoomModel } from './assets/garden-room'
import { gathering, greenModel, showroom } from './assets/geometry/green-life'
import { yard, yardStock } from './assets/geometry/yard'
import { furnishing } from './assets/yard-ware'
import { workshopDisplay } from './green-life'
import { createIslandLighting, createMeshFactory, type MeshFactory } from './island-meshes'

const half = 0.5
const quarterTurn = Math.PI * half
const step = 0.24
const stepsPerHalfTurn = 12
const turn = Math.PI / stepsPerHalfTurn
const width = 864
const height = 486
const nearClip = 0.03
const field = 1.02
const pitch = 0.29
const fill = 0.72
const { aisle, shell, sash, door } = showroom
const colours = greenModel.finishes

function workshop(m: MeshFactory) {
  const { thickness: t, width, depth, height, rear } = shell
  assembly(m, 'Kit’s joinery', (root) => {
    m.box(0, height, depth * half, width, t, depth, colours.wood, root)
    for (const z of [0, rear]) m.box(0, height * half, z, width, height, t, colours.cream, root)
    for (const sign of [-1, 1]) {
      const wall = sign * gathering.floor.w * half
      m.box(wall, height * half, depth * half, t, height, depth, colours.cream, root)
      for (const y of greenModel.berth.rails)
        m.box(wall, y, depth * half, sash.trim, t, depth, colours.spruce, root)
      const x = sign * sash.x
      m.box(x, sash.y, sash.z, sash.w + sash.trim, sash.h + sash.trim, t, colours.spruce, root)
      m.box(x, sash.y, sash.z + sash.bar, sash.w, sash.h, t, m.paint('#b8e4ed', true), root)
      m.box(x, sash.y, sash.z + t, sash.bar, sash.h, t, colours.cream, root)
      m.box(x, sash.y, sash.z + t, sash.w, sash.bar, t, colours.cream, root)
    }
    m.box(0, door.h * half, rear - t, door.w, door.h, t, colours.spruce, root)
    m.box(door.knob, door.h * half, rear - t - t, t, t, t, colours.gold, root)
  })
  for (const piece of showroom.shelves) {
    const item = yardStock.find(({ id }) => id === piece.id)!
    const { root } = furnishing(m, item.id, yard.colours[item.colour])
    root.position.set(piece.x, gathering.floor.h, piece.z)
    root.rotation.y = piece.turn * quarterTurn
  }
}

// A fixed-size drawing buffer and one render per gesture. No game camera,
// pointer lock, physics or second engine running while the shop is closed.
export function workshopView(canvas: HTMLCanvasElement, time: number) {
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true })
  try {
    engine.setSize(width, height)
    engine.getCaps().parallelShaderCompile = undefined
    const scene = new Scene(engine)
    scene.shadowsEnabled = false
    const { shadows, sunlight, sky } = createIslandLighting(scene)
    sunlight.direction.set(-1, -1, -1).normalize()
    sky.intensity = fill
    const m = createMeshFactory(scene, shadows)
    workshop(m)
    const display = (clock: number) => gardenRoomModel(m, { ...workshopDisplay(clock), owned: ['piano', 'seat'] }, false, false)
    let room = display(time)
    const camera = new FreeCamera('Workshop aisle', new Vector3(0, aisle.eye, aisle.far), scene)
    camera.minZ = nearClip
    camera.fov = field
    camera.rotation.set(pitch, Math.PI, 0)
    let ready = false
    let frame = 0
    void scene.whenReadyAsync().then(() => {
      if (scene.isDisposed) return
      ready = true
      scene.render()
    })
    return {
      look(dx: number, dy: number) {
        camera.rotation.y += dx * Math.PI
        camera.rotation.x = Math.min(field, Math.max(-field, camera.rotation.x + dy * quarterTurn))
        if (!frame) frame = requestAnimationFrame(() => {
          frame = 0
          if (ready) scene.render()
        })
      },
      move(forward: number, right: number) {
        camera.rotation.y += right * turn
        const { position, rotation } = camera
        position.x = Math.min(aisle.side, Math.max(-aisle.side, position.x + Math.sin(rotation.y) * forward * step))
        position.z = Math.min(aisle.far, Math.max(aisle.near, position.z + Math.cos(rotation.y) * forward * step))
        if (ready) scene.render()
      },
      reset(piano: boolean) {
        camera.position.set(piano ? gathering.piano.x : 0, aisle.eye, piano ? gathering.floor.z + step : aisle.far)
        camera.rotation.set(piano ? pitch + pitch : pitch, Math.PI, 0)
        if (ready) scene.render()
      },
      restock(clock: number) {
        room.dispose()
        room = display(clock)
        if (ready) scene.render()
      },
      dispose() {
        cancelAnimationFrame(frame)
        engine.dispose()
      },
    }
  }
  catch (error) {
    engine.dispose()
    throw error
  }
}
