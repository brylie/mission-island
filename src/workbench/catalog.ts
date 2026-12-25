import { returnStudy } from './return-study'
import { underfootStudy } from './underfoot-study'
import { postStudy } from './post-study'
import { foldStudy } from './fold-study'
import { oddJobStudy } from './odd-job-study'
import { millStudy } from './mill-study'
import { pastureStudy } from './pasture-study'
import { organStudy } from './organ-study'
import { patioStudy, yardStudy } from './yard-study'
import { bayStudy, packetOfficeStudy } from './bay-study'
import { letterStudy } from './penny-study'
import { shelfStudy } from './shelf-study'
import { recreationStudy } from './recreation-study'
import { audioStudy } from './audio-study'
import { islandSoundStudy } from './island-sound-study'
import { coastalModelStudies } from './coastal-model-studies'
import { islandShaderStudies } from './island-shader-studies'
import { shaderStudies } from './shader-studies'
import { schoolStudy } from './school-study'
import { biomeEntry } from './biome-preview'
import { habitatSandboxEntry } from './habitat-sandbox'
import { brinewickMarketStudy } from './brinewick-market-study'
import { residentRoutinesStudy } from './resident-routines-study'
import { portraitStudy } from './portrait-study'
import { crewStudy } from './crew-study'
import { dyeLineupStudy } from './dye-lineup-study'
import { effectStudies } from './effect-studies'
import { farmAnimalStudies } from './farm-animal-study'
import { farmJobStudy, farmWorkStudy } from './farm-job-study'
import { farmStudy } from './farm-study'
import { animalStudies } from './animal-study'
import { branchStudy } from './branch-study'
import { gullStudy } from './gull-study'
import { greenStudies } from './green-studies'
import { furnishingStudies } from './furnishing-studies'
import { listeningStudy } from './listening-study'
import { landscapeStudy } from './landscape-study'
import { withFigure } from './placed-figure'
import { roadDesignerStudy } from './road-designer-study'
import { materialStudies } from './material-studies'
import { mechanicStudies } from './mechanic-studies'
import { longAcreStudy } from './long-acre-study'
import { lookoutRecoveryStudy } from './lookout-recovery-study'
import { fireWatchStudy } from './fire-watch-study'
import { ridgeScoutStudy } from './ridge-scout-study'
import { natureEntries } from './nature-studies'
import { routeStudies } from './route-studies'
import { saltwindAssets } from './saltwind-studies'
import { houseStudy } from './starter-building-study'
import { starterSceneryStudies, homeChestStudy, dockStudy, buoyStudy } from './starter-prop-studies'
import { treeSpeciesEntry } from './tree-species-study'
import type { Entry } from './subject'
import { compactTractorStudy, flatbedStudy, harborBoatStudy, responsePickupStudy } from './vehicle-studies'

export const entries: Entry[] = [
  flatbedStudy,
  responsePickupStudy,
  compactTractorStudy,
  biomeEntry,
  habitatSandboxEntry,
  letterStudy,
  bayStudy,
  packetOfficeStudy,
  yardStudy,
  patioStudy,
  organStudy,
  pastureStudy,
  postStudy,
  millStudy,
  foldStudy,
  oddJobStudy,
  underfootStudy,
  returnStudy,
  shelfStudy,
  schoolStudy,
  ...natureEntries,
  ...coastalModelStudies,
  longAcreStudy,
  gullStudy,
  branchStudy,
  ...animalStudies,
  brinewickMarketStudy,
  ...mechanicStudies,
  residentRoutinesStudy,
  ...furnishingStudies,
  ...greenStudies,
  withFigure(landscapeStudy),
  listeningStudy,
  recreationStudy,
  roadDesignerStudy,
  ridgeScoutStudy,
  lookoutRecoveryStudy,
  fireWatchStudy,
  crewStudy,
  portraitStudy,
  dyeLineupStudy,
  ...starterSceneryStudies,
  treeSpeciesEntry,
  houseStudy,
  homeChestStudy,
  farmStudy,
  farmJobStudy,
  farmWorkStudy,
  ...farmAnimalStudies,
  dockStudy,
  harborBoatStudy,
  buoyStudy,
  ...effectStudies,
  audioStudy,
  islandSoundStudy,
  ...routeStudies,
  ...materialStudies,
  ...shaderStudies,
  ...islandShaderStudies,
  ...saltwindAssets,
]
