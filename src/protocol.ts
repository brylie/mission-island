import type { Cup } from './interactions/tea.ts'
import type { Walk } from './curiosity-sites.ts'
import type { Sheets } from './windfish'
import type { LiveTrial, ScenarioSummary } from './live-checkpoints.ts'
import type { FreightTicket } from './ore-contracts'
import type { AviationState, FlightResult } from './aviation'
import type { DriftwoodFrame } from './simulation/driftwood-school'
import type { BiomeFrame } from './biome-model'
import type { Point, Pose, starterPay } from './world'
import type { CrewAppearance } from './crew-appearance'
import type { ClothingId } from './clothing-catalog'
import type { ChargeKind } from './charged-actions'
import type { InventoryItem } from './inventory'
import type { FarmPage } from './interactions/farm-stalls'
import type { Farmstead, FarmBasket, FarmEvent } from './farmstead'
import type { Goods, PlotStage } from './farm'
import type { Truck } from './truck-pose'
import type { DrivingXp, LearnerNotice, LearnerVehicleId, PracticeTourRecord } from './learner-vehicles'
import type { ItemKind } from './rescue-gear'
import type { JobBoardState, JobId } from './jobs'
import type { OddJobId, OddJobState } from './odd-jobs'
import type { GardenGate, GateRepair, GateStep } from './gate-repair'
import type { FavorReceipt, ResidentRecords } from './residents/trust'
import type { InteractionChoice } from './interaction-options'
import type { FishId } from './journal/fish'
import type { Journal } from './journal/journal'
import type { FerryRepair } from './ferry-repair'
import type { FarmOrderId, FarmWork } from './farm-orders'
import type { MaterialPockets, MaterialsWork, RepairMaterial } from './materials-work'
export type FishingResult = 'caught' | 'no-bite' | 'dry-cast' | 'boat-moving' | 'escaped' | 'line-snapped'
import type { IslandEvents, WildfireSize } from './wildfire.ts'

export interface Weather {
  hour: number
  rain: number
}

export interface Input {
  x: number
  z: number
  spray: boolean
  aim?: number
  careful: boolean
  sprint: boolean
  brake?: boolean
  raiseRightHand?: boolean
  flightTurn?: number
  flightPitch?: number
  mask?: 'glide' | 'dive' | 'hold'
}

export interface Player extends Pose {
  deliveryXp?: number
  // Career XP from Juniper Island learner vehicles, personal to the driver.
  drivingXp?: DrivingXp
  drivenCrates?: number[]
  freightTicket?: FreightTicket
  id: number
  name: string
  discoveries: string[]
  y: number
  grounded: boolean
  onBed: boolean
  truckSurface?: 'bed' | 'hood' | 'roof'
  reaching: boolean
  rightHandRaised: boolean
  appearance?: CrewAppearance
  appearanceBase?: number
  connected: boolean
  sleeping: boolean
  sitting?: number
  // A cup from the tea room counter. It never leaves the room.
  tea?: Cup
  swimming: boolean
  // A mask at the surface has depth zero. Absent without the lens.
  under?: number
  beacon?: { siren: boolean, elapsed: number }
  horn?: { at: number, chirp: boolean }
  seat: 'driver' | 'passenger' | 'port' | 'starboard' | null
  // Set while seated in a learner vehicle; a truck seat without it is the flatbed.
  vehicle?: LearnerVehicleId
  inventory: InventoryItem[]
  equipped: InventoryItem | null
  goods: Goods
  materials?: MaterialPockets
  seeds: number
  starterSeedClaimed?: boolean
  charge: { kind: ChargeKind, power: number } | null
  casting: { bobber: Point, elapsed: number, power: number, fight?: { progress: number, tension: number, pulling: boolean } } | null
  throwing: boolean
  rowing: boolean
  ownsAngler: boolean
  ownedClothes?: ClothingId[]
}

export interface Skiff extends Pose {
  speed: number
}

export interface Item extends Pose {
  id: number
  kind: ItemKind
  holder: number | null
  // Set while the item rides in its slot on a learner vehicle.
  stowed?: boolean
  onBed: boolean
  y: number
  rotation: { x: number, y: number, z: number, w: number } | null
  delivered: boolean
  spraying: boolean
  // An extinguisher's remaining contents, from 0 to 1. Missing means full.
  charge?: number
}

export type Mission = 'delivery' | 'fire' | 'complete'

