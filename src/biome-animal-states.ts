import type { BiomeBehavior } from './biome-model.ts'

// Which animal-kit state poses each thing the Juniper Hollow simulation says an animal is doing
// (docs/craft/animal-kit.md). A hare heading for food hops as it does when wandering.
export const biomeAnimalStates = {
  wandering: 'wandering',
  seeking: 'wandering',
  grazing: 'grazing',
  fleeing: 'fleeing',
  sheltering: 'sheltering',
  patrolling: 'patrolling',
  chasing: 'chasing',
  watching: 'watching',
} as const satisfies Record<BiomeBehavior, string>
