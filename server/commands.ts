import { readPetals } from '../src/sailbloom.ts'
import { readDecision } from '../src/yard.ts'
import { patios, plotFor } from '../src/garden-sites.ts'
import { cleanCrewName, readAppearance } from '../src/crew-appearance.ts'
import { isClothingId } from '../src/clothing-catalog.ts'
import { isInteractionAction } from '../src/interaction-options.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { starterTools } from '../src/inventory.ts'
import { isJobId, type JobId } from '../src/jobs.ts'
import { isOddJobId } from '../src/odd-jobs.ts'
import type { ClientMessage, Input } from '../src/protocol.ts'
import { stopped } from './crew.ts'

export type CrewCommand =
  | Exclude<ClientMessage, { type: 'join' | 'take-job' }>
  | { type: 'take-job', id: JobId | undefined }

function readHeading(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.atan2(Math.sin(value), Math.cos(value)) : undefined
}

function readInput(raw: unknown): Input {
  if (!raw || typeof raw !== 'object') return stopped
  const { x, z, spray, aim, careful, sprint, brake, raiseRightHand, flightTurn, flightPitch, mask } = raw as Record<string, unknown>
  const axis = (value: unknown) => typeof value === 'number' && Number.isFinite(value)
    ? Math.max(-1, Math.min(1, value))
    : 0
  return {
    x: axis(x),
    z: axis(z),
    spray: spray === true,
    aim: readHeading(aim),
    careful: careful === true,
    sprint: sprint === true,
    brake: brake === true,
    raiseRightHand: raiseRightHand === true,
    flightTurn: axis(flightTurn),
    flightPitch: axis(flightPitch),
    ...(mask === 'dive' || mask === 'glide' || mask === 'hold' ? { mask } : {}),
  }
}

// A malformed choice is dropped rather than read as a bare press, which would run the default interaction.
function readChoice(raw: unknown) {
  if (!raw || typeof raw !== 'object') return null
  const { action, subject, favor } = raw as Record<string, unknown>
  if (!isInteractionAction(action)) return null
  if (subject !== undefined && (typeof subject !== 'number' || !Number.isSafeInteger(subject) || subject < 0)) return null
  if (favor !== undefined && (typeof favor !== 'string' || !favor)) return null
  return interactionChoice({ action, subject, favor })
}

// A binocular mark is a ground position. The host sets its height, so only finite x and z are read.
function readMark({ x, z }: Record<string, unknown>): CrewCommand | undefined {
  if (typeof x === 'number' && typeof z === 'number' && Number.isFinite(x) && Number.isFinite(z)) return { type: 'mark', x, z }
}

function readPress(raw: unknown): CrewCommand | undefined {
  if (raw === undefined) return { type: 'interact' }
  const choice = readChoice(raw)
  if (choice) return { type: 'interact', choice }
}

function planting(raw: unknown): CrewCommand | undefined {
  const move = readPetals(raw)
  if (move) return { type: 'sailbloom', move }
}

function readLayout(raw: unknown, home: unknown): CrewCommand | undefined {
  if (home !== undefined && (typeof home !== 'number' || !Number.isSafeInteger(home) || !patios[home])) return
  const decision = readDecision(raw, plotFor(home))
  if (decision) return { type: 'arrange', decision, ...(home !== undefined && { home }) }
}

function readPrimary({ phase, aim }: Record<string, unknown>): CrewCommand | undefined {
  if (phase === 'start' || phase === 'release' || phase === 'cancel') return { type: 'primary', phase, aim: readHeading(aim) }
}

function readVehicleCommand({ type, vehicle, signal }: Record<string, unknown>): CrewCommand | undefined {
  if (type === 'recover-vehicle' && (vehicle === 'flatbed' || vehicle === 'pickup' || vehicle === 'tractor')) return { type, vehicle }
  if (type === 'road-signal' && (signal === 'horn' || signal === 'lights' || signal === 'siren')) return { type, signal }
}

function readWork({ type, id }: Record<string, unknown>): CrewCommand | undefined {
  if (type === 'take-job') return { type, id: isJobId(id) ? id : undefined }
  if (type === 'take-odd-job' && isOddJobId(id)) return { type, id }
}

export function readCrewCommand(message: Record<string, unknown>): CrewCommand | undefined {
  switch (message.type) {
    case 'input':
      return { type: 'input', input: readInput(message.input) }
    case 'primary':
      return readPrimary(message)
    case 'sailbloom': {
      return planting(message.move)
    }
    case 'arrange':
      return readLayout(message.decision, message.home)
    case 'equip': {
      const item = starterTools.find((tool) => tool === message.item)
      if (item) return { type: 'equip', item }
      return
    }
    case 'appearance':
      return { type: 'appearance', appearance: readAppearance(message.appearance) }
    case 'crew-name':
      return { type: 'crew-name', name: cleanCrewName(message.name) }
    case 'take-job': case 'take-odd-job':
      return readWork(message)
    case 'buy-clothing':
      if (isClothingId(message.item)) return { type: message.type, item: message.item }
      return
    case 'interact':
      return readPress(message.choice)
    case 'recover-vehicle': case 'road-signal':
      return readVehicleCommand(message)
    case 'mark':
      return readMark(message)
    case 'buy-angler':
    case 'buy-seed':
    case 'seat':
    case 'jump':
    case 'respawn':
    case 'clear-mark':
    case 'set-aside':
      return { type: message.type }
  }
}
