import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine'

const secondMs = 1000
interface Rates { renderFps: number, worldUpdatesPerSecond: number }
export interface ClientDetail extends Partial<Rates> { graphicsTier: 'high' | 'low' }

// Only received world snapshots count. Repainting an old snapshot after a camera
// change, or receiving an interaction reply, must not make the connection look faster.
export function clientRates() {
  let start: number | undefined
  let frames = 0, updates = 0
  let latest: Rates | undefined
  return {
    clear() {
      start = latest = undefined
      frames = updates = 0
    },
    received(now: number) {
      if (start === undefined) start = now
      else updates++
    },
    rendered(now: number) {
      if (start === undefined) return
      frames++
      const elapsed = now - start
      if (elapsed < secondMs) return
      latest = { renderFps: Math.round(frames * secondMs / elapsed), worldUpdatesPerSecond: Math.round(updates * secondMs / elapsed) }
      start = now
      frames = updates = 0
      return latest
    },
    read: () => latest,
  }
}

export function bindClientRates(engine: AbstractEngine, shaderTier: () => 'low' | 'full') {
  const meter = clientRates()
  const output = document.getElementById('client-rates')!
  const tier = () => shaderTier() === 'low' ? 'low' : 'high'
  function clear() {
    meter.clear()
    output.textContent = 'Waiting for world updates…'
  }
  clear()
  document.addEventListener('visibilitychange', clear)
  const observer = engine.onEndFrameObservable.add(() => {
    if (document.hidden) return
    const sample = meter.rendered(performance.now())
    if (!sample) return
    const text = `This device · ${tier() === 'low' ? 'Low' : 'High'} · ${sample.renderFps} fps · ${sample.worldUpdatesPerSecond} world updates received/s`
    if (text !== output.textContent) output.textContent = text
  })
  engine.onDisposeObservable.addOnce(() => {
    document.removeEventListener('visibilitychange', clear)
    engine.onEndFrameObservable.remove(observer)
  })
  return {
    clear,
    received() {
      if (!document.hidden) meter.received(performance.now())
    },
    read: (): ClientDetail => ({ graphicsTier: tier(), ...meter.read() }),
  }
}
