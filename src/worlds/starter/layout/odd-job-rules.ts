// How odd jobs add up. See docs/mechanics/odd-jobs.md.
export const oddJobRules = {
  // Craft levels open harder work. From Skilled up, every job in that craft pays one coin more.
  craftLevels: [
    { name: 'New to it', jobs: 0 },
    { name: 'Handy', jobs: 2 },
    { name: 'Skilled', jobs: 5 },
    { name: 'Old hand', jobs: 10 },
  ],
  // A resident warms to steady help twice: after the first odd job and the fourth. The third point,
  // which makes the crew trusted, has to come from a favor.
  goodwillJobs: [1, 4],
  // The map ring of a search, before any sign, after one and after two.
  searchRadiiM: [34, 23, 13],
} as const
