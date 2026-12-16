import { boardStarter } from './board-rules.ts'
import { timberDriverXp } from '../ferry-repair.ts'
import { flightMilestones, openFlight, willowSurveyMinimumHeightM, willowSurveyRangeM } from '../aviation.ts'
import { starterFinishId, starterShift } from './starter.ts'
import { stopKey } from './tours.ts'
import { goldfinch } from '../assets/geometry/goldfinch.ts'
import { farmOrders } from '../farm-orders.ts'
import { practiceLesson, drivingCareers, learnerVehicleIds, learnerVehicles, practiceRoute, practiceStops, practiceStopRadiusM, practiceStopSpeedMps, practiceStopXp } from '../learner-vehicles.ts'
import { dispatchBay, oreCertification, hopperBay, oreContracts, oreNames, qualifyingMetres } from '../ore-contracts.ts'
import { crateStarts, harbor, lookout, starterPay, town, type Point } from '../world.ts'
import { barrowPickup, barrowPickupName, produceCounter } from '../worlds/starter/farm-order-sites.ts'
import { timberStack, yardDrop } from '../worlds/starter/ferry-terminal.ts'
import { mirrorPoolWillow } from '../worlds/starter/layout/sites.ts'
import { ridgeMeadow, ridgeRack } from '../worlds/starter/ridge-scout.ts'
import type { StoryGraph, StoryTours } from './model.ts'

export function place(name: string, { x, z }: Point) {
  return { name, x, z }
}

const crew = { scope: 'crew', repeat: false, timing: 'Once per crew' } as const
const driver = { scope: 'personal', repeat: false, timing: 'Permanent qualification' } as const

function starter({ nodes, edges }: StoryGraph) {
  const { crate, delivery, fire } = starterPay
  nodes.push({
    ...crew,
    id: 'starter:delivery',
    title: starterShift.delivery.title,
    kind: 'mission',
    careers: [starterShift.delivery.driverXp.track],
    xp: { ...starterShift.delivery.driverXp },
    places: [place('Harbor Depot', harbor), place('Seabrook', town)],
    starts: 'The first shift opens at Harbor Depot.',
    conditions: ['Deliver crates at the Seabrook drop.'],
    completion: `Deliver all ${crateStarts.length} crates.`,
    rewards: [`${crate.coins} coins per crate before the last`, `${delivery.coins} coins for the final crate`],
    source: 'src/storylines/starter.ts',
  }, {
    ...crew,
    id: starterFinishId,
    title: starterShift.fire.title,
    kind: 'mission',
    careers: ['rescue'],
    places: [place('Lookout', lookout)],
    starts: 'Finish the harbor delivery.',
    conditions: ['Bring an extinguisher to the lookout.'],
    completion: 'Extinguish the lookout fire.',
    rewards: [`${fire.coins} crew coins`, 'Harbor job board'],
    coins: fire.coins,
    source: 'src/storylines/starter.ts',
  })
  edges.push({ from: 'starter:delivery', to: starterFinishId, kind: 'unlocks', label: 'Final crate delivered' })
  for (const node of nodes) {
    if (node.kind === 'order') edges.push({ from: boardStarter.from, to: node.id, kind: 'requires', label: boardStarter.condition })
  }
}

