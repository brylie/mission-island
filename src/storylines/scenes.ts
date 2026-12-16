import file from '../worlds/starter/storylines/goldfinch.json' with { type: 'json' }
import type { GoldfinchLines } from './model.ts'

const maxSpeech = 160
const headerFields = 3
const fields = ['lead', 'request', 'thanks']

export function validGoldfinch(value: unknown): value is GoldfinchLines {
  if (!value || typeof value !== 'object' || Object.keys(value).length !== fields.length) return false
  return fields.every((key) => {
    const line = (value as Record<string, unknown>)[key]
    return typeof line === 'string' && line.length <= maxSpeech && line.trim().length > 0
      && !/[\p{Cc}\p{Zl}\p{Zp}"“”{}]/u.test(line) && !/^['‘]|['’]$/u.test(line.trim())
  })
}

export function readGoldfinch(raw: unknown) {
  if (!raw || typeof raw !== 'object' || Object.keys(raw).length !== headerFields || !('version' in raw) || raw.version !== 1
    || !('scene' in raw) || raw.scene !== 'goldfinch' || !('lines' in raw) || !validGoldfinch(raw.lines)) throw new Error('Invalid Goldfinch scene.')
  return raw.lines
}

export const sceneFile = { 'goldfinch.json': file }
export const goldfinchLines = readGoldfinch(file)
