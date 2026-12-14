import { goldfinch as g, organKit } from '../src/assets/geometry/goldfinch.ts'
import { cleanCrewName } from '../src/crew-appearance.ts'
import type { RoadSong, Singer } from '../src/goldfinch.ts'
import type { Snapshot } from '../src/protocol.ts'
import { crewHomes } from '../src/world.ts'
import { firstConcert, ines } from '../src/worlds/starter/residents/ines.ts'

const slot = (id: number) => Number.isInteger(id) && Boolean(crewHomes[id])
function signer(person: Singer) {
  return Boolean(person && typeof person === 'object' && slot(person.id) && person.name && cleanCrewName(person.name) === person.name)
}
function order(song: RoadSong, now: number) {
  const { free, home, along, across } = song
  if (!Number.isFinite(along) || along < 0 || !Number.isFinite(across) || Math.abs(across) > g.spread) return false
  if (free === undefined) return home === undefined && along < g.stage
  if (!Number.isFinite(free) || free < 0 || free > now || along !== g.stage || !song.hands.length) return false
  return home === undefined || (Number.isFinite(home) && home >= free && home <= now && song.told !== undefined)
}

function tracks({ along, trail }: RoadSong) {
  if (trail === undefined) return true
  if (!Array.isArray(trail) || (trail.length - 1) * g.mark.gap > Math.min(along, organKit.ruts.start)) return false
  return trail.every((n) => Number.isInteger(n) && Math.abs(n) <= g.mark.precision * g.spread)
}

export function validSong(value: unknown, now: number) {
  if (value === undefined) return true
  if (!value || Array.isArray(value) || typeof value !== 'object') return false
  const song = value as RoadSong
  const { told, found, answered, driver, hands, line, duet, along, across } = song
  if (told !== undefined && !slot(told)) return false
  if (![found, answered, driver, line].every((person) => person === undefined || signer(person))) return false
  if (!Array.isArray(hands) || hands.length > crewHomes.length || !hands.every(signer) || new Set(hands.map((p) => p.id)).size !== hands.length) return false
  if (duet !== undefined && (duet !== true || hands.length !== crewHomes.length)) return false
  if ((line || hands.length || along || across) && !found) return false
  if (!tracks(song)) return false
  return order(song, now)
}

export function concertPaid(residents: Snapshot['residents'], record?: RoadSong) {
  const ledger = residents[ines.id]
  return ledger?.active !== firstConcert.id && Boolean(ledger?.kept.includes(firstConcert.id)) === (record?.home !== undefined)
}
