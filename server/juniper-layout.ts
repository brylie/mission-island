export const layouts = ['headwaters', 'windRail', 'walkSites', 'westFold', 'packetOffice', 'countingDesk', 'printStand', 'shoreWalk', 'outfitter', 'lockers', 'counter', 'croft', 'farmCourt', 'passage', 'playgrounds', 'mill', 'loft', 'green', 'broadStreet', 'sandpiperClose'] as const

export type IslandLayout = Partial<Record<typeof layouts[number], true>>

// A fresh save carries every flag. Leaving one out would move the crew again on each load.
export const currentLayout: IslandLayout = Object.fromEntries(layouts.map((key) => [key, true]))
