import { farmyard } from './layout/sites.ts'

const produceCounterX = 37.9
const produceCounterZ = 7.8
const half = 0.5
export const produceCounter = { x: produceCounterX, z: produceCounterZ }
export const barrowPickup = { ...farmyard.stand, heading: Math.PI * half }
export const barrowPickupName = 'Island Farm barrow stand'