function freight({ nodes, edges }: StoryGraph) {
  const { track, threshold } = oreCertification
  const careers = [track]
  const certificate = 'delivery:certified'
  nodes.push({
    id: 'ferry:timber',
    kind: 'activity',
    title: 'Haul ferry timber',
    careers: [track, 'construction'],
    xp: { ...timberDriverXp },
    places: [place(timberStack.name, timberStack), place('Ferry yard pallet', yardDrop)],
    starts: 'Order timber at the terminal while a stage still needs parts.',
    conditions: ['No open delivery or timber haul.', 'All depot crates must be idle.'],
    completion: 'Deliver the timber crates from Seabrook to the ferry yard.',
    timing: 'Optional during each repair stage',
    repeat: true,
    scope: 'crew',
    rewards: ['One part per crate toward the current stage'],
    source: 'src/ferry-repair.ts',
  })
  edges.push({ from: 'ferry:charter', to: 'ferry:timber', kind: 'unlocks', label: 'Optional haul' })
  for (const node of nodes) {
    if (node.xp?.track !== track || !node.xp.amount) continue
    node.rewards.push(`+${node.xp.amount} driver XP per qualifying crate`)
    edges.push({ from: node.id, to: certificate, kind: 'contributes', label: 'Qualifying crates only' })
  }
  nodes.push({
    ...driver,
    id: certificate,
    title: 'Ore truck certification',
    kind: 'qualification',
    careers,
    places: [place('Saltwind · Slatecliff dispatch', dispatchBay)],
    xp: { ...oreCertification },
    starts: 'Drive a flatbed carrying a delivery crate on Juniper Island.',
    conditions: [`Drive at least ${qualifyingMetres} m with that crate on the bed. The crew must then deliver it.`],
    completion: `Accumulate ${threshold} personal driver XP across deliveries.`,
    rewards: ['Slatecliff ore truck and dispatch tickets'],
    source: 'src/ore-contracts.ts',
  })
  for (const { id, purpose, buyer, coins, ore } of oreContracts) {
    const target = 'ore:' + id
    nodes.push({
      id: target,
      kind: 'task',
      title: purpose,
      careers,
      scope: 'personal',
      coins,
      places: [place('Saltwind · Slatecliff dispatch', dispatchBay), place('Slatecliff hopper', hopperBay), place(buyer.name, buyer)],
      starts: 'Board the ore truck and accept a ticket at dispatch.',
      conditions: ['Certified driver with no open ticket', 'Load ' + oreNames[ore] + ' at the hopper.'],
      completion: `Deliver the load to ${buyer.name} after transit.`,
      timing: 'One open ticket per driver',
      repeat: true,
      rewards: [`${coins} crew coins`],
      source: 'src/ore-contracts.ts',
    })
    edges.push({ from: certificate, to: target, kind: 'unlocks', label: 'Choose a ticket' })
  }
}

function practice({ nodes, edges }: StoryGraph, tours?: StoryTours) {
  for (const vehicle of learnerVehicleIds) {
    const { career, tour, park } = learnerVehicles[vehicle]
    const stops = practiceStops(career, tours)
    const { credit, qualification } = practiceLesson(vehicle)
    const source = 'src/worlds/starter/storylines/' + career + '-tour.json'
    const path = drivingCareers[career]
    const careers = [career]
    const prefix = 'tour:' + vehicle
    const certificate = prefix + ':qualified'
    const places = [place(path.vehicle, park)]
    nodes.push({
      ...crew,
      id: prefix,
      title: tour.name,
      editable: true,
      kind: 'career',
      careers,
      places,
      starts: 'Board ' + path.vehicle + '.',
      conditions: [practiceRoute(career, stops)],
      completion: `Visit ${stops.length} stops in order. The crew may change drivers between stops.`,
      repeat: true,
      timing: 'Restart beside the stopped vehicle after finishing.',
      rewards: ['Personal XP for the driver at each stop'],
      source,
    }, {
      ...driver,
      id: certificate,
      title: path.name + ' qualification',
      kind: 'qualification',
      careers,
      places,
      xp: qualification,
      starts: 'Earn personal XP behind the wheel.',
      conditions: ['XP carries across tours. Crew members earn it separately.'],
      completion: `Reach ${qualification.threshold} ${path.name} XP.`,
      rewards: ['Future jobs only · ' + path.qualifies],
      source: 'src/learner-vehicles.ts',
    })
    let from = prefix
    for (const stop of stops) {
      const id = stopKey(vehicle, stop.name)
      nodes.push({
        id,
        title: stop.name,
        kind: 'task',
        careers,
        places: [place(stop.name, stop)],
        scope: 'crew',
        repeat: true,
        timing: 'Once per tour',
        xp: credit,
        starts: 'Follow the next ring on the ' + tour.name + '.',
        conditions: ['Only the current driver earns XP.'],
        completion: `Stop within ${practiceStopRadiusM} m at no more than ${practiceStopSpeedMps} m/s.`,
        rewards: [`+${credit.amount} ${path.name} XP`, ...('lesson' in stop && stop.lesson ? [stop.lesson] : [])],
        editable: true,
        source,
        layoutSource: vehicle === 'pickup' ? 'src/rescue-tour.ts' : 'src/worlds/starter/layout/places.ts',
      })
      edges.push({ from, to: id, kind: 'requires', label: from === prefix ? 'First stop' : 'Next stop' }, { from: id, to: certificate, kind: 'contributes', label: `+${credit.amount} driver XP` })
      from = id
    }
  }
  nodes.push({
    ...crew,
    id: 'goldfinch:pickup',
    title: 'Park for Goldfinch',
    kind: 'event',
    careers: ['rescue'],
    places: [place('Southwest bank', goldfinch.verge)],
    starts: 'Drive the pickup to the first stream during the search, before freeing Goldfinch.',
    conditions: ['Stay in the driver’s seat of the Fire and Rescue pickup.'],
    completion: `Stop on the verge within ${goldfinch.parking} m.`,
    xp: { track: 'rescue', amount: practiceStopXp },
    rewards: [`+${practiceStopXp} emergency XP for the driver`],
    editable: true,
    source: 'src/worlds/starter/storylines/goldfinch.json',
  })
  edges.push({ from: 'goldfinch:pickup', to: 'ines-goldfinch', kind: 'related', label: 'Optional rescue driving' })
  edges.push({ from: 'goldfinch:pickup', to: 'tour:pickup:qualified', kind: 'contributes', label: 'Emergency XP' })
}

