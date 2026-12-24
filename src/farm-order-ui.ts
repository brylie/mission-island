import { farmyard } from './worlds/starter/layout/sites'
import { farmOrders, farmOrderStatus, type FarmWork } from './farm-orders'
import { waitsForSun } from './farm-week'
import { openSpots } from './interactions/farm-jobs'
import type { ServerMessage, Snapshot } from './protocol'
import { barrowPickupName, produceCounter } from './worlds/starter/farm-order-sites'

const counterMarkerRadius = 5
const barrowMarkerBorderRadius = 5.5
const barrowMarkerFillRadius = 3.4
const jobMarkerBorderRadius = 3.9
const jobMarkerFillRadius = 2.4

export function updateFarmHud(element: HTMLElement, orders: FarmWork) {
  const text = farmOrderStatus(orders)
  if (element.textContent !== text) element.textContent = text
  element.hidden = text === ''
}

export function farmFeedback(message: Extract<ServerMessage, { type: 'farm-pay' | 'barrow-returned' }>) {
  if (message.type !== 'farm-pay') return {
    key: '',
    label: `Barrow returned to the ${barrowPickupName}`,
  }
  return { key: `+${message.coins} coins`, label: `${farmOrders[message.id].title} complete · Crew bank` }
}

export function drawFarmMap({ farmWork, farmstead, basket }: Snapshot, dot: (x: number, z: number, color: string, radius: number) => void) {
  const { progress, barrow } = farmWork
  // One dot for each unfinished spot of today's odd jobs.
  for (const job of farmstead?.week.slate ?? []) {
    if (waitsForSun(job, farmstead.week.day)) continue
    for (const { at } of openSpots(job)) {
      dot(at.x, at.z, '#3b2413', jobMarkerBorderRadius)
      dot(at.x, at.z, '#f28a3c', jobMarkerFillRadius)
    }
  }
  if (basket) {
    const spot = 'parked' in basket ? basket.parked : 'goods' in basket ? farmyard.stall : farmyard.compost
    dot(spot.x, spot.z, '#173d32', barrowMarkerBorderRadius)
    dot(spot.x, spot.z, '#fcdb73', barrowMarkerFillRadius)
  }
  if (progress.stage === 'starter' || progress.stage === 'harvest') dot(produceCounter.x, produceCounter.z, '#f3bd78', counterMarkerRadius)
  if (barrow) {
    dot(barrow.x, barrow.z, '#234244', barrowMarkerBorderRadius)
    dot(barrow.x, barrow.z, '#f3bd78', barrowMarkerFillRadius)
  }
}
