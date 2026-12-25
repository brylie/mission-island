import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { SubMesh } from '@babylonjs/core/Meshes/subMesh'
import type { Scene } from '@babylonjs/core/scene'

// Babylon skips a mesh whose material is not ready, and says nothing. The land,
// roads and paving use its physically based material, which also waits for the
// sky's light tables. When any of that fails, players see the sea through the
// ground. This guard notices ground that should have been drawn and was not, and
// lends it a plain material until the real one compiles. Trees use the same kind
// of material, so they are covered too.

//
// Compiling takes a moment on every visit, and much longer on a busy or older
// computer. The view therefore stays covered until the ground has been drawn.

const patienceMs = 2000
// Nobody sees a hole behind the cover, so the real finish gets longer there.
const coveredPatienceMs = 8000
// After this the view opens whatever is missing, so a fault cannot lock anybody out.
const longestCoverMs = 30000
// A new mesh is announced a moment after it is made, so one whole frame proves nothing.
const wholeFrames = 3
// A tab in the background draws no frames. Its long pause is not a failure, but
// a slow computer can need half a second for one frame, and that must count.
const longestFrameMs = 1000
/** On the canvas while its ground is still missing. Loading screens and captures wait for it to go. */
export const landWaiting = 'data-land-waiting'
const emptyRange = [0, 0, 0, 0, 0] as const

interface Watch { missing: Set<Mesh>, waited: number, trials: Map<Mesh, SubMesh>, plain?: StandardMaterial }

function plainFinish(original: PBRMaterial) {
  const plain = new StandardMaterial(original.name + ' · plain', original.getScene())
  plain.diffuseTexture = original.albedoTexture
  plain.diffuseColor = original.albedoColor.toGammaSpace()
  plain.specularColor = Color3.Black()
  plain.alphaCutOff = original.alphaCutOff
  plain.twoSidedLighting = original.twoSidedLighting
  plain.backFaceCulling = original.backFaceCulling
  plain.sideOrientation = original.sideOrientation
  plain.zOffset = original.zOffset
  return plain
}

// Ask the real material again through a piece of the mesh that is never drawn,
// so asking cannot disturb what is on screen. Each mesh asks for itself, because
// one material compiles into different shaders for different meshes.
function settle(original: PBRMaterial, { trials, plain }: Watch) {
  for (const [mesh, probe] of trials) {
    if (mesh.isDisposed() || mesh.material !== plain) trials.delete(mesh)
    // A shader the driver rejected will be rejected again, so that mesh stays plain.
    else if (probe.effect?.getCompilationError() && probe.effect.allFallbacksProcessed()) trials.delete(mesh)
    else if (original.isReadyForSubMesh(mesh, probe, mesh.hasThinInstances || mesh.hasInstances)) {
      mesh.material = original
      trials.delete(mesh)
    }
  }
}

// Hide the picture until several frames in a row had all their ground.
function coverView(scene: Scene) {
  const canvas = scene.getEngine().getRenderingCanvas()
  let covered = true, whole = 0, waited = 0
  const show = () => {
    canvas?.toggleAttribute(landWaiting, covered)
    if (canvas) canvas.style.opacity = covered ? '0' : ''
  }
  show()
  scene.onDisposeObservable.addOnce(() => {
    if (!covered) return
    covered = false
    show()
  })
  return {
    covered: () => covered,
    frame(missing: boolean, elapsed: number) {
      if (!covered) return
      waited += elapsed
      whole = missing ? 0 : whole + 1
      covered = whole < wholeFrames && waited < longestCoverMs
      show()
    },
  }
}

export function guardGround(scene: Scene, patience = patienceMs, coveredPatience = coveredPatienceMs) {
  const cover = coverView(scene)
  const watches = new Map<PBRMaterial, Watch>()

  function lend(original: PBRMaterial, watch: Watch) {
    if (!watch.plain) {
      watch.plain = plainFinish(original)
      console.warn(`"${original.name}" was still not ready after ${cover.covered() ? coveredPatience : patience} ms, so it is drawn plain until it is. ${scene.getEngine().extractDriverInfo()}`)
    }
    for (const mesh of watch.missing) {
      mesh.material = watch.plain
      watch.trials.set(mesh, new SubMesh(...emptyRange, mesh, undefined, false, false))
    }
  }

  function watchMesh(mesh: AbstractMesh) {
    if (!(mesh instanceof Mesh) || mesh.isDisposed()) return
    mesh.onBeforeRenderObservable.add(() => {
      const { material } = mesh
      if (!(material instanceof PBRMaterial) || material.needAlphaBlending()) return
      let watch = watches.get(material)
      if (!watch) {
        watch = { missing: new Set(), waited: 0, trials: new Map() }
        watches.set(material, watch)
      }
      watch.missing.add(mesh)
    })
    mesh.onAfterRenderObservable.add(() => {
      if (mesh.material instanceof PBRMaterial) watches.get(mesh.material)?.missing.delete(mesh)
    })
  }

  scene.meshes.forEach(watchMesh)
  scene.onNewMeshAddedObservable.add(watchMesh)
  scene.onAfterRenderObservable.add(() => {
    const frame = Math.min(longestFrameMs, scene.getEngine().getDeltaTime())
    const limit = cover.covered() ? coveredPatience : patience
    let hole = false
    for (const [material, watch] of watches) {
      hole ||= watch.missing.size > 0
      watch.waited = watch.missing.size ? watch.waited + frame : 0
      // Once a finish is known to be failing, more of the same ground is lent the plain one at once.
      if (watch.missing.size && (watch.trials.size || watch.waited > limit)) lend(material, watch)
      watch.missing.clear()
      settle(material, watch)
    }
    cover.frame(hole, frame)
  })
}
