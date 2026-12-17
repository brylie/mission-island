import { storyResidents } from '../../storylines/runtime.ts'

export const starterResidents = storyResidents()

export function starterResident(id: string) {
  return starterResidents.find((resident) => resident.id === id)
}
