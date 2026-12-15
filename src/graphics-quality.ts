import type { Material } from '@babylonjs/core/Materials/material'
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine'
import type { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { automaticGraphics, graphicsTiers } from './assets/recipes/graphics-quality'
import { bindGraphicsOptions, type GraphicsChoice } from './graphics-options-ui'

type Tier = keyof typeof graphicsTiers

interface ForestDetail { setDetail(nearM: number, understoryM: number): void }

const millisecondsPerSecond = 1000
const maxFrameMs = 60

// Applies the Options dialog's graphics tier to the renderer, and on Automatic
// watches the frame time and drops to Low once if the computer can't keep up.
export function createGraphicsQuality(engine: AbstractEngine, sunlight: DirectionalLight, forest: ForestDetail) {
  let choice: GraphicsChoice = 'auto'
  let tier: Tier = 'high'
  let average = 0, slowFor = 0, settled = 0
  const listening = new AbortController()
  engine.onDisposeObservable.addOnce(() => listening.abort())

  const delayed = new WeakSet<Material>()
  function apply(next: Tier) {
    tier = next
    const settings = graphicsTiers[next]
    engine.setHardwareScalingLevel(settings.renderScale)
    if (sunlight.shadowEnabled !== settings.shadows) {
      // High shaders would still sample the depth map for several frames
      // after Low stops binding it. Wait for fresh shaders on the way down.
      // Keep another material's own opt-out intact on the way back up.
      for (const material of sunlight.getScene().materials) {
        if (!settings.shadows && material.allowShaderHotSwapping) {
          delayed.add(material)
          material.allowShaderHotSwapping = false
        }
        else if (settings.shadows && delayed.delete(material)) material.allowShaderHotSwapping = true
      }
    }
    sunlight.shadowEnabled = settings.shadows
    forest.setDetail(settings.forestNearM, settings.understoryM)
  }

  function choose(next: GraphicsChoice) {
    choice = next
    average = slowFor = settled = 0
    apply(next === 'low' ? 'low' : 'high')
  }
  const options = bindGraphicsOptions(choose, listening.signal)
  choose(options.current())

  // Watch every frame the engine draws; frames are capped so one long stall can't decide alone.
  const watching = engine.onBeginFrameObservable.add(() => frame(Math.min(engine.getDeltaTime(), maxFrameMs) / millisecondsPerSecond))
  engine.onDisposeObservable.addOnce(() => engine.onBeginFrameObservable.remove(watching))

  function frame(deltaSeconds: number) {
    if (choice !== 'auto' || tier === 'low') return
    // Loading and the first frames are slow on every computer; judge after they settle.
    settled += deltaSeconds
    if (settled < automaticGraphics.settleSeconds) return
    average += (deltaSeconds * millisecondsPerSecond - average) * automaticGraphics.smoothing
    slowFor = average > automaticGraphics.slowFrameMs ? slowFor + deltaSeconds : 0
    if (slowFor < automaticGraphics.slowSeconds) return
    apply('low')
    options.lowered()
  }

  return () => tier === 'low' ? 'low' as const : 'full' as const
}
