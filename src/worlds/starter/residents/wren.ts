import { authoredOffer } from '../../../storylines/source.ts'
import { gateFavor, gateMendedStage, gateRepairGuide, wrenLendsToolbox, wrenLines } from '../../../gate-repair.ts'
import { swellFavor, swellGuide } from '../../../gate-swell.ts'
import { gatheringAdvice, materialsGuide, materialsOpen } from '../../../materials-work.ts'
import type { ConversationContext, FavorDefinition, ResidentDefinition } from '../../../residents/definition.ts'
import { trustedThreshold } from '../../../residents/trust.ts'
import { repairSite } from '../materials.ts'
import { wrenSchedule } from './wren-route.ts'
import { wrenRemarks } from './remarks.ts'

const pathEdgingRewardCoins = 5
const gateRepairRewardCoins = 5
const requestedFishCount = 2
const requestedCarrotCount = 2

// A broken promise and a swollen gate come before anything else Wren has to say.
function urgentLines({ state, standing }: ConversationContext): [string, string] | undefined {
  if (standing === 'wronged') {
    return ['“You told me it swung clear. It caught halfway and I had to go round the back again.”', '“If it still catches, you can borrow my toolbox just for this repair. Tell me how the final swing goes.”']
  }
  if (state.gateRepair.swelling) {
    return ['“I’m going round the back again until the gate’s sorted. Wet timber, there’s nothing for it.”', '“Take the plane slowly along the bottom edge. A little at a time, then try the swing.”']
  }
}

// How Wren speaks once the crew's word has been tested: wary after amends, warm once relied on.
function trustLines({ standing, forgiven, tier }: ConversationContext): [string, string] | undefined {
  if (standing === 'wary') {
    return ['“The gate swings properly now, thank you. I’ll still come and look at the next job myself, if you don’t mind.”', '“It’s nothing personal. I just like to see things for myself for a while.”']
  }
  if (forgiven > 0 && tier === 'trusted') {
    return ['“I’ve stopped checking your work. You’ve kept your word, and that counts for a lot.”', '“The toolbox is on my bench whenever something needs mending. Take it without asking.”']
  }
  if (tier === 'trusted') {
    return ['“My favorite crew! Everything you’ve mended for me is still holding.”', '“The toolbox is on my bench whenever you need it. Take it without asking.”']
  }
}

// While the ferry path repair is under way, Wren's advice is what the crew needs next.
function materialsAdvice({ state, kept }: ConversationContext) {
  if (!materialsOpen(state) || kept.includes(repairSupplyFavor.id)) return undefined
  const { checkout, request } = state.materialsWork
  if (checkout === 'timber') return '“Could you help with the ferry path next? Bring me one piece of marked windfall from Meadow Slope Path. Leave it on my sample tray by the bench.”'
  if (checkout === 'stone') return `“${gatheringAdvice.stone} Look beside Splitstone Strand and bring me one sample.”`
  return request
    ? `“Bring the ${request.material} right to the edging beside my bench.”`
    : '“You’re both checked out now. At the edging beside my bench, you can choose timber or stone to finish the path.”'
}

// A broken promise or a swollen gate comes first. Otherwise Wren greets the crew as their trust stands,
// and gives directions for the ferry path while that repair is under way.
function lines(context: ConversationContext): [string, string] {
  const urgent = urgentLines(context)
  if (urgent) return urgent
  const [greeting, advice] = trustLines(context) ?? gateLines(context)
  return [greeting, materialsAdvice(context) ?? advice]
}

function gateLines({ state, kept }: ConversationContext): [string, string] {
  const [greeting, advice] = wrenLines(state, kept)
  return materialsOpen(state) && kept.includes(repairSupplyFavor.id)
    ? [greeting, '“Have a look at the edging you put in by the ferry path. The marked sources are there whenever we need more.”']
    : [greeting, advice]
}

export const repairSupplyFavor: FavorDefinition = {
  id: 'wren-edging',
  title: repairSite.name,
  coins: pathEdgingRewardCoins,
  trust: 1,
  kind: { custom: true },
  conditions: [{
    after: gateFavor,
    label: 'Mend the gate. Return timber then stone samples to qualify.',
    test: (state) => materialsOpen(state) && state.materialsWork.checkout === 'qualified',
  }],
  offer: '',
  reminder: '',
  detail: '',
  next: '',
  guide: materialsGuide,
  listed: materialsOpen,
}

// The pie and the soup are the favors that rebuild trust after the swollen gate, so they wait for it.
export const benchLunchFavor = 'wren-bench-lunch'

// Wren mends things at the bench by the ferry freight yard and lives in the lilac-roofed cottage.
// The garden gate is a custom favor: talking accepts it, and its steps live in the gate repair.
// The swollen gate is checked in the world and finished by reporting back, so it can break a promise.
export const wren: ResidentDefinition = {
  id: 'wren',
  identity: { name: 'Wren', role: 'Neighbor' },
  appearance: { look: { face: 'long', eyes: 'lifted', brows: 'arch', mouth: 'full', nose: 'broad', uniform: 'default', skin: 'deep', iris: 'amber', shirt: 'coral', hair: 'bun', hairColor: 'black', hat: 'none', trousers: 'sand' } },
  schedule: wrenSchedule,
  extraAfter: swellFavor,
  conversation: { lines },
  remarks: wrenRemarks,
  favors: [{
    id: gateFavor,
    title: 'Wren’s gate',
    coins: gateRepairRewardCoins,
    trust: 1,
    kind: { custom: true },
    conditions: [{ label: 'The garden gate is sagging.', test: (state) => state.gateRepair.stage === 'sagging' }],
    offer: '',
    reminder: '',
    detail: '',
    next: '',
    guide: gateRepairGuide,
    // The gate stays in the crew guide from the first lead until it settles.
    listed: (state) => !state.gateRepair.swelling && !state.residents.wren?.kept.includes(swellFavor),
  // The edging needs the crew's materials checkout, so a crew that has worked for it hears about it first.
  }, repairSupplyFavor, {
    ...authoredOffer(benchLunchFavor),
    kind: { goods: 'carrots', quantity: 1 },
    requires: [repairSupplyFavor.id],
    conditions: [{
      label: 'Before completing the swollen gate.',
      test: (state) => !state.residents.wren?.kept.includes(swellFavor),
    }],
  }, {
    ...authoredOffer(swellFavor),
    kind: { check: true },
    minimumTrust: trustedThreshold,
    conditions: [{
      after: gateFavor,
      label: 'A dawn has passed after repair and Wren will lend the toolbox.',
      test: (state) => gateMendedStage(state) === 'settled' && wrenLendsToolbox(state),
    }],
    guide(state, player) {
      const guide = swellGuide(state, player)
      return { title: this.title, detail: this.detail || guide.detail, next: this.next || guide.next }
    },
    report: {
      question: '“So, does it swing clear now?”',
      sound: 'Tell Wren it swings clear',
      fault: 'Tell Wren it still catches',
      found: { sound: 'Your crew’s last swing went clear.', fault: 'Your crew’s last swing caught on the swollen edge.' },
    },
  }, {
    ...authoredOffer('wren-pie'),
    kind: { goods: 'fish', quantity: requestedFishCount },
    requires: [swellFavor],
  }, {
    ...authoredOffer('wren-soup'),
    kind: { goods: 'carrots', quantity: requestedCarrotCount },
    requires: [swellFavor],
  }],
}
