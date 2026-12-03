// Reference photographs behind each animal in the kit, kept beside the models so a model can be
// reopened next to the photo it was shaped from. Keys are animal ids from the catalog. Each photo is
// a Wikimedia Commons file page; check its licence before reuse. `pose` says which photo to open:
// the side profile for proportions, or the behaviour the animal is best known for.

interface AnimalReference {
  readonly photo: string
  readonly licence: string
  readonly author: string
  // What to compare, shown as the photo's description in the Workbench reference pane.
  readonly shows: string
  readonly pose: 'profile' | 'behaviour'
}

const commons = 'https://commons.wikimedia.org/wiki/File:'

export const animalReferences: Readonly<Record<string, readonly AnimalReference[]>> = {
  'roe-deer': [
    { pose: 'profile', photo: `${commons}Capreolus_(js)10.jpg`, licence: 'CC BY 3.0', author: 'Jerzystrzelecki', shows: 'Buck walking in side profile: level back, rump a little higher than the withers, long thin legs, short upright antlers, no visible tail.' },
    { pose: 'behaviour', photo: `${commons}Rehbock_(April_2025)_2.jpg`, licence: 'CC0', author: 'Romzig', shows: 'Buck in mid-bound from behind: forelegs tucked, hind legs trailing, white rump patch flared. Grey spring coat, not the red summer coat.' },
  ],
  'capercaillie': [
    { pose: 'profile', photo: `${commons}Auerhahn_mit_Henne.jpg`, licence: 'CC BY-SA 4.0', author: 'Rosa-Maria Rinkl', shows: 'Male standing in side profile with the tail closed: heavy barrel body, thick neck, white shoulder spot. A hen sits behind. May be a captive bird.' },
    { pose: 'behaviour', photo: `${commons}David_Palmer_Capercaillie.jpg`, licence: 'CC BY 2.0', author: 'David Palmer', shows: 'Displaying male: tail fanned to a near-vertical half circle, neck stretched up, bill raised, beard bristling, wings drooped, red brow wattle.' },
  ],
  'red-squirrel': [
    { pose: 'profile', photo: `${commons}Red_squirrel_(Sciurus_vulgaris_fuscoater)_Meidling.jpg`, licence: 'CC BY-SA 4.0', author: 'Charles J. Sharp', shows: 'On all fours in side profile, tail trailing low with the tip curled up: long low body, short forelegs, tail nearly as long as the body. Dark summer coat without ear tufts.' },
    { pose: 'behaviour', photo: `${commons}Squirrel_posing_(cropped).jpg`, licence: 'CC BY 2.0', author: 'Peter Trimming', shows: 'Sitting upright eating from the forepaws, tail up the back in an S-curve, long ear tufts, white belly, hind foot flat on the stump. Winter coat.' },
  ],
  'mountain-hare': [
    { pose: 'profile', photo: `${commons}Lepus_timidus_-_Евгений_Егорейченков_-_96446302.jpeg`, licence: 'CC BY 4.0', author: 'Евгений Егорейченков', shows: 'Side profile in grey-brown summer coat: rounded haunch higher than the shoulders, short black-tipped ears, blunt head, white hind foot. Crouched, and from Kamchatka, so an eastern form.' },
    { pose: 'behaviour', photo: `${commons}Hare_Hare_(20268751866).jpg`, licence: 'CC BY 2.0', author: 'Åsa Berndtsson', shows: 'Sitting up on its haunches facing the camera, ears erect, in grey summer coat.' },
  ],
  'red-fox': [
    { pose: 'profile', photo: `${commons}Red_fox_2025_05_30.jpg`, licence: 'CC BY 4.0', author: 'Alexis Lours', shows: 'Standing square in side profile, head turned to the camera: leg length against body depth, dark lower legs, white throat, tail hanging to the ground.' },
    { pose: 'behaviour', photo: `${commons}Red_Fox_2012.jpg`, licence: 'CC BY 2.0', author: 'Bengt Nyman', shows: 'Trotting in full side view: diagonal leg pairs, head low and level with the back, brush held straight out behind with a white tip, black stockings.' },
  ],
}