export interface CultivationCue {
  sequence: number
  kind: 'hoe' | 'water' | 'harvest'
  plot: number
  actor: number
}

export interface Snapshot {
  canvasUp?: boolean
  sheets?: Sheets
  play?: import('./recreation').Playground
  handcart?: import('./goldfinch').Handcart
  mailboat?: import('./penny-post').Mailboat
  rig?: import('./boat-loft').Rig
  westCompanion?: number
  westSignal?: { bend: number, player: number }
  winch?: { driver: number, epoch: number, progress: number }
  greenLife?: import('./green-life').GreenLife
  music?: Record<number, { at: number, melody: number }>
  bellAt?: number
  // Motion time of the last pull on the school bell rope.
  schoolBell?: number
  playtest?: LiveTrial
  pier?: import('./simulation/pier-gulls').PierVisit[]
  forest?: import('./simulation/forest-life').ForestFrame
  frogs?: import('./animals/animal-behavior').AnimalSnapshot[]
  driftwood: DriftwoodFrame
  juniper: BiomeFrame
  type: 'state'
  crewCoins: number
  lastStarterPay?: keyof typeof starterPay
  players: Player[]
  truck: Truck
  vehicles: Record<LearnerVehicleId, Truck>
  // Each learner vehicle's next practice stop, shared by the crew.
  practice: Record<LearnerVehicleId, number>
  // The tour each index belongs to, and what its drivers have earned on it so far.
  practiceTours: Record<LearnerVehicleId, PracticeTourRecord>
  bellFloats?: Point[]
  skiff: Skiff
  items: Item[]
  mission: Mission
  fire: number
  lookoutFireClearedAt?: number
  events: IslandEvents
  farm: PlotStage[]
  farmWork: FarmWork
  farmstead: Farmstead
  basket?: FarmBasket
  cultivation?: CultivationCue[]
  weather: Weather
  islandTime: number
  dayMinutes?: number
  jobs: JobBoardState
  // Odd jobs and callouts. Always set by the host.
  oddJobs?: OddJobState
  gate: GardenGate
  gateRepair: GateRepair
  residents: ResidentRecords
  lastFavorPay?: FavorReceipt
  ferryRepair: FerryRepair
  materialsWork: MaterialsWork
  aviation: AviationState
  journal: Journal
  // Each crewmate's binocular mark. Shared live with the crew and never saved.
  marks: CrewMark[]
}

// A spot one crewmate marked through the binoculars, kept until they mark another, clear it or leave.
export interface CrewMark {
  playerId: number
  x: number
  y: number
  z: number
}

export type CrewMarkNotice =
  | { type: 'crew-mark', event: 'placed', playerId: number, x: number, z: number, fire?: true }
  | { type: 'crew-mark', event: 'cleared', playerId: number }
  | { type: 'crew-mark', event: 'refused', reason: 'reach' | 'busy' | 'no-mark' }

export type ServerMessage =
  | Snapshot
  | { type: 'rested' }
  | { type: 'walk-found', id: Walk }
  | { type: 'welcome', id: number, scenarios?: readonly ScenarioSummary[] }
  | { type: 'fishing-result', result: FishingResult, fish?: FishId }
  | { type: 'market-sale', coins: number }
  | { type: 'farm-pay', id: FarmOrderId, coins: number }
  | { type: 'barrow-returned' }
  | { type: 'farm-book', page: FarmPage }
  | { type: 'farm-news', text: string, coins: number, actor: number, returned?: true, crew?: true, learned?: string[], cause?: { event: FarmEvent, serial: number, at?: Point } }
  | { type: 'job-pay', coins: number, job: keyof typeof starterPay }
  | { type: 'order-pay', coins: number, id: JobId }
  | { type: 'order-unavailable' | 'starter-seed' | 'crew-note' | 'survey-sight' | 'ferry-tally' | 'open-wardrobe' | 'open-clothing-counter' }
  | { type: 'plan-yard' }
  | { type: 'yard-result', text: string, saved: boolean }
  | { type: 'green-shop' }
  | { type: 'open-piano', room: number }
  | { type: 'piano-key', room: number, note: number }
  | { type: 'green-news', text: string, post?: number, receipt?: true }
  | { type: 'resident-chat', resident: string }
  | { type: 'tide-staff', time: number }
  | { type: 'field-unavailable' }
  // A crewmate tried to wade into a stream in flood.
  | { type: 'stream-flood' }
  | { type: 'favor-accepted', resident: string, favor: string, playerId: number }
  | { type: 'favor-pay', resident: string, favor: string, coins: number, trust: number, restored: boolean }
  | { type: 'favor-report', resident: string, favor: string, playerId: number, result: 'honest' | 'broken', trust: number }
  | { type: 'gate-step', step: GateStep }
  | { type: 'materials-step', step: 'gathered' | 'inspected' | 'timber-checked' | 'qualified', material: RepairMaterial }
  | { type: 'materials-step', step: 'delivered', material: RepairMaterial, remaining: number }
  | { type: 'ferry-progress', kind: 'coins' | 'timber' | 'stone' | 'board', player: number, amount: number }
  | { type: 'ferry-order', crates: number }
  | { type: 'ferry-stage', stage: number }
  | { type: 'angler-purchase', result: ClothingPurchaseResult }
  | { type: 'clothing-purchase', item: ClothingId, result: ClothingPurchaseResult }
  | { type: 'flight-result', result: FlightResult, pilotId: number, aerial?: string[], recorded?: number }
  | { type: 'aerial-sighting', id: string }
  | WildfireNotice
  | OddJobNotice
  | CrewMarkNotice
  | LearnerNotice
  | { type: 'recover-vehicle', text: string }
  // A transient sound cue from host physics. Never saved; clients drop repeated or late IDs.
  | { type: 'crate-impact', id: string, item: number, x: number, y: number, z: number, strength: number, surface: 'ground' | 'bed' }
  | { type: 'full' | 'duplicate' }

