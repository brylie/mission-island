const maxCoins = 100

// Authored offers and agreements in a save use the same crew payment range.
export function isStoryPay(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= maxCoins
}
