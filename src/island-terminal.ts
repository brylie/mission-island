import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import { packetOffice } from './assets/packet-office'
import type { Point } from './world'
import { createFerryTerminalModel } from './assets/ferry-terminal'
import { deckSolids, ferryServiceRestored, ferryStages, initialFerryRepair, stageNeeds } from './ferry-repair'
import type { MeshFactory } from './island-meshes'
import type { Snapshot } from './protocol'

const deckedStage = 2
const maxCoins = Math.max(...ferryStages.map(({ coins }) => coins))
const maxCrates = Math.max(...ferryStages.map(({ crates }) => crates))

function showSwatch(options: Mesh[], index: number) {
  options.forEach((mesh, i) => void mesh.setEnabled(i === index))
}

export function createFerryTerminal(meshes: MeshFactory) {
  const { down, raised, stages, signs, board, stackedTimber, flags } = createFerryTerminalModel(meshes, deckSolids, {
    stages: ferryStages.length,
    coins: maxCoins,
    crates: maxCrates,
  })
  const office = packetOffice(meshes, flags)
  const { pips, coins, crates, firstCrewSwatch, completedSwatch } = board

  function owners(ledger: number[], needed: number, length: number) {
    const slots = ledger.flatMap((amount, slot) => Array.from({ length: amount }, () => slot + firstCrewSwatch))
    return Array.from({ length }, (_, i) => i < slots.length ? slots[i] : i < needed ? 1 : 0)
  }

  function updateTally(state: Pick<Snapshot, 'ferryRepair'>) {
    const { ferryRepair } = state
    const needs = stageNeeds(state)
    const ledger = ferryRepair.ledger[ferryRepair.stage]
    pips.forEach((options, i) => void showSwatch(options, i < ferryRepair.stage ? completedSwatch : i === ferryRepair.stage ? 1 : 0))
    const coinCells = needs && ledger ? owners(ledger.coins, needs.coins, maxCoins) : coins.map(() => completedSwatch)
    const crateCells = needs && ledger ? owners(ledger.crates, needs.crates, maxCrates) : crates.map(() => completedSwatch)
    coins.forEach((options, i) => void showSwatch(options, coinCells[i]))
    crates.forEach((options, i) => void showSwatch(options, crateCells[i]))
  }

  let shown = ''

  let livery: readonly number[] | undefined
  function update(state: Pick<Snapshot, 'ferryRepair' | 'greenLife'>) {
    livery = state.greenLife?.lantern?.flags
    const { stage, ledger, haul, tune } = state.ferryRepair
    const opening = tune?.first?.map(({ bell }) => bell).join('')
    const latest = tune?.refrain?.map(({ bell }) => bell).join('')
    const key = `${stage}:${haul}:${JSON.stringify(ledger)}:${opening}:${latest}`
    if (key === shown) return
    shown = key
    const restored = ferryServiceRestored(state)
    down.setEnabled(!restored)
    raised.setEnabled(restored)
    stages.broken.setEnabled(stage === 0)
    stages.braced.setEnabled(stage >= 1)
    stages.scaffold.setEnabled(stage >= 1 && !restored)
    stages.decked.setEnabled(stage >= deckedStage)
    signs.soon.setEnabled(stage === deckedStage)
    signs.open.setEnabled(restored)
    stages.lights.setEnabled(restored)
    signs.lit.setEnabled(restored)
    signs.dark.setEnabled(!restored)
    office.set(state.ferryRepair)
    updateTally(state)
    const stacked = stageNeeds(state)?.cratesGiven ?? 0
    stackedTimber.forEach(({ freight, timberWork, stoneWork }, i) => {
      const part = ledger[stage]?.fitted?.[i]?.material
      freight.setEnabled(i < stacked && !part)
      timberWork.setEnabled(part === 'timber')
      stoneWork.setEnabled(part === 'stone')
    })
  }

  update(initialFerryRepair())
  function illuminate(light: number, camera: Point, time: number) {
    office.shine(light, camera, time, livery)
    signs.illuminate(light, camera)
    stages.illuminate(light, camera)
  }
  return { update, illuminate }
}
