import { animalLayer, sightlineLayer, wildfireLayer } from './live-layers.ts'
import { createOverlayRegistry } from './registry.ts'
import { corridorLayer, habitatLayer, highwoodHabitatLayer, highwoodOfferLayers, protectedLayer, slopeLayer, solidsLayer, streamLayer, watershedLayer } from './world-layers.ts'

// Every debug overlay the game, the Workbench and the capture CLI can show. Add a layer here to publish it everywhere.
export const debugOverlays = createOverlayRegistry([
  slopeLayer,
  habitatLayer,
  highwoodHabitatLayer,
  ...highwoodOfferLayers,
  watershedLayer,
  streamLayer,
  solidsLayer,
  corridorLayer,
  protectedLayer,
  wildfireLayer,
  sightlineLayer,
  animalLayer,
])
