import type { Snapshot } from '../protocol.ts'
import type { MotorModel } from '../assets/audio/flatbed-engine.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { createTruckEngine } from './truck-engine.ts'
import { rollingSound, type Tracks } from './rolling-sound.ts'
import { signalPlayer } from './road-signals.ts'
import { engineInputs } from './truck-engine-model.ts'

// A vehicle keeps its own spatial source through the release tail when the
// driver hops out. Both trucks can be moving on different parts of the island.
const vehicles: MotorModel[] = ['flatbed', 'pickup', 'tractor']
export type MotorPositions = Record<MotorModel, Point3>

export function roadAudio(engine: AudioEngine) {
  const sources = vehicles.map((model) => {
    const signals = signalPlayer(engine)
    const motor = createTruckEngine(engine)
    const roll = rollingSound(engine)
    let last: number | undefined
    return {
      frame(state: Snapshot, positions: MotorPositions, dt: number, tracks?: Tracks) {
        const driver = state.players.find((p) => p.connected && p.seat === 'driver' && (p.vehicle ?? 'flatbed') === model)
        const truck = model === 'flatbed' ? state.truck : state.vehicles[model]
        const speed = Math.abs(truck.speed)
        const acceleration = last === undefined || dt <= 0 ? 0 : (speed - last) / dt
        last = speed
        roll(tracks?.[model] ?? 'road', model, speed, positions[model], dt)
        const lane = motor.frame(engineInputs(state, acceleration, model), positions[model], dt)
        signals(driver, positions[model], lane)
      },
      dispose: () => motor.dispose(),
    }
  })
  return {
    frame(state: Snapshot, positions: MotorPositions, dt: number, tracks?: Tracks) {
      for (const sound of sources) sound.frame(state, positions, dt, tracks)
    },
    dispose() {
      for (const sound of sources) sound.dispose()
    },
  }
}
