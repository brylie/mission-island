import file from '../worlds/starter/storylines/goldfinch.json' with { type: 'json' }
import { nextDawn } from '../weather.ts'
import type { RoadSong } from '../goldfinch.ts'
import type { GoldfinchLines, StoryEdge } from './model.ts'

const maxSpeech = 160
const speech = ['lead', 'request', 'thanks']
const fields = [...speech, 'encounter', 'concert']

// The first version of the script specified only dialogue. Preserve the
// original timing even if the currently installed project has changed it.
export function upgradeScene(value: unknown) {
  if (value && typeof value === 'object' && !Array.isArray(value) && !('encounter' in value) && !('concert' in value)) {
    return { ...value, encounter: 'ines', concert: 'next-dawn' }
  }
  return value
}

export function validSpeech(line: unknown): line is string {
  return typeof line === 'string' && line.length <= maxSpeech && line.trim().length > 0
    && !/[\p{Cc}\p{Zl}\p{Zp}"“”{}]/u.test(line) && !/^['‘]|['’]$/u.test(line.trim())
}

export function validGoldfinch(value: unknown): value is GoldfinchLines {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== fields.length) return false
  if (!('encounter' in value) || (value.encounter !== 'ines' && value.encounter !== 'explore')) return false
  if (!('concert' in value) || (value.concert !== 'next-dawn' && value.concert !== 'on-report')) return false
  return speech.every((key) => {
    const line = (value as Record<string, unknown>)[key]
    return validSpeech(line)
  })
}

export function readGoldfinch(raw: unknown) {
  if (!raw || typeof raw !== 'object' || !('version' in raw) || raw.version !== 1
    || !('scene' in raw) || raw.scene !== 'goldfinch' || !('lines' in raw)
    || Object.keys(raw).some((key) => !['version', 'scene', 'encounter', 'concert', 'lines'].includes(key))
    || !raw.lines || typeof raw.lines !== 'object' || Object.keys(raw.lines).some((key) => !speech.includes(key))) throw new Error('Invalid Goldfinch scene.')
  const story = 'encounter' in raw && 'concert' in raw
    ? { ...raw.lines, encounter: raw.encounter, concert: raw.concert }
    : 'encounter' in raw || 'concert' in raw ? undefined : upgradeScene(raw.lines)
  if (!validGoldfinch(story)) throw new Error('Check Goldfinch encounter, concert and three unquoted lines.')
  return story
}

export const sceneFile = { 'goldfinch.json': file }
export const goldfinchLines = readGoldfinch(file)

// A saved encounter predating the lead (or begun in exploration mode) must
// remain playable. Do not write a fictitious conversation into the save.
export function searchKnown(song: RoadSong) {
  return song.told !== undefined || !!song.answered || !!song.found || !!song.driver || song.free !== undefined
}

type Gate = {
  from: string
  label: string
  met: (song: RoadSong, now: number) => boolean
}

// These transitions use the same host observations as the save. The game
// tests each gate, while the graph reads its predecessor and label.
export function goldfinchRules(scene: GoldfinchLines) {
  const wait = scene.concert === 'next-dawn'
  const lead = scene.encounter === 'ines' ? { from: 'goldfinch:lead', label: 'Ines asks for help', met: searchKnown } : undefined
  const gates = {
    'goldfinch:find': lead,
    'goldfinch:pickup': lead,
    'goldfinch:pull': { from: 'goldfinch:find', label: 'Find Nell', met: (song) => !!song.found },
    'ines-goldfinch': { from: 'goldfinch:pull', label: 'Cart free', met: (song) => song.free !== undefined },
    'goldfinch:duet': {
      from: 'ines-goldfinch',
      label: wait ? 'Next dawn' : 'On report',
      met: (song, now) => song.home !== undefined && now >= (wait ? nextDawn(song.home) : song.home),
    },
  } satisfies Record<string, Gate | undefined>
  function ready(id: keyof typeof gates, song: RoadSong, now: number) {
    return gates[id]?.met(song, now) ?? true
  }
  function links(): StoryEdge[] {
    return Object.entries(gates).flatMap(([to, gate]) => gate
      ? [{
          from: gate.from,
          to,
          label: gate.label,
          kind: to === 'goldfinch:pickup' || to === 'goldfinch:duet' ? 'unlocks' : 'requires',
        }]
      : [])
  }
  return { ready, links, needsLead: Boolean(lead), timing: wait ? 'From the dawn following the report to Ines' : 'As soon as the crew reports to Ines' }
}

export const goldfinchStory = goldfinchRules(goldfinchLines)
