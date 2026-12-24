# The animal kit

**Type: explanation (craft), with a how-to at the end. Status: preview** (Workbench and selected Juniper habitats). **Last tended 2026-12-20.** Model purpose: **illustrate** how an animal moves and how it changes its mind, so a player can recognise the animal and read what it is doing. It does not predict real animal movement.

The animal kit builds an animal from a model, a set of clips and a behaviour table. It was made for the Highwood animals in the [field guide](../field-guide/highwood-animals.md), and the Workbench's [animal studies](../workbench.md#model-and-animate-animals) are where you shape and check one.

## Goal

A player should be able to tell a roe deer from a fox at forty metres, and tell *grazing* from *alert* without a label. That needs four things:

- a silhouette with the right proportions;
- limbs that bend the right way;
- feet that stay where they are put;
- a small set of behaviours with visible reasons for changing between them.

An author should be able to add an animal by writing data, and check it by scrubbing time back and forth.

## Technique

The kit has three layers. Each can be used without the one above it.

| Layer | What it does | Where it lives |
| --- | --- | --- |
| **Body** | Builds jointed meshes from a model and applies a pose to them. | [`animal-rig.ts`](../../src/animals/animal-rig.ts) |
| **Pose** | Turns a clip and a time into joint angles. No scene and no clock, so tests can call it. | [`animal-pose.ts`](../../src/animals/animal-pose.ts) |
| **Behaviour** | Decides which state the animal is in, where it is and which way it faces. | [`animal-behavior.ts`](../../src/animals/animal-behavior.ts) |

### The model: joints and shapes

A **joint** is a pivot in a tree of transforms. Small details can ride directly on it. A loft joins elliptical rings, while a fan can make a feather. Parts that always move together can share a draw, with their colours baked into the vertices. A joint marked `mirrored` is written once on the right and built on both sides. The neutral model stands at zero, with measurements in metres.

#### One skin over many joints

Look at the fox from behind as it curls. The white brush is continuous with the rump, and a change of heading pulls on the surface between them. The hare and roe deer share this method. Each has one deforming surface running from tail end through cheeks to muzzle, branching into all four legs. The head carries separate accents including a pair of eyes that blink. The deer’s ears swivel out of step. Broad strokes of coat colour are evaluated once in the neutral pose. They travel with the animal.