export type OddJobNotice =
  | { type: 'odd-job', event: 'posted', count: number }
  | { type: 'odd-job', event: 'callout', id: OddJobId, site: number }
  | { type: 'odd-job', event: 'sign', id: OddJobId, site: number, direction: string }
  | { type: 'odd-job', event: 'heard', id: OddJobId, site: number, playerId: number, direction: string }
  | { type: 'odd-job', event: 'found', id: OddJobId, site: number, playerId: number }
  | { type: 'odd-job', event: 'bolted', id: OddJobId, playerId: number }
  | { type: 'odd-job', event: 'waiting', id: OddJobId, site: number }
  | { type: 'odd-job', event: 'settled', id: OddJobId }
  | { type: 'odd-job', event: 'taken' | 'aside', id: OddJobId, playerId: number }
  | { type: 'odd-job', event: 'done', id: OddJobId, coins: number, trust: number, level?: string }

export type WildfireNotice =
  | { type: 'wildfire', event: 'smoke' | 'burned-out' | 'rained-out', place: string, size: WildfireSize }
  | { type: 'wildfire', event: 'out', place: string, size: WildfireSize, coins: number }
  | { type: 'wildfire', event: 'spread', place: string, size: WildfireSize, burning: number }
  | { type: 'wildfire', event: 'line', place: string, degrees: number }
  | { type: 'wildfire', event: 'obscured', playerId: number }
  | { type: 'wildfire', event: 'located' | 'bearing', place: string, size: WildfireSize, degrees: number, direction: string, metres: number, playerId?: number }
  | { type: 'wildfire', event: 'clear', playerId: number }

export type ClothingPurchaseResult = 'rotated' | 'bought' | 'already-owned' | 'insufficient-funds' | 'away'

// Includes the appearance command envelope and every allowed fitting. Never send the file itself.
export const maxSocketPayloadBytes = 640
export type ClientMessage =
  | { type: 'sailbloom', move: import('./sailbloom').PetalMove }
  | { type: 'arrange', decision: import('./yard').Decision, home?: number }
  | { type: 'join', token: string }
  | { type: 'input', input: Input }
  | { type: 'appearance', appearance: CrewAppearance }
  | { type: 'crew-name', name: string }
  | { type: 'primary', phase: 'start' | 'release' | 'cancel', aim?: number }
  | { type: 'equip', item: InventoryItem }
  | { type: 'take-job', id: JobId }
  | { type: 'take-odd-job', id: OddJobId }
  | { type: 'set-aside' }
  | { type: 'buy-angler' | 'buy-seed' }
  | { type: 'buy-clothing', item: ClothingId }
  | { type: 'interact', choice?: InteractionChoice }
  | { type: 'road-signal', signal: 'horn' | 'lights' | 'siren' }
  | { type: 'seat' | 'jump' | 'respawn' }
  | { type: 'recover-vehicle', vehicle: 'flatbed' | LearnerVehicleId }
  | { type: 'mark', x: number, z: number }
  | { type: 'clear-mark' }
