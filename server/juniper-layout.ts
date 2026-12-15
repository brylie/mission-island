export const layouts = ['outfitter', 'lockers', 'counter', 'croft', 'passage', 'playgrounds', 'mill', 'loft', 'green'] as const

export type IslandLayout = Partial<Record<typeof layouts[number], true>>
