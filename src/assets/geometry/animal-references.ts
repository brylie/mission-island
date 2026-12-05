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
  'bank-vole': [
    { pose: 'profile', photo: `${commons}BankVole.jpg`, licence: 'CC BY 3.0', author: 'Evan James Shymko', shows: 'Crouched on dark leaf litter in right side view, whole animal visible: rounded, hunched body, blunt nose, small black eye, rounded ear standing just clear of the fur, chestnut-brown back shading to greyer buff flanks and a whitish belly, white feet, thin hairy tail about half the length of head and body. Lit by flash.' },
    { pose: 'behaviour', photo: `${commons}Lunch_Commenced_(6957779168).jpg`, licence: 'CC BY 2.0', author: 'Peter Trimming', shows: 'Sitting up on its haunches at the edge of grass cover, holding a leaf to its mouth in both forepaws: round head, ears half hidden in the fur, red-brown crown and back, grey-white chest, pink forepaws. A captive animal, seen from the front, not the side.' },
  ],
  'whinchat': [
    { pose: 'profile', photo: `${commons}Saxicola_rubetra_-Belgium_-male-8-cropped.jpeg`, licence: 'CC BY-SA 2.0', author: 'Frank Vassen', shows: 'Breeding male perched on the tip of a dead stem in left side view: fairly upright stance, flat crown, thin dark bill, broad white stripe above the eye and a second under the blackish cheek, streaked back, orange-buff breast fading to a pale belly, small white wing patch, short dark tail with white at the base of the outer feathers. Warm low sun yellows every colour. The model cannot perch, so it stands on the ground.' },
    { pose: 'behaviour', photo: `${commons}Whinchat_-_Saxicola_rubetra_-_Male1.jpg`, licence: 'CC BY 4.0', author: 'cazalegg', shows: 'Male on top of an unfurling bracken frond in Scotland, in right side view: its size against bracken, body held at about 45 degrees, white eye stripe, dark cheek, peach breast, white wing patch. Overcast light, so the colours are truer than in the profile photo. Legs hidden. The model cannot perch on a frond yet.' },
  ],
  'tawny-owl': [
    { pose: 'profile', photo: `${commons}Waldkauz_Strix_aluco_(Linnaeus,_1785).jpg`, licence: 'CC BY 3.0', author: 'Michael Gäbler', shows: 'Standing upright on a post, body in right side view with the head turned to the camera: big round head with no ear tufts and no visible neck, grey facial disc with a dark rim, black eyes, pale hooked bill, rufous-brown folded wing with a line of white spots along the shoulder, whitish underside with dark streaks, short tail, feathered legs. A captive bird of the greyer-headed form, wearing jesses. The model cannot perch, so it stands on the ground.' },
    { pose: 'behaviour', photo: `${commons}Tawny_owl_(52490184184).jpg`, licence: 'CC BY-SA 2.0', author: 'hedera.baltica', shows: 'A wild bird roosting by day, pressed upright against a broken trunk with its eyes closed to slits: body a tall narrow oval, head sunk into the shoulders, buff-brown plumage streaked dark and blotched white to match the bark. Feet hidden. The model roosts on the ground in the open, with no trunk, and cannot close its eyes.' },
  ],
  'pearl-bordered-fritillary': [
    { pose: 'profile', photo: `${commons}Pearl-bordered_fritillary_(Boloria_euphrosyne)_male.jpg`, licence: 'CC BY-SA 4.0', author: 'Charles J. Sharp', shows: 'Male seen from above with wings spread flat, feeding on a bluebell: bright orange upperside with black spots and bars, a row of black dots inside a row of black chevrons along each outer edge, furry brownish-orange body, darker dusting at the wing bases, clubbed antennae. Shot at a slight angle, so the near wings look a little longer. A top view, not a side profile.' },
    { pose: 'behaviour', photo: `${commons}Boloria_euphrosyne_(5696954831).jpg`, licence: 'CC BY-SA 2.0', author: 'Gilles San Martin', shows: 'Feeding on bugle with wings closed over its back, in left side view: hindwing underside in brick-red, orange and pale yellow cells, a row of silver-white pearls along the outer edge each capped by a red chevron, one large silver cell in the middle; pale legs, antennae held forward. The model has five edge pearls, not seven, no red chevrons, no legs and no flower to feed on.' },
  ],
}