1. Edit [a coat](../../src/animals/coat-recipe.ts) in the appropriate model under `src/assets/geometry`. Each spine row gives a centre above and ahead of the body pivot, two radii, pitch, joint or weighted pair, and optional upper and lower colours and transition height. The 16 points run around the animal starting on its right flank. The row at `station` lies across a pair of shoulders or hips. Leave at least two rows each side of the opening. The rings down the leg use height **from the sole** and distance ahead of the upper pivot.
2. [Join the rings](../../src/animals/coat-surface.ts). Each leg reuses the 16 vertices round its opening. Filling that hole first leaves an extra face inside the animal. Tests catch that by counting directed edges. A closed surface here has one of each direction at every edge.
3. [Refine once](../../src/math/subdivision.ts) with Catmull–Clark subdivision. Average each face, build a point across each shared edge, then move each old vertex using the surrounding faces, edge midpoints and its original position. Average from the untouched rows. Using an already updated neighbour gave one side of a symmetrical cage a different shape. See [Illinois CS 418, subdivision surfaces, slide 53](https://courses.grainger.illinois.edu/cs418/sp2018/slides/Subdivision.pdf#page=53) and source `illinois-subdivision`.
4. Refine colours and joint weights in the same pass. Keep the four strongest influences and normalise them. [Bind the surface](../../src/animals/coat-mesh.ts) to the same nodes the joint overlay shows. Each instance has its own skeleton, with the neutral surface cached per authored recipe. Release the skeleton on disposal.

#### A mark that stays on the coat

Open [Clover](http://localhost:5173/workbench.html#farm-clover) and change **Activity** from **Looking around** to **Foraging**. Follow the edge of a flank patch. Where the skin stretches, the edge goes with it. [Bramble](http://localhost:5173/workbench.html#farm-bramble) uses a pair of tapered marks beside her eyes.

The [stencil](../../src/animals/coat-surface.ts) works once on the divided cage in its original pose. Translate a vertex to the centre of an ellipsoid, rotate it in the side plane, shear sideways for a taper and divide each axis by its radius. Inside a unit sphere in those coordinates, blend the vertex colour toward the marking. A narrow smooth falloff softens the boundary. Folding the side coordinate with an absolute value gives paired markings. The bone weights and triangle order stay the same. A very thin mark can fall between vertices. Check from both sides before increasing detail.

#### Bending a limb

`upperM + lowerM` gives the extended reach. On deer and fox, `middleM` is the part of `upperM` below the added elbow or stifle. Set the two upper pivots accordingly. The wrist points forward and the hock back. The joint above each folds the other way. The hare has two segments above a long supporting hind foot. A foot pivot levels the sole at touchdown and limits toe rotation as the foot leaves the ground.

### The clip: waves and planted feet

A **clip** is one loopable motion, such as a walk or a head-down graze. It has two kinds of motion.

**Waves** pose everything except planted legs. Each joint axis gets a resting angle, a swing, a phase and a number of cycles per loop. A grazing deer's neck is a large resting angle with a small, fast swing for chewing. A mirrored joint takes its side's sign on the sideways axes, so one line flaps both wings or swivels both ears.

**Planted legs** are solved, not waved. The clip says which legs are on the ground and gives the gait:

- `stepM`: how far the body travels while one foot stays down.
- `duty`: the share of the cycle that foot is down.
- `liftM`: how high the foot is lifted on its way forward.
- Each leg's place in the cycle, and how far its left side trails its right.

For a planted step, sweep the sole backwards in the body frame at the speed the animal moves forward. Use the law of cosines to fold the limb to that point. On a three-part leg, locate the wrist or hock first, then fold the upper pair the other way. A leg can take more of its bend in the upper pair (`flex`). Offset a pair with `staggerM` at rest so one forefoot sits ahead of the other. In the first close grazing study the buck knelt with both wrists nearly touching its face. A longer neck, lower neck pivot, less pitch through the body and a stagger of 11 cm per side let it browse on its feet.

A clip with a gait has **no authored travel speed**. Its speed is `stepM ÷ (duty × cycleS)`, so the speed and the footfalls cannot disagree. A clip with no gait, such as a flight, has no footfalls to agree with, so its speed is authored as `speedMps`. Leave that out and the animal flaps on the spot.

Gaits differ only in timing:

| Gait | Timing | Used by |
| --- | --- | --- |
| Walk | Four evenly spaced footfalls, each foot down for more than half the cycle. | Roe deer, fox nosing about, marten nosing along a scent, otter, frog crawling, capercaillie and meadow pipit (two legs) |
| Trot | Diagonal pairs together, half a cycle apart. | Fox, common lizard, bank vole |
| Bound | Hind pair, then fore pair, each down for a quarter of the cycle, with the body sinking onto each pair. | Deer fleeing, hare, squirrel, marten loping, otter bounding, frog hopping |
| Two-footed hop | Both feet land together, down for about a third of the cycle. | Crested tit, whinchat |

A clip with no planted legs poses the legs with waves instead. That is how an animal lies down, or tucks its feet to fly. The tawny owl has no gait at all: it stands with both feet planted, or flies. The pearl-bordered fritillary has no legs, so all its clips are waves.

### When a fixed bone still looks longer

Compare the same buck standing, reaching across the grass and lifting its head again. At first the mesh shared the turn between just two bones, body and neck. A vertex half attached to each moved along a chord, taking the short cut inside the bend. The neck bone stayed the same length but a cross section over the chest shrank from about 24 cm to 13 cm. At grazing height the head seemed to be out on a thin stalk.

Three intermediate bands at the withers, collar and nape now turn about nearby pivots. The colour strokes stay on their original vertices. The same marks on the ground support the standing and grazing clips. The nose leads as the neck passes through level, then follows the bank beneath it. Solve for the ground first and ease the correction once. Easing inside every iteration introduced a visible tug at the end of the dip.

A quiet browse takes 1.12 seconds to settle. The last stride finishes at its usual pace. A nearby disturbance can interrupt the slower dip from the pose reached so far. The shared [pasture rig](../two-bells-meadow.md) still uses its own fleece and face. Its grazing reach must match the turf the host actually crops.

To check the [skin as well as the skeleton](../../test/animal-coat.test.mjs), follow opposite pairs of vertices through eight sections from the shoulder to the skull. Join the midpoints and compare their total length with the starting pose. A curved neck has a longer outside edge than inside edge. Test the arc through the middle and the depth of each section independently. Sweep the feet and muzzle at 60 samples per second on flat ground and on ten Westfell slopes. Also step sideways in the [Workbench](../workbench.md#model-and-animate-animals) to see if the nearer knee hides the farther one. These are measurements of this game rig.

### From grazing to the feed rail

Each [animal in the field](../../src/simulation/farm-range.ts) has its own speed, turning limit, feeding spots, pauses and destination in the open shelter. Distance travelled advances the stride. Both clients get the same heading and location from the host. A call changes where the animal walks. The care prompt waits for the animal to arrive. A call to the two hens waits for both. The [range test](../../test/farm-range.test.mjs) follows all four on turns and on the way back in.

Place someone just beside a route to shelter. Each animal checks the line to its own gate and can turn through a familiar grazing spot to get around a visitor. A line that just clears a person can slip a millimetre either way when a position is rounded. Once the animal faces the gate, allow the same 2.5 cm margin that ends a step. Keep the full clearance when choosing a new detour. Skip stops already within the arrival margin, or a hen can keep choosing the patch she's standing on.

For Clover and Bramble, [farm stance](../../src/animals/farm-stance.ts) offsets the two sides by half a stride and staggers the forelegs relative to the hind legs. Pitching the body to graze changes the height of the shoulder above the ground. Solve from that new height to keep the feet under the animal. Poppy and Dot swing their legs out of phase and raise their bodies a little on each step. This is a level-field study. Use the forest contact checks below before moving the same animals to a hillside.

Watch the hens during a call. At ten motion samples a second they can cross nearly half a stride between samples. If a browser eases towards the nearest position on a repeating cycle, a lagging foot can take a shortcut backwards. Use [signed travel](../../src/animals/farm-stance.ts) between host samples to count full steps and ease the distance still to go. Keep the sign when an animal backs out of its bay.

For feeding, check the animal and the shelter together. In **Feeding at the rail** stop each hen at 0.20 seconds. Where does the beak land after turning the bird to face its own side of the stall? A single pan left both birds pecking bare straw. Two small scatterings of kernels bring the food to them. Watch Poppy and Dot together in play with the troughs full. Also compare Bramble's reach on short grass with the hanging browse.

### Forest contact

[The slope solver](../../src/animals/roe-stance.ts) keeps the clip’s fore and aft steps. It pitches the shoulders with the hill and lowers the hips until all four legs can reach. It samples the heel, toe and sides of each hoof, tips the sole, then limits toe-off by the clearance left after planting. The planted hoof can rock a little on a crease. Follow the actual position of the nose when checking the feeding pose. The head can reach a different part of a slope than the feet. A separate [local plane](../../src/animals/bank-angles.ts) tilts small mammals in the Hollow and the bank vole in the Workbench habitat sandbox.

The [surface test](../../test/animal-coat.test.mjs) applies Babylon’s actual bone matrices to the weighted vertices. Across 150 points and headings in Westfell, the lowest visible hoof point on a planted foot must stay within 5 mm of the mathematical terrain for each of five clips. The body transform, blended foot targets and total joint sweep share one support weight. For the buck, this finishes the last stride in 0.45 seconds while the head dip takes 1.12 seconds. Folding to blended foot positions fixed a problem where the middle of a transition could drive a foot through the floor by nearly 8 cm even though each end of the animation passed.

For a tree bird, use the actual rings under its toes. The tree generator returns the spine of the trunk and each drawn limb. [Bird seats](../../src/woodland-sites.ts) turn them with the planted tree, apply its size and sink the root to the same footing. The woodpecker braces against the interpolated radius, hopping in small increments and drawing its head back before probing. The jay folds its wing against its side and the owl roosts above a weathered lower limb. The birds share the joint builder. The two tree birds take movement from the host instead of the standalone animal catalogue.

### The behaviour: states, dwell times and reactions

Each animal has a handful of **states**. A state names its clip, how the animal moves (stays put, wanders its range, turns to face a threat, or runs from it), how long it lasts, and what may follow with what odds.

**Reactions** are checked first, in order. The first one whose condition holds decides the state. Conditions are the distance to the nearest walker, daylight, and rain. Daylight is the island's one clock, `isNight` in [`weather.ts`](../../src/weather.ts): day runs from 6 to 18. Dawn and dusk are not yet a condition of their own, so an animal that is really busiest at twilight is simply awake by day or by night here. A typical animal reads:

1. A walker within the flight distance: **flee**.
2. A walker within the alert distance: **alert**, and turn to face them.
3. Darkness or heavy rain: **rest**.
4. Otherwise carry on, and when this state's time runs out, pick the next one by its odds.

Not every animal reads that way, and the differences are data, not code. The pine marten rests on *daylight* and is up at night, as does the otter, which has no rain rule at all. The common frog rests on a condition no other animal rests on, rain *at or below* a level: it tucks away on a dry day and comes out at night or when it rains. The common lizard and the pearl-bordered fritillary use the same condition another way, to let them notice and flee a walker only while it is dry enough. The crested tit, like the capercaillie, flees with a flight clip, so it leaves the ground, and so does the meadow pipit. The common lizard hides above 30% rain, well before the others take shelter. The tawny owl rests on daylight and has no rain rule; at its day roost it does not turn alert, and only flies when a walker is within its flight distance. The whinchat, the tawny owl and the pearl-bordered fritillary flee with a flight clip. The fritillary roosts in the dark or above 20% rain, and a roosting one does not react to a walker. The bank vole has no daylight rule, so it is about at any hour.

A state can also hold on while a condition lasts, so a fleeing deer keeps running until the walker is well behind it.

When the state changes, the pose cross-fades from the old clip to the new one. The standalone **Live** run waits for the full blend before switching again. In the island clearing the pose blender can interrupt a slow dip after the usual 0.45 seconds. The startled buck leaves from the posture it has reached.

## Why it works

- **Recognition comes from proportion and joint direction**, which data holds well. Smooth skin does not matter at the distances players see wildlife.
- **Solving the legs removes the commonest fault in simple animal animation**: feet that slide or float. A waved leg slides by about a third of each step. A solved one cannot, as long as the animal travels at the clip's own stride speed, which the kit's behaviour always does.
- **Everything is a function of time, a seed and what the animal senses.** The same seed with the same settings held throughout gives the same animal, so a setup link reproduces a behaviour and scrubbing backward works: the run replays from the start, at about 0.02 ms per simulated second. This holds for a Workbench study, where the walker, hour and rain are constants. It does not yet make two players agree in the game. A replay applies *today's* stimuli to the whole past, so a player who joins late, after a walker has come and gone, would compute a different animal. That is decided: the host owns each animal's state and sends it to every screen ([living habitats](../design/living-habitats.md#never-the-same-twice-and-still-the-same-for-both-players)). The [living habitat simulation](../../src/habitat/habitat-sim.ts) is built that way; Juniper runs it on the host near either player. A reload retains the journal while the living patch starts again.

## What failed

- **Waving the legs.** The first sketch swung legs with sine waves. The feet slid, and making the swing bigger to cover ground made it worse.
- **A hard limit on leg reach.** When a foot was too far to reach, the leg locked straight and then snapped bent on the next frame. The solver now eases into full stretch over the last fiftieth of the leg.
- **The hock at mid-leg.** The first deer had its hind joint halfway down, which read as a knee bending backward. Lowering it and adding the thigh's forward bulge fixed the read. A [reference photo](../workbench.md#model-and-animate-animals) shows this at a glance.
- **A fan tail from one joint.** Raising a tail and spreading it are two rotations in a fixed order, and a single joint applies them the wrong way round. The capercaillie's tail is a base joint that raises, carrying three feathers a side that spread.
- **A walk with the feet in the wrong order.** The first deer and fox walks landed each hind foot and then the *opposite* fore foot (a diagonal-sequence walk). Lateral-sequence walks are the most common among mammals (*source: wikipedia-gait*): hind foot, then the fore foot on the same side. *Unsourced: that deer and foxes in particular walk this way, and this wording of the footfall order.* It is one number, the fore legs' phase, and it was caught by listing touchdown order rather than by eye.
- **Two reactions that undid each other.** The fox's walker reaction took *resting* to *watching* and its rain reaction took *watching* back to *resting*, so in rain with a walker near it changed state three times a second. A reaction's `from` list must never let two reactions form a loop. A test now runs every animal under steady mixes of walker, hour and rain and fails on chatter.
- **A habitat site that was not that habitat.** The Workbench stood each habitat's animals at a named place, and nobody checked the place against the island's habitat model. Fallow Ridge's pin is pinewood, so the heath animals stood under a pine; the flattest spots that the model does call heath turned out to be graded road. Each habitat now has its own site in [`workbench-wildlife-studies.ts`](../../src/assets/recipes/workbench-wildlife-studies.ts), and a test holds every site to dry land, off the roads, where that habitat has the strongest claim.
- **A sleeper that took a step.** A resting animal that a walker woke went alert, then into a travelling state for one cross-fade, before the hour sent it back to rest. When a state ends, the kit now checks whether the next state would be sent straight on by a reaction, and goes there directly.
- **A rest that only darkness held.** Animals sent to rest by rain stood up when their dwell ran out and were sent straight back. A state's `holdWhile` can now list several conditions, and rest holds on darkness or heavy rain.
- **A cold animal that fled in the dark.** The common lizard and the pearl-bordered fritillary cannot move fast until the sun has warmed them. Each was sent to rest only from its everyday states, so one that a walker had made wary by day could still bolt or fly after dark. Their alert and flee rules now also need daylight and little or no rain, and darkness or rain sends them to rest from any state. A test that reads an animal's habits from its rules skips any rule that names a walker.
- **A grazing animal that tracked the walker.** Every still animal turned to face a walker at any distance. Only watching and fleeing states turn for a walker now.
- **Lower legs with no joint.** The fox's black lower legs began abruptly under the thigh and showed a gap when bent. A coat-coloured ball at the joint, as the deer has, closes it.
- **A wing folded flat like a shelf.** The capercaillie's folded wing swung back but stayed level. It needs a roll about its own length so the trailing edge hangs down along the flank.
- **A wing that folds.** A long wing needs two joints, an arm and a hand, as the tawny owl has. The hand folds under the arm by a roll about the wing's chord (the joint's z axis). A swing in the wing's own plane flips the feathers to the wrong side.
- **A head that turns level.** The tawny owl is modelled level, as it flies, and stands upright by pitching its whole body. A bird posed that way needs a neck joint to take the counter-pitch, so that the head can turn about a true vertical.
- **Mirrored feather fans.** The mirrored copy of a fan is wound the other way from the original ([`animal-rig.ts`](../../src/animals/animal-rig.ts)), so both sides face the light alike.
- **A blend that advanced in steps.** The behaviour runs at 60 steps a second, and a cross-fade timed in whole steps stuttered between frames. The fade is now timed continuously.

### A short walk at the water’s edge

On the [shell strand](../field-guide/places/shell-strand.md), we can try a smaller model of movement. Sample a line across a beach. Where it passes from wet to dry, bisect the interval several times. Use the local slope to step along the bank, then fit each new point to the height above the water again. Check the middle as well as both ends of each step. A strip beside two boulders passed the height check and still put birds inside stone. We now check the [solid scenery](../../src/simulation/strand.ts) too.

One or two birds can share that strip. Leave the sides of their patrols separate. If either visitor approaches, give the bird room for a short sideways step. The first version pulled the bird to the far end of its run. A quick pass by a player could drag it back through its own footprints while it was still looking the other way.

[Feet turn towards the actual movement](../../src/assets/strand-steps.ts). Shorten the stride during a tight turn. Advance the leg cycle by distance travelled and let the bill keep its own time. To check the result, look down from the landward side and send a partner along the shore. In the [movement test](../../test/shell-strand.test.mjs), compare the bird’s displacement with the direction of its bill. A negative dot product during a step is a clue that it is sliding backwards. Rewind or switch birds and the pose starts fresh.

Now jump. We used to check only people with their feet on the ground, the rule for bending grass. That made a walker disappear from the bird’s world at takeoff and return in an instant. Birds lurched almost half a metre. Measuring distance in three dimensions gives a continuous response through the jump and lets a glider pass high above. The same test now includes takeoff and landing at three playback rates.

## Cost and limits

- **Budget.** One skinned coat takes 3,426 vertices for a hare, 4,962 for a fox and 5,986 for a roe deer. Moving details such as eyes and ears add draws. The Hollow switches its small group off beyond 148 m from the camera. The host can keep moving animals out of view. There is no separate distant skin.
- **Footing.** The legs bend in the side plane. The Hollow uses a tangent under each body, so one foot can still miss on a sharp break or while crossing a log. The terrain mesh can differ slightly from the sampled height. Turns and changes in speed can slide a planted foot.
- **Perches.** A listening place supplies real branch anchors for the owl and jay and trunk contact for the woodpecker. The standalone marten, tit and otter studies have no climbing or swimming route.
- **Other bodies.** Most kit animals still have separate rigid parts. Their leaps and changes in posture are simplified. In particular the capercaillie has toes attached to the shin.

- **Study speeds.** The standalone fox’s fastest stride is about 2.9 m/s. A crewmate can walk at 8 m/s. In the standalone study a walker inside the alert radius can keep an animal watching indefinitely. The live woodland and Hollow simulations each set their own travel and responses.

- **Spine and senses.** Fox chest, rump and brush turn separately. The deer has a flexible neck but its body remains stiff along the back. A solo animal study has one simulated walker. On Juniper, the animals can react to either member of a crew.

- **No seasons, sexes or ages.** The capercaillie is always an adult male, the hare is always in summer coat. Reactions have no season condition, so the whinchat, a summer visitor, and the pearl-bordered fritillary, which flies from late April to June, are out all year.
- **An animal with no legs.** A model's `legs` table can be empty. The pearl-bordered fritillary rests on its body and only its wings move, with the fore and hind wing on each side as one joint. It cannot walk, cling to a flower or hold its wings at different angles.

## Where it lives

| What | Where |
| --- | --- |
| One model per animal | `src/assets/geometry/<animal>.ts` |
| One behaviour per animal: clips, states, reactions | `src/assets/recipes/<animal>-behavior.ts` |
| Shared motion types and leg timings | [`src/assets/recipes/animal-motion.ts`](../../src/assets/recipes/animal-motion.ts) |
| The catalog that lists every animal | [`src/animals/animal-catalog.ts`](../../src/animals/animal-catalog.ts) |
| Reference photos, with licence and author | [`src/assets/geometry/animal-references.ts`](../../src/assets/geometry/animal-references.ts) |
| The Workbench studies | [`src/workbench/animal-study.ts`](../../src/workbench/animal-study.ts) |

There are two ways to drive a body:

- **A solitary animal** uses the kit's own behaviour, `createAnimalRun`, as the Workbench studies do.
- **An animal in a habitat simulation** has its position and behaviour decided elsewhere. Juniper Hollow's [biome simulation](../../src/biome-model.ts) decides where its hares and foxes go, with navigation around trees and logs, and `createPoseBlender` poses the kit's body. [`biome-animal-states.ts`](../../src/biome-animal-states.ts) maps each thing the simulation says an animal is doing to a kit state: a hare *seeking* food hops as it does when *wandering*. A state the animal lacks throws an error, so a new simulation behaviour cannot quietly glide in the wrong pose. The blender holds each state for at least the blend time, and plays a travelling clip faster or slower (up to twice as fast) to match the speed the simulation actually moves the animal, because feet only grip when travel speed equals the clip's stride speed. The simulation moves its animals every tenth of a second, not every frame, so that speed is read through `createSpeedMeter`, which averages over about 0.3 s and gives the same answer at any frame rate. Reading it frame by frame gave zero, zero, zero, then a jump, and the legs stuttered. An animal the simulation has stopped stands, instead of hopping on the spot, and one stopped while fleeing sits up or stands to watch. Each behaviour file can name the state a stopped animal is posed in (`stopped`); without one the kit takes the first still state, which for the fox was curled up asleep, so the fox names *watching*.
- **An animal in a living habitat** works the same way one level up. The [living habitat simulation](../../src/habitat/habitat-sim.ts) decides each animal's place and activity from its hunger, the hour, the rain, cover, other animals and walkers. The `poses` row for each species in [`habitat-ecology.ts`](../../src/assets/recipes/habitat-ecology.ts) maps every activity to a kit state, and a test fails if a row names a state the animal lacks. The simulation moves each animal at the stride speed of the clip that activity shows, and takes its flight and alert distances from the kit's own reactions, so the two cannot disagree. See [living habitats](../design/living-habitats.md).

Saltwind's hares still use the older one-piece hare.

## How to check it

`node --experimental-strip-types --test test/animal-kit.test.mjs` runs [the kit's tests](../../test/animal-kit.test.mjs) for every animal in the catalog:

- every clip, state and reaction names parts that exist, and every leg reaches the ground when standing;
- a planted foot stays on the ground and does not slide, to within a fiftieth of the leg's length;
- the same seed gives the same run, forward or after scrubbing back;
- left alone, the animal reaches each everyday state and stays in its range;
- a walker makes it alert and then flee, and it settles afterward;
- a change of state never snaps the pose.

Then look at it. In the Workbench, open the animal under **Ecology → Animals**, choose **Side**, and step through each behaviour beside its reference photo.

## Add an animal

1. Find two Wikimedia Commons photos: a side profile with the feet showing, and the animal doing the thing it is known for. Record them in `animal-references.ts` with licence and author.
2. Copy the model of the nearest body plan: the fox for a four-legged walker, the hare for a hopper, the capercaillie for a bird. Set the body pivot's height to the leg length, then reshape the parts against the side-profile photo.
3. Copy that animal's behaviour file. Start with a standing clip and a walk, and check them in the Workbench before adding more.
4. Add both to the catalog. The Workbench study and the tests pick the animal up from there.
5. Run the kit's tests again. If a foot floats, the body is too high for the step: lower the clip's `root.lift` or shorten `stepM`.
6. Write the animal's [field guide](../field-guide/highwood-animals.md) entry, and say there what the model leaves out.

The two tree visitors are joint assemblies controlled by the listening place. Tree rings give the climber a surface to grip, a paired set of toes and the folded tail steady it against the stem. The owl uses a separate set of branches throughout departure and landing so the jay cannot arrive on a sleeping owl. An individual bird can still pass behind leaves. Look across the clearing before moving closer.
