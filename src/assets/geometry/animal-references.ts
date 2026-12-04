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
  'pine-marten': [
    { pose: 'profile', photo: `${commons}European_pine_marten_(Martes_martes)_Drenthe_2.jpg`, licence: 'CC BY-SA 4.0', author: 'Charles J. Sharp', shows: 'On all fours on a log in side view: long low body, short legs, bushy tail about half the body length, large pale-rimmed ears and the cream bib.' },
    { pose: 'behaviour', photo: `${commons}MartesMartes.jpg`, licence: 'CC BY-SA 4.0', author: 'Christian Fischer', shows: 'Climbing a pine trunk: limbs wrapped round the trunk, body stretched upright, tail hanging. The model cannot climb yet.' },
  ],
  'common-frog': [
    { pose: 'profile', photo: `${commons}Grasfrosch-Rana-temporaria-side.jpg`, licence: 'CC BY 3.0', author: 'Holger Krisp', shows: 'Sitting on a log in side view: dark mask behind the eye, ridge along the back, barred hind legs folded beside the body, pointed snout.' },
    { pose: 'behaviour', photo: `${commons}R._temporaria_in_a_pond_side.jpg`, licence: 'CC0', author: 'Cobaltxstrike', shows: 'In shallow pond water with the hind legs stretched out behind: the full length of the hind leg against the body, and the webbed feet.' },
  ],
  'crested-tit': [
    { pose: 'profile', photo: `${commons}Lophophanes_cristatus_Luc_Viatour_2.jpg`, licence: 'CC BY-SA 3.0', author: 'Luc Viatour', shows: 'Perched on a branch in side view: upright speckled crest, black bib and collar, buff flanks, tail length against the body.' },
    { pose: 'behaviour', photo: `${commons}Lophophanes_cristatus_-Aviemore,_Scotland-8_(2).jpg`, licence: 'CC BY 2.0', author: 'Mark Medcalf', shows: 'A Scottish bird clinging to the side of a lichen-covered stump: the grip, and the black line bridling the white face. The model cannot cling yet.' },
  ],
  'otter': [
    { pose: 'profile', photo: `${commons}Skating_Otter_(5299919640).jpg`, licence: 'CC BY 2.0', author: 'Peter Trimming', shows: 'Running across ice in full side view: long low body, short legs, flat broad head carried low, thick tail tapering to a point and about half the body length, pale throat. A captive animal, stretched out in a run rather than standing.' },
    { pose: 'behaviour', photo: `${commons}Bolder_Otter_-_geograph.org.uk_-_3107151.jpg`, licence: 'CC BY-SA 2.0', author: 'Peter Trimming', shows: 'Standing upright on its hind legs in grass, in side view: straight column of neck and body, forepaws held at the chest, pale throat and chest against the brown back, small ears. A captive animal.' },
  ],
  'common-lizard': [
    { pose: 'profile', photo: `${commons}Zootoca_vivipara_Madfall.jpg`, licence: 'CC BY-SA 4.0', author: 'Alun Williams333', shows: 'Lying along a wooden rail in exact side view: tail longer than head and body together, short legs held out from the body, small pointed head, dark flank band with pale flecks.' },
    { pose: 'behaviour', photo: `${commons}Common_lizard_(Zootoca_vivipara).jpg`, licence: 'CC BY-SA 4.0', author: 'Charles J. Sharp', shows: 'Basking on a stone, seen from above: body flattened and widened to catch the sun, legs splayed with long toes, dark stripe down the spine, pale-edged dark band along each side, tail curved.' },
  ],
  'meadow-pipit': [
    { pose: 'profile', photo: `${commons}Meadow_pipit_(Anthus_pratensis)_Oppdal.jpg`, licence: 'CC BY-SA 4.0', author: 'Charles J. Sharp', shows: 'Perched on a post in side view: slim body, thin bill, streaked back, dark streaks on a pale breast and flanks, pinkish legs, very long hind claw, tail length against the body. Perched, not on the ground.' },
    { pose: 'behaviour', photo: `${commons}Meadow_pipit_(Anthus_pratensis_pratensis)_Marken.jpg`, licence: 'CC BY-SA 4.0', author: 'Charles J. Sharp', shows: 'On wet ground among low plants in side view: level body carried on long legs with the head up, orange-pink legs, streaked breast, pale eye-ring. Standing, not in mid-stride.' },
  ],
}
