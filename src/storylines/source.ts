import { readWestTrack, westFile } from './west-track.ts'
import { boardFile, readBoard } from './board.ts'
import { readTour, tourFiles } from './tours.ts'
import { readGoldfinch, sceneFile } from './scenes.ts'
import bramTalk from '../worlds/starter/storylines/bram-talk.json' with { type: 'json' }
import inesTalk from '../worlds/starter/storylines/ines-talk.json' with { type: 'json' }
import islandTalk from '../worlds/starter/storylines/island-talk.json' with { type: 'json' }
import kitTalk from '../worlds/starter/storylines/kit-talk.json' with { type: 'json' }
import maraTalk from '../worlds/starter/storylines/mara-talk.json' with { type: 'json' }
import toveTalk from '../worlds/starter/storylines/tove-talk.json' with { type: 'json' }
import wrenTalk from '../worlds/starter/storylines/wren-talk.json' with { type: 'json' }
import bram from '../worlds/starter/storylines/bram.json' with { type: 'json' }
import ines from '../worlds/starter/storylines/ines.json' with { type: 'json' }
import kit from '../worlds/starter/storylines/kit.json' with { type: 'json' }
import mara from '../worlds/starter/storylines/mara.json' with { type: 'json' }
import tove from '../worlds/starter/storylines/tove.json' with { type: 'json' }
import wren from '../worlds/starter/storylines/wren.json' with { type: 'json' }
import type { StoryDraft, StoryOffer, StoryRemark } from './model.ts'

const headerFields = 3
const offers = { 'mara.json': mara, 'wren.json': wren, 'ines.json': ines, 'bram.json': bram, 'tove.json': tove, 'kit.json': kit }
const talk = {
  'mara-talk.json': maraTalk,
  'wren-talk.json': wrenTalk,
  'ines-talk.json': inesTalk,
  'bram-talk.json': bramTalk,
  'tove-talk.json': toveTalk,
  'kit-talk.json': kitTalk,
  'island-talk.json': islandTalk,
}
const files = { ...offers, ...talk, ...tourFiles, ...boardFile, ...sceneFile, ...westFile }
export const storyFilenames = Object.freeze(Object.keys(files))

// Fixed filenames only. Related moments can belong to a different resident,
// so the whole set is validated after assembly.
function readRows<T>(filename: string, raw: unknown, key: 'remarks' | 'offers'): T[] {
  const value = raw as Record<string, unknown>
  const resident = filename.split(/[-.]/)[0]
  if (!value || typeof value !== 'object' || Object.keys(value).length !== headerFields
    || value.version !== 1 || value.resident !== resident || !Array.isArray(value[key])) throw new Error('Invalid resident or format in ' + filename)
  return (value[key] as unknown[]).map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row) || 'resident' in row) throw new Error('Invalid entry in ' + filename)
    return { ...row, resident } as T
  })
}

export function assemble(files: Record<string, unknown>): StoryDraft {
  if (Object.keys(files).length !== storyFilenames.length) throw new Error('Supply every story file exactly once.')
  return {
    version: 1,
    tours: { rescue: readTour('rescue', files['rescue-tour.json']), farming: readTour('farming', files['farming-tour.json']) },
    board: readBoard(files['board.json']),
    scenes: { 'goldfinch': readGoldfinch(files['goldfinch.json']), 'west-track': readWestTrack(files['west-track.json']) },
    offers: Object.keys(offers).flatMap((name) => readRows<StoryOffer>(name, files[name], 'offers')),
    remarks: Object.keys(talk).flatMap((name) => readRows<StoryRemark>(name, files[name], 'remarks')),
  }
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
