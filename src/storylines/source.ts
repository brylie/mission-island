import bram from '../worlds/starter/storylines/bram.json' with { type: 'json' }
import ines from '../worlds/starter/storylines/ines.json' with { type: 'json' }
import kit from '../worlds/starter/storylines/kit.json' with { type: 'json' }
import mara from '../worlds/starter/storylines/mara.json' with { type: 'json' }
import tove from '../worlds/starter/storylines/tove.json' with { type: 'json' }
import wren from '../worlds/starter/storylines/wren.json' with { type: 'json' }
import type { StoryDraft, StoryOffer } from './model.ts'

const headerFields = 3
const files = { 'mara.json': mara, 'wren.json': wren, 'ines.json': ines, 'bram.json': bram, 'tove.json': tove, 'kit.json': kit }
export const storyFilenames = Object.freeze(Object.keys(files))

// Only these six direct children can be read or written. Neither the file's
// resident nor an offer id can supply a path. Full validation follows assembly
// so dependencies can refer to an offer belonging to a different resident.
function readOffers(filename: string, value: unknown): StoryOffer[] {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== headerFields
    || !('version' in value) || value.version !== 1
    || !('resident' in value) || value.resident !== filename.split('.')[0]
    || !('offers' in value) || !Array.isArray(value.offers)) throw new Error('Invalid resident or format in ' + filename)
  const resident = value.resident
  return (value.offers as unknown[]).map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row) || 'resident' in row) throw new Error('Invalid offer in ' + filename)
    return { ...row, resident } as StoryOffer
  })
}

export function assemble(filesByName: Record<string, unknown>): StoryDraft {
  if (Object.keys(filesByName).length !== storyFilenames.length) throw new Error('Supply every resident file exactly once.')
  return { version: 1, offers: storyFilenames.flatMap((name) => readOffers(name, filesByName[name])) }
}

export const source = assemble(files)

export function offerFields({ title, coins, offer, reminder, detail, next, gates }: StoryOffer) {
  return { title, coins, offer, reminder, detail, next, gates }
}

export function authoredOffer(id: string) {
  const row = source.offers.find((entry) => entry.id === id)
  if (!row) throw new Error('Missing resident offer ' + id)
  return { id, trust: 1, ...offerFields(row) }
}
