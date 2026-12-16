import { hoursPerDay } from '../weather.ts'
import { remarkScripts } from '../worlds/starter/island-remarks.ts'
import type { StoryDiagnostic, StoryDraft, StoryRemark } from './model.ts'

const maxLines = 512
const maxText = 160
const maxLinks = 8
const maxWeight = 10
const twoHours = 2
const fields = ['id', 'resident', 'text', 'weight', 'rain', 'hours', 'stop', 'tier', 'standing', 'related']

function subset(value: unknown, choices: string[]) {
  return Array.isArray(value) && value.length > 0 && value.length <= choices.length
    && new Set(value).size === value.length && value.every((item) => typeof item === 'string' && choices.includes(item))
}

function hours(value: unknown) {
  if (!Array.isArray(value) || value.length !== twoHours || !value.every(Number.isInteger)) return false
  const [from, to] = value as number[]
  return from >= 0 && from < hoursPerDay && to >= 0 && to <= hoursPerDay && from !== to
}

function related(value: unknown, id: string) {
  return Array.isArray(value) && value.length <= maxLinks && new Set(value).size === value.length
    && value.every((key) => typeof key === 'string' && key.length > 0 && key !== 'remark:' + id)
}

function filters(line: StoryRemark) {
  if ('rain' in line && typeof line.rain !== 'boolean') return 'Rain must be true or false.'
  if ('weight' in line && (!Number.isInteger(line.weight) || line.weight! < 1 || line.weight! > maxWeight)) return 'Use a whole weight from 1 to 10.'
  if ('hours' in line && !hours(line.hours)) return 'Use two different whole hours. Start before 24 and end by 24.'
  if ('stop' in line && !subset(line.stop, ['home', 'walking', 'work'])) return 'Check the visit stops.'
  if ('tier' in line && !subset(line.tier, ['stranger', 'familiar', 'trusted'])) return 'Check the trust tiers.'
  if ('standing' in line && !subset(line.standing, ['steady', 'wronged', 'wary'])) return 'Check the crew standing.'
  if ('related' in line && !related(line.related, line.id)) return 'Link to up to eight distinct other moments.'
}

function speech(text: unknown) {
  return typeof text === 'string' && text.trim().length > 0 && text.length <= maxText
    && !/[\p{Cc}\p{Zl}\p{Zp}{}]/u.test(text.replace(/\{(?:listener|hello|today|sky)\}/g, ''))
}

function problem(line: StoryRemark, ids: Set<string>, owners: Set<string>) {
  if (!line || typeof line !== 'object' || Object.keys(line).some((key) => !fields.includes(key))) return 'Unexpected small talk fields.'
  if (!owners.has(line.resident)) return 'Unknown speaker.'
  if (typeof line.id !== 'string' || line.id.length > maxId || !/^[a-z][a-z0-9-]+$/.test(line.id) || !line.id.startsWith(line.resident + '-')
    || line.id.includes('--') || line.id.endsWith('-')) return 'Use a lowercase id beginning with the speaker and a hyphen.'
  if (ids.has(line.id)) return 'Duplicate line id.'
  if (!speech(line.text)) return 'Write one line up to 160 characters. Use only {hello}, {listener}, {today} or {sky}.'
  return filters(line)
}

const maxId = 48

export function validateRemarks(value: unknown, published: StoryDraft, residents: string[]): StoryDiagnostic[] {
  const owners = new Set(['island', ...residents])
  if (!Array.isArray(value) || value.length > maxLines) return [{ severity: 'error', path: 'remarks', message: 'Supply up to 512 lines.' }]
  const errors: StoryDiagnostic[] = []
  const ids = new Set<string>()
  const texts = new Set<string>()
  for (const [index, line] of (value as StoryRemark[]).entries()) {
    const message = problem(line, ids, owners)
    if (message) {
      errors.push({ severity: 'error', path: 'remarks.' + index, message })
      continue
    }
    const key = line.resident + ':' + line.text.trim()
    if (texts.has(key)) errors.push({ severity: 'error', path: 'remarks.' + index, message: 'This speaker already has that line.' })
    ids.add(line.id)
    texts.add(key)
  }
  for (const id of new Set([...Object.keys(remarkScripts), ...published.remarks.map((line) => line.id)])) {
    if (!ids.has(id)) errors.push({ severity: 'error', path: 'remarks', message: 'Keep published line ' + id })
  }
  return errors
}