function farming({ nodes, edges }: StoryGraph) {
  const counter = place('Seabrook Market · Ines’s produce counter', produceCounter)
  const stand = place(barrowPickupName, barrowPickup)
  const base = { ...crew, careers: ['farming'], resident: 'ines', source: 'src/farm-orders.ts' }
  const { starter, harvest } = farmOrders
  nodes.push({
    ...base,
    id: 'produce:starter',
    title: starter.title,
    kind: 'task',
    places: [counter],
    starts: 'Take the first produce order at Ines’s counter.',
    conditions: ['Bring carrots to the counter.'],
    completion: `Deliver ${starter.quantity} carrots in total.`,
    coins: starter.coins,
    rewards: [`${starter.coins} crew coins`],
  }, {
    ...base,
    id: 'produce:' + starter.next,
    title: 'Farming qualification',
    kind: 'qualification',
    places: [stand],
    starts: 'Finish the first produce order.',
    conditions: ['Independent of tractor XP.'],
    completion: 'The crew qualifies on delivery.',
    rewards: ['Shared barrow', 'Farm workwear'],
  }, {
    ...base,
    id: 'produce:harvest',
    title: harvest.title,
    kind: 'task',
    places: [counter, stand],
    starts: 'Accept the barrow order at Ines’s counter.',
    conditions: ['Pack the shared barrow at the farm.'],
    completion: `Unload ${harvest.quantity} carrots at the counter.`,
    coins: harvest.coins,
    rewards: [`${harvest.coins} crew coins`],
  })
  edges.push({ from: 'produce:starter', to: 'produce:' + starter.next, kind: 'unlocks', label: 'Crew qualifies' }, { from: 'produce:' + harvest.offered, to: 'produce:harvest', kind: 'requires', label: 'Shared barrow' })
}

function aviation({ nodes, edges }: StoryGraph) {
  const places = [place('Windstone rack', ridgeRack), place('Landing meadow', ridgeMeadow)]
  const base = { ...crew, careers: ['aviation'], source: 'src/aviation.ts', places }
  nodes.push({
    ...base,
    id: 'aviation:checkout',
    title: 'Windstone checkout',
    kind: 'qualification',
    starts: 'Borrow the wing at the ridge rack.',
    conditions: ['Fly through the marked approach.'],
    completion: 'Land in the field.',
    rewards: ['Crew flight qualification', 'Windstone signature'],
  }, {
    ...base,
    id: 'aviation:survey',
    title: 'Mirror Pool survey',
    kind: 'task',
    starts: 'Borrow the wing after checkout.',
    conditions: [`Fly within ${willowSurveyRangeM} m of the fallen willow at least ${willowSurveyMinimumHeightM} m above ground.`, 'Aerial sightings also count on a safe landing.'],
    places: [...places, place('Mirror Pool willow', mirrorPoolWillow)],
    completion: 'Land in the field with the observation.',
    rewards: ['Free flights'],
  }, {
    ...base,
    id: 'aviation:' + openFlight,
    title: 'Free flight',
    kind: 'activity',
    repeat: true,
    timing: 'After survey',
    starts: 'Borrow the wing again.',
    conditions: ['Fly over places to record aerial sightings.'],
    completion: 'Land safely to keep observations.',
    rewards: ['Aerial records'],
  })
  for (const [i, { outing, label }] of flightMilestones.entries()) {
    const next = flightMilestones[i + 1]?.outing ?? openFlight
    edges.push({ from: 'aviation:' + outing, to: 'aviation:' + next, kind: 'unlocks', label })
  }
}

export function addPaths(graph: StoryGraph, tours?: StoryTours) {
  starter(graph)
  freight(graph)
  practice(graph, tours)
  farming(graph)
  aviation(graph)
}
