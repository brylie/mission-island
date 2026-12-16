import { storyResidents } from '../../storylines/authoring.ts'

export const starterResidents = storyResidents()

export function starterResident(id: string) {
  return starterResidents.find((resident) => resident.id === id)
}
