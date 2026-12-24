import { gardenVines } from './assets/farm-produce'
import type { Bed } from './farmstead'
import { createFarmPlotModels } from './assets/farm'
import { farmPlots, plotSize, type PlotStage } from './farm'
import type { MeshFactory } from './island-meshes'
import type { Point } from './world'

const ripeShootScale = 1.38
const youngShootScale = 0.78

export function createFarm(meshes: MeshFactory, points: readonly Point[] = farmPlots, heightAt?: (point: Point) => number) {
  const { plots, dry, wet } = createFarmPlotModels(meshes, points, plotSize, heightAt)
  const vines = plots.map(({ root }, i) => gardenVines(meshes, root, i))
  const stages: string[] = []
  return (farm: readonly PlotStage[], beds?: readonly Bed[]) => {
    for (const [i, plot] of plots.entries()) {
      const stage = farm[i] ?? 'grass'
      const bed = beds?.[i]
      const crop = bed?.crop ?? 'carrot'
      const key = stage + crop + (bed?.dressed ? ' rich' : '')
      if (stages[i] === key) continue
      stages[i] = key
      vines[i](stage, bed)
      plot.earth.material = stage === 'grass' ? plot.initial : stage === 'watered' ? wet : dry
      plot.rows.setEnabled(stage !== 'grass')
      plot.shoots.setEnabled(crop === 'carrot' && (stage === 'planted' || stage === 'watered' || stage === 'ripe'))
      plot.shoots.scaling.y = stage === 'ripe' ? ripeShootScale : youngShootScale
      plot.crowns.setEnabled(stage === 'ripe')
    }
  }
}
