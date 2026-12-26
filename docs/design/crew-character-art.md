# Crew character art direction

**Playable · Last tended 2026-12-26.** Compare the two [starting portraits](../../src/crew-appearance.ts) in [Crew portraits](../workbench.md#compare-crew-portraits). Amber starts with an oval face, round sea-blue eyes, natural brows, round nose, soft mouth and swept chestnut curls. Blue starts with a round face, almond-shaped moss eyes, arched brows, small nose, bow mouth and copper ponytail. These defaults follow the returning player through a change of seat or uniform. Explicit [wardrobe choices](../player-guide.md#make-a-face) take precedence.

## Reading a face

The [face surface](../../src/assets/face-surface.ts) carries the jaw, chin, cheeks and nose in one continuous shape. Try changing the face between oval, round, long and angular while keeping the same nose. Turn to profile to check where the bridge meets the brow. The [moving features](../../src/assets/face-features.ts) use the fitted surface beneath them. Lip color follows the skin and brow color follows the hair.

Watch the eyes first. On an idle glance the eyes move before the head follows. A listener can tip their head. Effort and deliberate turns leave less room for this extra movement. A glance and one lifted brow can show curiosity while the mouth stays still. A blink closes the lids over the iris. During speech the lips part along a shared seam and stay joined at the corners. The [expression controls](../../src/assets/crew-expression.ts) move those features independently of the saved mouth, eye and brow shapes. **Automatic** responds to the current activity. Named poses hold a comparison steady, with **Talking** and **Shy** driven by the timeline.

In **Shy** the eyes drop to one side before the head dips. Each player favors a different side and timing. A [wash of color](../../src/assets/crew-blush.ts) rises along the cheekbones, then ebbs as the smile fades. It changes the face’s vertex colors beneath the freckles. In co-op, two nearby players who face each other and [wave together](../../src/wave-exchange.ts) share this moment once. A higher wave and a slight torso turn help the farther hand clear the head. Each screen times the shared blush locally using the same hand and heading information. No mood is saved or assigned to a resident.

At walking distance on a small phone, look for the hair and silhouette first. When a face is small on screen, [optical sizing](../../src/assets/face-scale.ts) helps the eyes and mouth stay readable. The renderer measures the skull in pixels using the current camera and each person’s scale. Below 120 pixels, the brows, lashes and lip seam gradually widen along the skin, the irises and eye openings grow a little and the finer creases recede. The adjustment stops growing at 20 pixels. A blink still shuts the lids and a speaking mouth stays joined at both corners. Try backing the camera away from a wink or smile in the Workbench.

The renderer checks a box around the [moving features](../../src/assets/face-features.ts) before updating their vertices. The box travels with the head and leaves room for raised brows and an open jaw, so either can enter the frame while the resting face is still outside it.

Look for a small pinch between the brows in **Focused**, a crease below the eye during a wink and short strokes beside the nose in **Scrunch**. These [tapered folds](../../src/assets/face-contours.ts) shrink away as the face relaxes. The freckles and beauty mark in **Face details** stay in place through a change of expression.

In the game, [sun glare](../../src/assets/crew-daylight.ts) uses head direction, sun direction, brightness and exposure to ease the lids into a squint. Rain or a sun below the horizon clears it. Visible brims and tinted glasses can soften the response. A monocle gives partial shade. Workbench views with an island sky do the same. The plain studio has no sun to squint at. This is a visual approximation. It does not trace shadows from individual leaves or buildings to each eye, measure real lens protection or change what a player can do.

## The current silhouette

At the middle setting the [hip](../../src/assets/geometry/crew-clothing.ts) is 0.786 m above the soles. With a 0.524 vertical head scale and the 0.56 high [skull](../../src/assets/geometry/crew-scalp.ts), the unadorned figure is about six heads high. The leg patterns extend between ankle and hip. Before skinning, we remap each garment’s vertices to the new knee height and keep the boot rigid. We solve the [stride](../../src/assets/crew-stride.ts) against the new knee and ankle lengths. The original host walk speed, collision envelope and interaction radii remain in effect. Sitting uses the same raised hip reference.

Follow the part from the forehead into the nape. Each [swept lock](../../src/assets/brushed.ts) follows cross sections from the same head as the cheeks. It has a ridge, darker edges and a tapered tip. A shorter layer fits the underside of a cap. A weak breeze in the ends calms as the hair gets wet. Close coils use a textured crown. Each puff is a closed surface carrying the same curl pattern. The renderer calculates the puff shape and curl shading once. Each tie gets its own mesh in the selected hair color, with separate copies of the vertex and index data.

Try the Reedlight Crown with two puffs, then switch to Island Farm workwear. The crown leaves the hair full. Under the rain brim, the locks tuck inside the band and the ties sit lower on the head. Switching back restores the original shape. The [hat fitting](../../src/crew-appearance.ts) follows the uniform while keeping the everyday choice, including the option to stay bareheaded. A diving mask temporarily hides the hat and glasses. In the Workbench, choose **Bareheaded** and then **Default** with the Harbor amber outfit to bring the canvas cap back.

The [stride solver](../../src/assets/crew-stride.ts) uses the contact and rim sections of the selected shoe or bare foot. The [bare foot](../../src/assets/crew-foot.ts) has a raised inner arch and a shallow crease separating the large toe from the other toes. During contact the foot rolls around the heel or toe on the sampled incline. The flat footprint stays fixed in world space at steady speed. After toe-off the ankle springs gently toward its neutral angle relative to the shin. The knee bends a little more if the toe or rounded rim needs clearance. [Timing and pitch](../../src/assets/geometry/crew-stride.ts) use fractions of the existing step so sound and footprints keep their cadence.

The [neck](../../src/assets/crew-neck.ts) blends from the collarbone to the base of the skull. The lower edge stays with the shoulders while the upper edge follows the head. A shallow ridge runs up each side of the neck toward the ear. Where the throat and jaw overlap, their surface normals and color follow the same curve in head space. Shade beneath the jaw fades down the throat. Turn to profile and switch between the everyday shirt and the Lagoon swimsuit to check the same bend above a folded collar and bare shoulders.

At the market, try turning the instrument with a partner. The [arm solver](../../src/assets/crew-reach.ts) converts each world-space grip target to the even units of the [shoulder mount](#why-an-arm-needs-its-own-mount). The shoulder glides forward at the end of the reach. The sleeve follows the shoulder at one end and the upper back at the other. Without this adjustment a hand could miss the knob by several centimetres. The host, the hand targets and the Workbench use [one crate mount](../../src/assets/geometry/supply-props.ts). The three host offsets stay the same at 0.89 m forward, 1.13 m high and a further 0.41 m of lift when winding up. Sweep **Carry crate** and **Throw crate** with different builds before adjusting either hand. Test the hand targets, shoulders and boots together in motion. Cloth and hair are lightweight animated surfaces and can still intersect in extreme poses.

## Following a joint through the crew rig

Players, residents and the Workbench use [one crew hierarchy](../../src/assets/crew.ts). The root carries the character through the world. The balance node below it moves the pelvis and legs. Its spine child turns the torso, head and shoulders together. Each shoulder sits on a mount that cancels the torso’s stretch, and has an elbow pivot that carries the hand. A change of outfit swaps visible surfaces on this hierarchy.

Call `crew.fitPose()` after the last joint adjustment so sleeves and skin follow the final pose. For example, [swimming](../../src/assets/crew-poses.ts) sets the stroke, applies the hauling grip if needed, then calls `crew.fitPose(mode)`.

- **Shoulder to palm.** The [arm fitting](../../src/assets/crew-swim-arm.ts) curves from the chest into the moving upper arm. Its sections turn gradually through the elbow to preserve volume, while the forearm follows the tool grip. A short cuff ends above the hinge. Long sleeves bend through it. The [hand](../../src/assets/crew-hand.ts) and forearm share one wrist section and [one shading calculation](../../src/assets/crew-wrist.ts) so the hand can turn without a ring at the join.
- **Clothing fit.** Compare the Lagoon swimsuit, canvas shirt and slicker in profile. The [suit](../../src/assets/geometry/crew-swimwear.ts) follows the collarbone and uses a closer [thigh and seat pattern](../../src/assets/geometry/crew-hips.ts) than the trousers. Keep the extra room for movement in the shirt and coat hems. When the character waves, the long cuffs should cover the wrist seam and leave the heel of the hand free.
- **Pelvis to boots.** The [hip fitting](../../src/assets/crew-hips.ts) brings the two leg openings into the same space as the waistband. The trousers, shorts and swimsuit share a curved inseam. The trouser openings meet the knee rig at the same section with matching normals. The swimsuit hems turn inward over the bare thighs. The [knee](../../src/assets/crew-knee.ts) spreads the bend across more rows behind the joint so the calf can fold toward the thigh when seated. The boot follows the foot.
- **Cuff to shoe.** With long trousers and low shoes, a [skin-toned ankle](../../src/assets/crew-foot.ts) reaches inside both the hem and the shoe lining. Shorts and swimsuits use the same ankle with a full calf. High-tops and boots already reach the trouser hem. Sandal straps run from the sole across the bare foot. Check a side view at toe-off, then sit down and swap shoes without changing trousers.
- **Settling into bed.** The [rest pose](../../src/rest-pose.ts) keeps the root and camera anchor at floor level. The pelvis settles onto the mattress as the shoulders roll back and the knees tuck to keep the heels on the bed. At camp the [blanket view](../../src/rest.ts) cuts to the inside edge so the camera clears a standing partner. Check that the face and knees stay near the centre of the frame.
- **Contact checks.** In [Crew character](../../workbench.html#crew), scrub **Raise right hand**, **In conversation**, **Use extinguisher**, **Walk** and **Sitting**. Orbit to see the wrist in grazing light and check the back of the waistband. Repeat with a short shirt, long sleeves and the swimsuit. [Arm tests](../../test/crew-arm.test.mjs) compare both sides of each wrist in the same coordinate system. They also measure the forearm, hand and palm through the bend range for every build and height. [Reach tests](../../test/crew-reach.test.mjs) check grip positions against the actual props, including both extinguisher sizes, the lifted wheelbarrow and the glider’s control bar.

### Why an arm needs its own mount

Bend your elbow. Your forearm stays the same length. Until December 2026 the crew’s forearms did not. A hanging forearm measured 0.150 m. At a right angle it shrank to 0.116 m, while the palm grew nearly a third wider. A raised upper arm lost about 7 cm. The arm looked stubby and the hand looked swollen in every seated, carrying and waving pose.

**Cause.** The torso patterns are stretched by a different amount on each axis: 0.675 in width, 0.966 in height and 0.738 in depth. A child node inherits its parent’s stretch, and the stretch stays aligned with the parent. When a limb turned below it, length that had been scaled by 0.966 was scaled by 0.738 instead. This is called shear. It happens wherever a rotating joint sits below an uneven scale.

**Fix.** Each arm hangs from a [shoulder mount](../../src/assets/crew-shoulder.ts) between the torso and the shoulder joint. The mount undoes the torso’s uneven stretch and keeps one even size for the person’s height. Everything below it turns in even units. The arm, hand and cuff tables were converted to those units, and so were the points where a hand grips a tool. The torso still decides how wide the sleeve is where it joins the shoulder. That fullness fades to nothing at the wrist, so every build shares the same hand. [Neighbours](../../src/assets/neighbours.ts) scale evenly by height and put the rest of their build into the torso for the same reason.

**The shoulder cap.** A sleeve ring lies level at the cuff and stands on edge where it meets the chest. Its width runs across the body at one end and up the body at the other, so one conversion factor cannot suit both. The first version used the sideways factor for every ring. The cap came out 30% too short and the yoke hung over it like an epaulette. Each ring now has its own factor, from 1 at the cuff to 1.43 at the chest. The factors are already included in the [sleeve rows](../../src/assets/geometry/crew-clothing.ts), which are in metres at medium height. A separate step in the [arm fitting](../../src/assets/crew-swim-arm.ts) applies lean and broad builds. [A test](../../test/crew-arm.test.mjs) measures the cap in every build.

**Held tools.** A tool hangs from the hand, so the old stretch bent and shrank it too. A hoe measured 0.92 to 1.07 m depending on the pose. It is now 1.29 m in every pose. The watering can and Jo’s lantern are scaled down to stay close to the size people knew. Anything parented to the hand, such as the hoe, watering can, paddle, fishing rod or lantern, also follows the holder’s height, by about a sixth either way. Crates and extinguishers are placed by the host. They keep one size and the hands reach to them. An arm change affects only the picture: the host works out watering, digging, spraying and fishing from the player’s position, the plot and the bobber.

If you add a joint, check what it hangs from. To give a neighbour a build of their own, call `crew.setBreadth()`. It refits the arms and stays in place when the clothes change. Then call `crew.fitPose()` so the sleeves follow.

| Option | Why it was or wasn’t used |
| --- | --- |
| Correct the hand and forearm size in each pose | Every new pose would need its own correction, and blends between poses would still change size. |
| Remove the torso’s stretch and rebuild every garment to size | It removes the cause completely. It also rewrites every shirt, coat, strap and scarf for no visible gain. |
| Undo the stretch at the elbow only | The upper arm would still shorten when raised, and the elbow would drift from the sleeve. |
| Undo the stretch once at the shoulder | **Used.** One node covers every pose, outfit and prop. |

### Arm proportions

| Part, at medium height | Before, hanging | Before, bent 90° | Now, in every pose | Winter’s figure |
| --- | --- | --- | --- | --- |
| Upper arm | 0.266 m | 0.266 m | 0.266 m | 0.186 of height |
| Forearm | 0.150 m | 0.116 m | 0.209 m | 0.146 of height |
| Forearm compared with upper arm | 0.56 | 0.44 | 0.79 | 0.78 |
| Hand, wrist to fingertip | 0.205 m | 0.159 m | 0.205 m | 0.108 of height |

The fractions in the last column come from Drillis and Contini, as drawn in Winter’s *Biomechanics and Motor Control of Human Movement* (`winter-segment-lengths` in the [sources register](../sources.yaml)). Winter calls them a good approximation when nobody has measured the person. The pages we opened don’t say who was measured, and real people vary. Try it with a tape measure: is your forearm about four fifths of your upper arm?

A medium figure stands about 1.73 m. Its upper arm, forearm and hand are 0.154, 0.121 and 0.118 of that height. The forearm now matches people when compared with the upper arm, but the whole arm is about a tenth shorter than Winter’s figure gives for that height. **Where the island differs:** don’t measure real proportions from a crew member. We matched one ratio and kept the rest of the stylised silhouette.

We took the forearm ratio from people because a short forearm read as a mistake. We kept the hand large for the arm. In Winter’s figure a hand is about 0.58 of the upper arm, and a crew hand is about 0.77. The figure is about six heads tall and is often seen from several metres away, so a larger hand helps a wave or a grip read. The lower forearm, wrist and heel of the palm are slightly slimmer. The fingers are a tenth thinner so they no longer look stubby.

A longer forearm moved some hands off their props. On level ground the wheelbarrow pose now solves to the real handles, and so does the glider pose. The paddler’s upper hand sits in front of its own shoulder and rises only a little, with a shorter shaft above it, so a partner can see the paddler’s face. The gap between the two hands changes through a stroke, so the shaft has to reach past the widest gap at every height. The blade lifts clear of the water on the return stroke. Droplets follow it up to `dripHeight` in the [paddle data](../../src/assets/geometry/crew-equipment.ts), so check that height when you change the stroke. The extinguisher is carried 6 cm further forward to leave room for the bent elbow. The host, the hands and the Workbench share [one extinguisher mount](../../src/assets/geometry/supply-props.ts), now 0.65 m forward, so moving it moves the item on both screens. [Spray reach](../mechanics/fire-watch.md) is measured from the player and does not change. Sol stands 3 cm further from the mill strings. Seated hands rest nearer the knees. A sip swings the elbow away from the ribs, and the cup rises to the sitter’s own height, so a tall guest drinks at the lips.

![Before and after pairs of the crew character standing, sitting, carrying a crate, waving, talking, using an extinguisher, swimming, paddling and hauling a line. In each second picture the forearm is longer and the hand keeps its size.](../images/crew-arm-proportions.jpg)

### Hang a prop from the palm

A bucket hangs from the hand that holds it. Until December 2026 the crew's odd-job buckets hung in front of the chest, 47 to 67 cm above the palm, depending on height. Parcels cut into the ribs.

**Cause.** The rig has a node named for each hand, but that node turns at the elbow. Its origin sits back near the shoulder, so that every row of the arm can be measured from one place. Reading the node's position gives a point beside the shoulder. The palm is a fixed offset from it, `crewToolGrip` in the [equipment data](../../src/assets/geometry/crew-equipment.ts).

**How to attach something.** There are four ways, and each suits a different owner of the prop's position.

| Who decides where the prop is | What to do | Examples |
| --- | --- | --- |
| The hand | Parent the prop to the hand node at `crewToolGrip`, or at `crewHandleGrip` for a carried handle. `fistPoint()` in the [arm solver](../../src/assets/crew-reach.ts) reads the second one each frame | Hoe, paddle, the blue loop of the wind fish |
| The host | Put the mount in [shared data](../../src/assets/geometry/supply-props.ts) and solve the hand to the handle. The wheelbarrow's mount is in [`barrow.ts`](../../src/barrow.ts) | Toolbox, ring buoy, small rescue gear, crate, extinguisher, wheelbarrow |
| The view, but the prop needs room | Solve the hand to a point beside the hip, then hang the prop from the fist | Sand and feed buckets, first aid kit, parcel |
| The body, with both hands on the prop | Give the prop one point in the figure's own space, then solve both hands to it. The hands need their own shape, see [Hands that fit a prop](#hands-that-fit-a-prop) | Tea tray |

**Holding a load clear of the leg.** A hanging palm is about 32 cm from the middle of a medium figure, and the outside of the boot is about 19 cm. A parcel is 35 cm across its narrow side, so half of it reaches 17 cm back toward the leg. From a hanging palm it would cut into the leg, so its hand is held 40 cm out. `out` in the [odd-job data](../../src/assets/geometry/odd-jobs.ts) sets this for each load. The load also turns to run fore and aft. The handle then lies along the closed fist, and the narrow side faces the leg. The gap is about a centimetre beside the widest legwear, and 2 to 4 cm beside regular trousers. **Midnight Flares** are widest at the hem, about 22 cm out. **Oat Linen Culottes** are widest higher up, where the rim of a pail hangs. Check a new load against both. Build and height do not change the width of the legs. Try it with a suitcase: turned across your body it knocks your knee.

**The toolbox and ring buoy.** The host used to place the toolbox about 10 cm outside the hanging palm and the ring buoy about 25 cm outside. Both now sit closer, and the left hand reaches to the real handle. The buoy is carried by the top of its grab line, about 10 cm off the ground. The host sets an item above the player's feet and the figure is drawn 5 cm higher, so the solver takes that 5 cm off. A short, lean carrier's shoulder drops toward a wide load by up to 6 cm in a stride or a jump, and an odd-job load draws it down by up to 8 cm. This is less than the limit we allow for the wheelbarrow.

**The handle runs through the curled fingers.** `crewToolGrip` is where a tool shaft lies against the palm. A handle that you carry sits in the hook of the fingers, 3 cm nearer the body. That point is `crewHandleGrip`. With the tool grip, the numbers matched but the fist closed beside the handle. Look at your own hand around a bucket handle: the weight rests on the fingers. Check a grip from behind and from outside, where a gap shows first. A [carry test](../../test/crew-carry.test.mjs) also measures the drawn fingers all the way round the handle, so it does not depend on the number being tested.

**Keep the item with the figure on screen.** Each screen draws a player a little behind the host's position and eases toward it. The toolbox used to ease separately, so it left the fist by 5 to 12 cm in a jump and by over 30 cm in a sharp turn. [Held items](../../src/held-item.ts) now sit beside the drawn figure whenever the carrier is on foot. The host still decides where the item is for everything else, such as setting it down. Moving a mount also moves where the item lands. The pickup distance stays the same.

**A full hand stays full.** A hand on a handle moves there at once and does not ease toward it. While easing, the torso's twist would pull it off the handle in mid-stride. With an odd-job load in the right hand, a crew member waves with the free left hand, leaning and twisting the other way so it is plainly the same greeting, and does not touch their temple in thought. The wave matters: on the [west track](../mechanics/west-track.md) it shows a partner that the scout is calling Jo over. The arm with the load stays still while the free arm swings, and that difference reads as weight. While a carrier rides in a vehicle or sits down, the load is out of sight.

**Small rescue gear.** The radio, whistle, flashlight, first aid kit and throw bag used to share one spot in front of the chest, whatever their size. The arm took a fixed pose, so the palm was about 10 cm from the piece and the gap changed with height. The kit and the throw bag floated beside the wrist. Each piece now has its own hold in the [gear data](../../src/assets/geometry/rescue-gear.ts): where the fist goes, which point on the model rests in it, how the model is turned and how far the fingers close. `gearMount()` in [`rescue-gear.ts`](../../src/rescue-gear.ts) turns that into the host's position, and the arm is solved to the same fist.

| Piece | How it is held | Why |
| --- | --- | --- |
| Radio | Upright at the chest, screen toward the carrier, fingers half closed round the case | You read a radio and speak into it. A closed fist would pass through the case. |
| Whistle | On top of the closed fist at the chest, mouthpiece toward the carrier | It is smaller than the fist, so inside the hand nobody could see it. |
| Flashlight | Low at the side, along the closed hand | The fist's opening points forward when the arm hangs, so the beam does too. The beam is a cone about 32° wide. Held level, its lower edge meets flat ground at the lens height ÷ tan(half the angle), so lowering the lens from 1.0 m to 0.76 m brings that from 3.5 m to 2.7 m ahead of the lens. With the forearm raised, the barrel would have to cross the fingers. |
| First aid kit | On its edge by a handle, like a small suitcase, cross facing out | A case this wide hangs clear of the leg, and a partner beside you sees the cross. The handle moved from the lid to the back edge. The cross is white on green because the red cross is [a protected emblem](../field-guide/practices/small-jobs.md#skills-and-kit). |
| Throw bag | By a webbing loop over the open top | The bag had nothing to grip. |

The turn belongs to the hold, not to the piece. A kit carried on its edge must lie flat again on the ground, cross up, where a partner looking down can find it. The first version kept the turn, and a set-down kit sank 13 cm into the grass. The host now clears it wherever a piece leaves the hand: put down, left by a crewmate who respawns or stays away, or loaded from an older save. The ring buoy had the same fault.

Look at your own hand while you hold a phone, a pen and a shopping bag. How far do your fingers close each time?

**Five centimetres, everywhere or nowhere.** The host measures from the ground, and the figure is drawn 5 cm higher so its soles do not sink in. The toolbox solver allowed for that, but the crate and extinguisher solvers did not, so the hands sat 5 cm above their marks. The Workbench hung its crate from the figure and hid the mistake. Both solvers and the Workbench now allow for it, and so does the market basket, which uses the crate's grips. The tea tray needs no allowance, because the tray and both hands are placed from [one point on the figure](#hands-that-fit-a-prop). So do the Workbench's extinguisher studies. Test a hold against the place the host gives, not against a copy fixed to the figure.

**One gap is left.** A full-size extinguisher stands so close to the shoulder that the arm cannot always reach its handle while the torso twists. In a walk the hand misses by up to 7 cm at worst. Standing still it meets the handle, and the smaller pickup extinguisher is met at every step. Moving the tank further out is an [open question](../open-questions.md).

**A parcel needs something to grip.** The cords crossed flat on the lid and the fist rested on the box. They now rise into a loop, with 6 cm of room for fingers.

**When the hand is needed for something else.** You can pick up a crate while you carry a sand bucket for an odd job. The bucket used to hang from the right fist and cut through the crate. The load is now drawn only while the right hand holds it, so it is out of sight while you carry a crate, a basket, tea or small gear, push a wheelbarrow, play a game, turn a crank or swim. It comes back when the hand is free. Somebody with loads from two jobs shows only the one the arm is posed for. The carrier still has the load, and the job's text and map marks do not change. `hangingLoad()` in the [grasp module](../../src/assets/crew-grasp.ts) decides for both the arm and the prop.

| Option for a crate and a load together | Why it was or wasn't used |
| --- | --- |
| Hide the load while the hand is busy | **Used.** It already works this way while riding and sitting, and the job does not change. A partner cannot see the load for that time. |
| Set the load down when a crate is picked up | It would undo a player's work because of how a picture looks. |
| Refuse the crate | A player with a parcel for the far side of the island could not help a partner with a delivery. |
| Move the load to the back or the elbow | A pail of sand does not hang from a back, and each load would need its own strap. |

![Before and after rows of a short, a regular and a tall crew member with a radio, whistle, flashlight, first aid kit, throw bag, parcel, and a crate while carrying a bucket. Before, the gear floats beside the hand and the bucket cuts into the crate. After, the hand holds each piece and only the crate shows.](../images/crew-small-gear.jpg)

| Option | Why it was or wasn't used |
| --- | --- |
| Move each load down by a fixed amount | The gap changes with height and with every step. |
| Let the arm swing and hang the load from the palm | The palm would meet the handle, but the parcel and kit would pass through the leg. |
| Hold the load beside the hip | **Used.** It clears the leg, and a steady arm reads as weight. |

[Carry tests](../../test/crew-carry.test.mjs) walk every build and height through a full stride. They place each held item with the host's own code, then measure from the hand to the item. For small gear they use the drawn skin of the fingers. They also follow a toolbox through a jump and a sharp turn. To see it, open [Crew character](../../workbench.html#crew) and choose **Carry toolbox**, **Carry ring buoy**, **Carry sand bucket**, **Carry feed bucket**, **Carry odd-job first aid kit**, **Carry parcel** or one of the rescue pieces from **Carry radio** to **Carry throw bag**. Change **Height** as you go. Turn on **Wave with a free hand** to see the greeting with a load. It shows with odd-job loads only, because in the game a crew member holding a toolbox, crate or rescue gear does not wave.

![Before and after pairs of a short, a regular and a tall crew member walking with a toolbox, ring buoy, sand bucket, feed bucket, first aid kit and parcel. Before, the loads float at the chest or beside the hand. After, each hangs from a closed fist beside the leg.](../images/crew-carried-props.jpg)

### Hands that fit a prop

Reaching a point is only half of a hold. The arm solver puts one mark on the hand against one mark on the prop. The fingers can still pass through it or float beside it. The [grip table](../../src/assets/geometry/crew-equipment.ts) gives the tea tray and the teacup a hand shape as well: the curl of the fingers, the opening of the thumb, and the turn and bend of the wrist.

- **Turn before you curl.** With the thumb up, a crew thumb sits in front of the palm and would pass through a board. Turning the tray hand about 56° moves the thumb outside the end rail and brings the fingers underneath.
- **The prop keeps its size and the hand does not.** A tall person’s hand is about 39% larger than a short person’s. The cup hold marks the palm and adds the cup’s own radius, so the palm stays at the wall of the cup for everyone.
- **Fit to the skin.** The [hold tests](../../test/tea-hold.test.mjs) pose the real hand surface and measure it against the tray and the cup for nine body shapes. They check that the thumb and index finger meet the tray, that the thumb and first two fingers meet the cup, and that the hand sinks less than 6 mm into the board, 4 mm into a rail and 12 mm into the cup. Depth counts from the nearest face, so in a 16 mm board it never passes 8 mm. The first limit was 10 mm and could not fail. Put a palm inside the board on purpose and check that the test notices. The tray has raised rails, and they count too. An early version checked only the flat board, so a thumb pushed through the rail and still passed. Lowering the rail and thinning the board to 16 mm each made one hold work for every hand. The numbers came from a throwaway search that scored the same distances, then from looking at the result. The first search ignored where the hand came from and held the cup from above like a claw, so always look as well as measure. Look from above the rail and from below as well, because the front view hides a thumb that passes through.
- **Test the figure that the game draws.** The first tests applied the grip themselves, so they still passed when the game stopped using it. The [placed figure test](../../test/placed-figure.test.mjs) now measures the drawn hands against the drawn tray and cup.
- **One point for the prop and both hands.** `trayPoint` in [crew reach](../../src/assets/crew-reach.ts) places the drawn tray and aims both hands, so moving the tray moves the hold with it.
- **Prop or posture.** A load also sets how the body stands. A crate bends the knees and braces the back. A tray does neither, and it stops the twist and sway of an ordinary walk, so the tea looks level.

| Option for the tray | Why it was or wasn’t used |
| --- | --- |
| Keep the crate hold and remove the crouch | The palms would still face the tray without holding it. |
| Keep the 0.76 m tray with a new hand shape | That width was chosen for the crate grip. It pushes the hands out past the shoulders. |
| Carry a cup without a tray | The tray shows from across the room that a guest has been to the counter. |
| A narrower tray, held under the ends just below elbow height | **Used.** |

## Archive of the early fittings

The images and dimensions in the following studies show how the earlier body and poses developed. For current proportions use the live **Crew character** preview.

![Front, side and back concept views of an islander with swept dark hair, a soft square chin, sea-green work shirt, ochre cuffs, straight navy trousers and flat-soled boots.](../images/crew-character-turnaround.jpg)

This generated concept explores one person and one outfit. The broad shapes and proportions are the reference. Fabric grain, individual fingers and tiny fasteners can disappear at game scale.

## Shapes to carry into the model

| Part | First fitting |
| --- | --- |
| Figure | The first model tried roughly four heads from sole to crown. Keep the current standing height and grip positions in world space. Give the shoulders a short slope, leave air between elbows and waist, and plant the soles flat. |
| Face | Let the forehead flow into full cheeks and a softly squared chin. Give the face a shallow front plane so the eyes and mouth sit on the face. Let a small wedge nose break the profile. Movable brows, an occasional blink and a slight smile should carry an expression with very little geometry. |
| Hair and headwear | Group hair into a few broad locks. A part, fringe or curl should make a person recognizable from the side. Fit a cap to the crown and keep enough hair at the temple or nape to preserve identity. Try close-cropped and tightly curled styles as well as the sweep on the sheet. |
| Clothes and hands | Give a shirt a shoulder seam, a cuff opening and a weighted hem. A gently boxy jacket paired with tapered sleeves makes the torso readable from behind. Shape the hand around a palm and thumb so a paddle or handle appears held. |
| Legs and feet | Let trousers hang in two distinct columns. A turned hem, a toe that points forward and a shallow heel give direction to a walking foot. |
| Color and finish | Use broad matte color fields, one small workwear accent and quiet shadows. A pocket flap, hat brim or rolled cuff can identify an outfit even when two players choose the same dye. Check brows and mouth against every starting skin tone in daylight and dusk. |

## First playable fitting

The shared crew factory now builds a canvas shirt with a weighted hem, rolled cuffs and a pocket, shaped trousers, flat-soled boots, and a thumb beside each grip. The cheeks taper into a chin. The hairline wraps around the nape and a swept fringe shows when the cap comes off. Uniform colors, skin tones and blinking use the existing appearance system. Inspect the same character in **Wardrobe → Crew character** or walk behind them in the **Coastal meadow** Composer preset.

![In-engine crew fitting at the Workbench, front and rear bareheaded, carrying a crate in uniform, and seated with a paddle.](../images/crew-first-fitting.jpg)

## Earlier silhouette and facial style

![Front, side and back comparisons of the revised swept curls. Each pair shows the live model on the left and the illustrated reference on the right.](../images/crew-turnaround-comparison.jpg)

Open **Wardrobe → Crew character → Compare turnaround**. Use **Front** to compare cheek width, the shoulder line and how much trouser shows below the shirt. Use **Side** to compare the nose, the sweep of the fringe and the toe of the boot. **Back** is the view players see on the walk to the harbor. Look for the nape above the collar and clear space between the forearms and the shirt.

The **Swept curls** style has a rolled forelock above one brow, staggered tips at the temples, and overlapping locks sweeping from the crown to the nape. The cap uses a smooth cropped silhouette at the temples and nape. Check that the hairline meets the cap cleanly from the front, side, and back. Keep the crown and nape recognizable at the usual follow distance.

**Close coils** sit close to the head and catch the light across a rounded, textured crown. **Low bun** pulls the hair back into a small knot at the nape, low enough to show beneath a work cap. Both are starting choices in the home wardrobe. In the Workbench, use the same hair color, pose, and light when comparing skin tones, then turn the figure to check how the face reads in shade.

![The four skin tones under the same daylight, followed by front and rear views of close coils and a low bun with and without a cap.](../images/crew-hair-and-skin-fitting.jpg)

This early fitting used a wedge nose and two smiles. For the current shapes and movement, see [Reading a face](#reading-a-face).

In this study the shirt hem sat about 0.77 m above the soles. The shoulder, hip and tool-grip pivots stayed in their earlier positions so the same base can carry a crate, paddle and swim. Try a cap, change the hair and skin colors, then switch to swimwear and bare feet. The Lagoon swimsuit has two broad straps across the inner shoulders, a scooped neckline in front and back, and bare outer shoulders. The straps share vertices with the body of the suit, which continues through both legs. Check the shoulder line and the hip silhouette with arms lowered, through the swim stroke, and seated in the skiff. The approved silhouette is the base for new wardrobe fittings.

## Motion and wardrobe fitting

![Six frames from the playable model showing the swept hair, bareheaded profile, back of the cap, running boots, swimsuit in motion and seated paddle grip.](../images/crew-motion-fitting.jpg)

Start in **Wardrobe → Crew character**. Pause **Sprint** mid-stride and orbit behind the raised heel. The shin and boot should swing together while the planted leg takes the weight. Repeat with bare feet. In **Swim**, watch both knees gather and extend through the stroke, then scrub back to **Idle** and check the shoulders around the neck.

For the Lagoon fitting, select **Shirt or swimsuit → Lagoon swimsuit** and **Animation → Swim**. Pause at 0.0, 0.4, 0.8 and 1.2 seconds, then orbit half a turn and scrub the same poses from behind. Watch where each strap crosses the shoulder as the arms spread and gather.

![Matched front and rear Workbench frames at four points in the Lagoon swimsuit stroke.](../images/crew-swimsuit-stroke.jpg)

Switch to **Paddle skiff** and orbit along the gunwale. The lower hand works the blade on its own side while the opposite palm holds the upper shaft. Both knees bend beneath the seated figure. Use **Carry crate** to check the downward glance, then check the cap strap, nape and collar together from the follow-camera distance in Seabrook.

## Seabrook clothing counter fitting

![Five outfits on the crew character, standing from the front and walking away. Left to right are the Squid Slicker, Star Chart Sweater, Kelpwing Vest, Beacon Jersey and Dune Fox Pullover.](../images/seabrook-collection-fitting.jpg)

In **Wardrobe → Crew character**, mix the counter items using **Hat**, **Shirt or swimsuit**, **Bottoms** and **Shoes**. All forty everyday pieces and the four rotating work tops are available here before purchase. For an in-game check, buy an item at Seabrook’s clothing counter and apply it in the wardrobe.

- Pair the **Reedlight Crown** with each hairstyle and use **Carry crate**. Check the open weave against the crown of the head as the player looks down.
- Try the **Kelpwing Vest** and **Shellstrap Sandals** in **Walk**. Watch the straps over the toes as the ankles turn. Switch to **Swim** and **Dive with fins**. The sandals come off, the exposed calves and feet keep the selected skin tone, and the fins have their own rubber finish. In **Mask**, watch the bare toes point and trail the alternating kick. The fin blades already extend along the shins, so the ankles flex less in **Dive with fins**. Return to **Walk** to check that the sandals reappear.
- Seat the **Signal Sail Trousers** and **Lighthouse High-Tops** in **Paddle skiff**. Scrub the stroke and check the knee patches, trouser cuffs and boot collars. Switch to **Sprint** and follow the raised heel.
- Compare the same piece on the market counter and on the player. Keep its cut, one identifying motif and the main color readable at follow-camera distance.

![The second Seabrook collection in the Workbench, from the front at rest and from behind in mid-stride. The five looks feature picnic checks, bramble argyle, dockside denim, trail quilting and a storm sweater.](../images/seabrook-market-day-fitting.jpg)

Try the **Picnic Straw Boater** with **Rail Stripe Jeans**, or the **Bramble Beret** with the original **Beacon Jersey**. Pay attention to the brim against the hairline and to whether the fabric pattern still reads when a crewmate walks away.

## One cast, many walks

The pictures above record earlier fittings. Compare the current [crew](../../src/assets/crew.ts) and [Seabrook neighbours](../../src/assets/neighbours.ts) on the same orbit. Cover the name. Who would you recognise on the other side of Ferry Green? What did you notice first?

- Kit has round eyes, straight brows, a pencil tucked by the cap and an inky hand that comes up in conversation. Mara has an angular face, narrow eyes and a sea-coloured scarf. Kit has light freckles. Mara’s run across the bridge of the nose. The two people who remember a little boat should look like they belong to the same place.
- Tove wears round walnut spectacles over almond eyes. Bram has full brows and a curled moustache. Both use the same fittings as the players.
- Ines has soft eyes, close coils and a bow mouth. Look for matching earrings on Ines and Nell, whose eyes turn up at the corners. Wren has a long face, arched brows, gold studs and a deep blue scarf.
- A glance has a limit. Someone passing close by can draw a look and lift an eyebrow. Walk behind them and the head eases forward. A villager who stops to listen turns to the speaker. Conversation adds a little motion in the mouth, chin, brow and hand. A shoulder dipping under the weight of the ropes gives the eyes a different expression again. Each client times these [gestures](../../src/assets/crew-gesture.ts) locally, so the same conversation can have slightly different timing on the two screens.

During a nearby conversation the [camera](../../src/conversation-camera.ts) tries a closer view of both people with room for the dialogue card on the right. It tries the other side if a sight line is blocked and uses the wider framing on a narrow or short screen, on uneven ground or when there is too little space. On a phone, check that the faces sit above the card and the lines scroll while **Close** stays in reach. Closing the conversation returns to the player’s usual camera controls.

### Testing a silhouette in motion

Freeze the moment of contact. The heel of a boot, a hand on a handle or the lower edge of a crate reveals more than a flattering idle portrait.

1. Pause **Walk** and move the time by small amounts. Look for a bent knee as the weight comes down, the opposite shoulder coming forward, then the heel lifting. In the field, check the foot supporting the body against a painted stripe on the road. Compare a stop on a sloping verge. Knees, ankles and feet are solved independently on each side.
2. In **Carry crate**, check a hand from the side. The fingers spread down the face of the box and the hips sink. During **Throw crate** watch the box rise as the weight shifts. The existing interaction points still belong to the simulation. The renderer solves posture around them.
3. Switch between a canvas shirt, the Bramble Argyle Cardigan and bare shoulders. All three follow the same shoulder bridge. On a tight bend a long sleeve ends over the wrist. The rest of the hidden forearm is omitted. Each hand has four tapered fingers and an opposing thumb. Their rounded pads spread, relax or curl around the same point used for a tool. Check the palm from the inside in addition to the silhouette.
4. Try **Haul Goldfinch** from behind and at three-quarter view. The arm carrying the line trails behind the body. The other helps with balance. Then inspect **Market day** in [Two Left Boots](../workbench.md#two-left-boots). The two players use opposite hands on the forward extension keys. As the tune starts, circle the group. Nell should look toward the performers even when the camera is behind her.

The upright body is stylised. Heel and toe placement approximate the support plane under a shoe. The solver does not simulate friction, full body dynamics, finger collision or a different grip for every prop. Tight turns, steps at a cliff edge and fast changes of pose need a separate check in play.

## Review with one playable figure

1. Open **Wardrobe → Crew character** in the Asset Workbench. Save the current front, side and rear views. Compare one proposed base in the same light and camera, first bareheaded, then with the existing cap. Use the third-person rear view for the deciding shot.
2. Put two crew in the same color shirt at Seabrook. Have one turn and walk away. Can the other player recognize them from their hair, hat or garment silhouette? At island-view distance, can they tell which way the figure faces?
3. Scrub **Carry crate**, **Raise right hand**, **Paddle skiff** and **Swim**. Watch the thumb meet the handle, the sleeve follow the shoulder, and the shirt stay closed across the back. Orbit behind both shoulders to check the reported pale protrusions. Keep a screenshot and pose if anything clips or flickers.
4. At normal play distance, compare the existing crew and the first fitting. Ask each player which feels more at home by the ferry and which details helped them decide. Choose the head size and shoulder shape together before fitting shop clothing or career uniforms.

Use the same base and attachment points for everyday clothes, work uniforms and swim gear. The shirt, hair and skin tone in the sheet are one possible combination. A player should still look like themselves when a raincoat or rescue vest covers most of their outfit.

## The fittings belong to the person

[Frame fitting](../../src/assets/frame-fit.ts) checks the depth under the whole rim, including the low inside corner of a wide square frame. The bridge rests on the nose. The lenses use a curved translucent surface with a small highlight. They tint the eyes without simulating refraction. Moustache, beard and stubble follow the same face depth as the freckles.

Glasses, ears, facial hair and gathered locks share the moving head fitting. Braid and tail roots stay on the skull while the ends respond to movement. Ear scale stays centred near the attachment. Shoulder and face widths are visual choices. Speed, floor, collision, camera and the host’s interaction distances stay fixed. A dive mask temporarily hides the frames. A uniform can replace the clothes while leaving the person identifiable.

The same rig serves the two crew slots, the residents, the mirror and the Workbench. Keep saved choices intact. A missing choice uses the current default for that crew palette. Check new combinations in profile and from behind with both a cap and bare head, then looking at a partner through the mask and after surfacing.

### Under the awning

See the [shared tailor](../../src/assets/tailor.ts), [fabric maps](../../src/assets/weave.ts) and [patterns](../../src/assets/geometry/tailor.ts). The cut of the collar, placket, pockets, shoulder coverage, braces and tie makes a garment legible before its color does. The four counter pictures are close views of the production shirts on the same invisible stand, rendered at 704 pixels and reduced to 176. If a cut changes, check its picture too. Try the hood from the back in rain, the checked apron while sitting, the lapels in profile and the smock on a broad frame. The fire crew wears its own colors.

The torso stretches about the hips. The head compensates for that stretch. All statures share the same inseam and ground solution. At the surface the body bobs a little higher for a shorter swimmer. No choice changes a collision shape, reach check or movement speed. Hands aim for points on the head and lap in their moving frames, with a different rhythm for each person. The idle gesture yields to walking and active hands. Landing compresses the body briefly.

Only the lower part of the new shells ripples with stride. Damp cloth darkens, catches light and moves less. The players use local rain exposure, shelter and immersion. Dampness and hair movement are visual, with no penalties or saved wet state. Compare at the same moment in the [Workbench](../workbench.md#make-a-wearable-pair-of-glasses). This is a lightweight approximation. At extreme bends or with a thick hat, small intersections are still possible.

### A small moving canvas

A drawn emblem goes on the back because it faces the person doing most of the walking. The [wrap surface](../../src/assets/wind-wrap.ts) bends from a fixed neckline. The folds gather above the shoulders. The slicker has extra room for a hood. The outer rows move with stride and flutter less in damp cloth. A collar, bound seam, knot and pin carry the colors around to the front. During a swim the wrap is stowed. This avoids covering the mask or stiffening behind a diving swimmer.

The moving grid has 20 × 22 quads. It shares a mipmapped print with [the drawing tool](../workbench.md#draw-a-wrap-for-your-partner). Changing a stitch replaces texture data while keeping the cloth mesh. Changes to the cut or yarns rebuild only the wrap. Inspect the edges over a tied apron, the rear of a hood, the tablet-sized mirror and a low camera behind a running friend.
