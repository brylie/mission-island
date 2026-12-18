import file from '../worlds/starter/storylines/west-track.json' with { type: 'json' }
import { dawnHour, hoursPerHalfDay } from '../weather.ts'
import { availability, validWindow, type EpisodeWindow } from './episode.ts'
import { validSpeech } from './scenes.ts'

export const westLineLabels = {
  road: 'Clear the bend',
  lead: 'Kit’s bundle',
  first: 'Pine Elbow',
  second: 'Rock Turn',
  wait: 'Both sails tied',
  busy: 'Another outing',
  call: 'Jo calls at dusk',
  meet: 'Meet Jo at the split pine',
  guide: 'Lead Jo to the shelter',
  signal: 'Signal Jo from a sail',
  patrol: 'Patrol report',
  practice: 'Daylight walk',
  thanks: 'Jo’s photograph',
}

export type WestTrackStep = keyof typeof westLineLabels
export type WestTrackScene = Record<WestTrackStep, string> & EpisodeWindow & { walks: 'either' | 'patrol' }
export const westSteps = Object.keys(westLineLabels) as WestTrackStep[]
export const daylightWalk = { from: dawnHour, until: dawnHour + hoursPerHalfDay, dawns: 0 }
const maxDawns = 30
const settings = ['walks', 'dawns', 'from', 'until']
const fileKeys = ['version', 'scene', 'lines', ...settings]

export function westTrackError(value: unknown) {
  const scene = value as WestTrackScene
  if (!scene || typeof scene !== 'object' || Object.keys(scene).length !== westSteps.length + settings.length
    || !westSteps.every((key) => validSpeech(scene[key]))) return 'Keep all West track lines. Use up to 160 characters per line without quotes.'
  if (scene.walks !== 'either' && scene.walks !== 'patrol') return 'Offer walks after either outcome or after patrol.'
  if (!validWindow(scene) || scene.dawns < 1 || scene.dawns > maxDawns || scene.from < daylightWalk.until) return 'Wait 1 to 30 whole dawns. Use whole hours from 18 to 24 with the end later than the start.'
}

export function readWestTrack(raw: unknown) {
  const entry = raw as typeof file
  if (!entry || entry.version !== 1 || entry.scene !== 'west-track' || Object.keys(entry).some((key) => !fileKeys.includes(key))
    || !entry.lines || typeof entry.lines !== 'object' || Object.keys(entry.lines).length !== westSteps.length) throw new Error('Invalid West track scene.')
  const { dawns, from, until, walks, lines } = entry
  const scene = { ...lines, dawns, from, until, walks }
  const error = westTrackError(scene)
  if (error) throw new Error(error)
  return scene as WestTrackScene
}

export const westFile = { 'west-track.json': file }
export const westTrack = readWestTrack(file)

export interface WestTrackFacts {
  roadClear: boolean
  invited: boolean
  markers: 0 | 1 | typeof requiredMarkers
  dawns: number
  hour: number
  busy: boolean
  signaling?: boolean
  phase: 'idle' | 'help' | 'practice' | 'guiding' | 'patrol' | 'done'
}

const requiredMarkers = 2
export const preparations = [
  { step: 'road', met: (visit: WestTrackFacts) => visit.roadClear },
  { step: 'lead', met: (visit: WestTrackFacts) => visit.invited },
  { step: 'first', met: (visit: WestTrackFacts) => visit.markers > 0 },
  { step: 'second', met: (visit: WestTrackFacts) => visit.markers === requiredMarkers },
] as const

export function practiceAllowed(story: WestTrackScene, ending: 'patrol' | 'done') {
  return ending === 'patrol' || story.walks === 'either'
}

export function westTrackStep(facts: WestTrackFacts, story = westTrack) {
  const show = (step: WestTrackStep, reason = '') => ({ step, line: story[step], reason })
  switch (facts.phase) {
    case 'help':
    case 'practice': return show('meet')
    case 'guiding': return show(facts.signaling ? 'signal' : 'guide')
    case 'patrol':
    case 'done': {
      if (!practiceAllowed(story, facts.phase)) return show('thanks')
      const walk = availability(daylightWalk, facts)
      if (walk.blocked === 'wait') return show(facts.phase === 'done' ? 'thanks' : 'patrol', walk.reason)
      return show(walk.blocked ? 'busy' : 'practice', walk.reason)
    }
    case 'idle': {
      const next = preparations.find(({ met }) => !met(facts))
      if (next) return show(next.step)
      const call = availability(story, facts)
      return show(call.blocked === 'wait' ? 'wait' : call.blocked ? 'busy' : 'call', call.reason)
    }
  }
}
