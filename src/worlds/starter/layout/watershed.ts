// Highwood's watersheds: how the baked stream network is drawn from the terrain. Areas are
// square metres. The method and its sources are in docs/field-guide/processes/watersheds.md.

export const highwoodWatershed = {
  // A channel begins where this much ground drains to one line. Real channel heads on steep,
  // thin-soiled granite form from roughly a tenth of a hectare to a few hectares.
  channelAreaM2: 2000,
  // The basin raster's cell, in metres: each cell holds the watershed its centre drains to.
  basinCellM: 4,
  // Watersheds smaller than this share one "coastal slope" label instead of their own.
  basinMinAreaM2: 5000,
} as const
