export const layouts = ['headwaters', 'windRail', 'walkSites', 'westFold', 'packetOffice', 'countingDesk', 'printStand', 'shoreWalk', 'outfitter', 'lockers', 'counter', 'croft', 'farmCourt', 'passage', 'playgrounds', 'mill', 'loft', 'green'] as const

export type IslandLayout = Partial<Record<typeof layouts[number], true>>
