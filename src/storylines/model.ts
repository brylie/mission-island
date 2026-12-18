import type { WestTrackScene } from './west-track.ts'

// Plain values only. Workbench and the CLI consume the same graph.
export interface StoryPlace { name: string, x?: number, z?: number }
export interface StoryNode {
  id: string
  title: string
  kind: 'remark' | 'resident' | 'favor' | 'order' | 'career' | 'qualification' | 'task' | 'milestone' | 'choice' | 'outcome' | 'service' | 'activity' | 'mission' | 'event'
  resident?: string
  careers: string[]
  places: StoryPlace[]
  starts: string
  conditions: string[]
  completion: string
  timing: string
  repeat: boolean
  scope: 'crew' | 'personal'
  rewards: string[]
  source: string
  layoutSource?: string
  editable?: boolean
  script?: string
  priority?: number
  coins?: number
  trust?: number
  schedule?: { departs: number, returns: number, goesIn: number, wakes: number, bedtime: number, stepsOut?: number }
  gates?: OfferGates
  xp?: { track: string, amount?: number, threshold?: number }
}

export interface StoryEdge {
  from: string
  to: string
  kind: 'requires' | 'alternative' | 'contributes' | 'unlocks' | 'offers' | 'priority' | 'outcome' | 'recovery' | 'related'
  label: string
  // Edges in the same group at a target use the same rule. Independent groups all apply.
  group?: string
  mode?: 'all' | 'any' | 'count'
  count?: number
  signature?: string
}

export interface StoryGraph { nodes: StoryNode[], edges: StoryEdge[] }
export interface StoryDiagnostic { severity: 'error' | 'warning', path: string, message: string, id?: string }

export interface OfferGates {
  all: string[]
  any: string[]
  trust: number
  stop: 'any' | 'home' | 'work'
  from: number
  until: number
}

export interface StoryOffer {
  id: string
  resident: string
  title: string
  coins: number
  offer: string
  reminder: string
  detail: string
  next: string
  gates: OfferGates
  // New goods favors only. Built-in objectives and identity remain fixed.
  goods?: 'fish' | 'carrots'
  quantity?: number
}

export interface StoryRemark {
  id: string
  resident: string
  text: string
  related?: string[]
  weight?: number
  rain?: boolean
  hours?: [number, number]
  stop?: ('home' | 'work' | 'walking')[]
  tier?: ('stranger' | 'familiar' | 'trusted')[]
  standing?: ('steady' | 'wronged' | 'wary')[]
}

export interface StoryOrder { id: string, title: string, coins: number }
export interface StoryTours { rescue: string[], farming: string[] }
export interface GoldfinchLines {
  lead: string
  request: string
  thanks: string
  encounter: 'ines' | 'explore'
  concert: 'next-dawn' | 'on-report'
}
export interface StoryDraft {
  scenes: { 'goldfinch': GoldfinchLines, 'west-track': WestTrackScene }
  version: 1
  offers: StoryOffer[]
  remarks: StoryRemark[]
  tours: StoryTours
  board: StoryOrder[]
}
