# The animal kit

**Type: explanation (craft), with a how-to at the end. Status: preview** (Workbench, and Juniper Hollow's hares and foxes in the game). **Last tended 2026-12-05.** Model purpose: **illustrate** how an animal moves and how it changes its mind, so a player can recognise the animal and read what it is doing. It does not predict real animal movement.

The animal kit builds an animal from three kinds of data and three small pieces of code. It was made for the Highwood animals in the [field guide](../field-guide/highwood-animals.md), and the Workbench's [animal studies](../workbench.md#model-and-animate-animals) are where you shape and check one.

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

A model is a tree of **joints**. Each joint has a pivot, a parent, and a few simple shapes: stretched spheres for muscle and fur, tapered cylinders for shins and antlers, and flat fans for feathers. A loft joins elliptical rings along the body or a leg. Each row gives the distance along the axis, centre offset, half width and depth. The roebuck’s shoulder, belly, jaw and hocks use this shape. Solid colours are baked into the vertices of each joint so moving an ear does not cost a draw per marking. A joint marked `mirrored` is written once for the animal's right side and built on both.

Models are in real metres with the feet on the ground at zero, so a 20 cm squirrel and a 70 cm deer stand correctly beside the crew.

A **leg** names two joints, their two lengths, and which way the middle joint points when the leg folds. That last value matters more than any other for making a leg look right:

- A deer's or fox's **hind** leg bends *backward* at the joint you can see. That joint is the **hock**, which is the animal's ankle. Its true knee, the *stifle*, sits high against the belly, so the model draws it as the forward bulge of the thigh rather than as a joint.
- Their **fore** leg bends *forward* at the visible joint, which is the wrist (the *carpus*, often called the knee).
- A hare or squirrel sits on long hind feet, so its visible hind joint is a true knee and points forward.
- A bird's visible leg joint is also its ankle and points backward.

### The clip: waves and planted feet

A **clip** is one loopable motion, such as a walk or a head-down graze. It has two kinds of motion.

**Waves** pose everything except planted legs. Each joint axis gets a resting angle, a swing, a phase and a number of cycles per loop. A grazing deer's neck is a large resting angle with a small, fast swing for chewing. A mirrored joint takes its side's sign on the sideways axes, so one line flaps both wings or swivels both ears.

**Planted legs** are solved, not waved. The clip says which legs are on the ground and gives the gait:

- `stepM`: how far the body travels while one foot stays down.
- `duty`: the share of the cycle that foot is down.
- `liftM`: how high the foot is lifted on its way forward.
- Each leg's place in the cycle, and how far its left side trails its right.

From these the kit works out where each foot is. While a foot is down it moves backward under the body at exactly the body's speed, so on the ground it does not move at all. Then a two-bone solver finds the hip and knee angles that reach it, using the law of cosines.

A clip with a gait has **no authored travel speed**. Its speed is `stepM ÷ (duty × cycleS)`, so the speed and the footfalls cannot disagree. A clip with no gait, such as a flight, has no footfalls to agree with, so its speed is authored as `speedMps`. Leave that out and the animal flaps on the spot.

Gaits differ only in timing:

| Gait | Timing | Used by |
| --- | --- | --- |
| Walk | Four evenly spaced footfalls, each foot down for more than half the cycle. | Roe deer, fox nosing about, marten nosing along a scent, otter, frog crawling, capercaillie and meadow pipit (two legs) |
| Trot | Diagonal pairs together, half a cycle apart. | Fox, common lizard, bank vole |
| Bound | Hind pair, then fore pair, each down for a quarter of the cycle, with the body sinking onto each pair. | Deer fleeing, hare, squirrel, marten loping, otter bounding, frog hopping |
| Two-footed hop | Both feet land together, down for about a third of the cycle. | Crested tit, whinchat |

A clip with no planted legs poses the legs with waves instead. That is how an animal lies down, or tucks its feet to fly. The tawny owl has no gait at all: it stands with both feet planted, or flies. The pearl-bordered fritillary has no legs, so all its clips are waves.

### Forest contact

[The slope solver](../../src/animals/roe-stance.ts) takes the clip's steps and swing height, pitches the shoulders with the hill and lowers the hips until all four legs can reach. It then solves each knee against the height at that hoof. The resting pose already folds the legs. A regression test compares 750 poses on actual Westfell ground with the same clips on the level.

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

When the state changes, the pose cross-fades from the old clip to the new one over a fraction of a second. A state always lasts at least one cross-fade. That gives the animal a short reaction time and means a pose never jumps.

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

## Cost and limits

- **One mesh per shape.** A deer is 46 meshes and about 17,000 triangles. That is fine for a handful of animals near the player and too much for a herd. Before animals are placed across Highwood, the rig needs merged meshes per joint and a simpler far tier.
- **Legs move in the side-on plane only.** Animals do not lean into turns, place feet on slopes, or step sideways.
- **Flat ground.** A foot is planted at the animal's own ground height, so on a steep slope the downhill feet float.
- **Ground only.** The pine marten cannot climb and the crested tit cannot perch on a branch or cling to a trunk, though the real marten is a great climber and the real tit feeds on trunks and branches. The common lizard cannot climb, the meadow pipit cannot perch on a rock or post, and the otter cannot swim. The tawny owl and the whinchat stand on the ground, though the real owl roosts on a branch and hunts from a perch and the real whinchat watches from the top of a stem. Animals need a way to stand on something other than the ground, and to enter water, before these are true to life.
- **A flat leap.** In a bound all four feet are off the ground for part of each cycle, but the body rises only a little, so the frog's long leap and the marten's arched bound are flatter than life. The fore and hind pairs land exactly half a cycle apart, so the bound reads the same forwards and backwards.
- **Rigid feet.** A foot is part of the lower leg. The capercaillie's toes tip up as the leg swings, and the hare sits on its toes instead of on its long hind feet. A foot joint that levels in stance is the next addition to the rig.
- **Slower than the player.** The fastest clips travel at 6 m/s (tawny owl, flying), 5 (meadow pipit and whinchat, flying), 4.4 (deer), 4 (crested tit, flying), 2.9 (fox), 2.8 (hare), 2.5 (otter), 2 (pearl-bordered fritillary, flying), 1.8 (pine marten), 1.75 (squirrel), 0.8 (bank vole), 0.5 (frog) and 0.44 (common lizard), and a crew member walks at 8 m/s. Only the capercaillie's flush, at 9 m/s, is faster. Every animal but the capercaillie can be walked down. Before animals are placed on Highwood, either the flee clips need longer strides or fleeing animals need cover to vanish into.
- **No habituation.** A walker who stands still inside the alert distance keeps an animal alert for ever.
- **No spine.** The body is rigid, so a bounding deer or a running fox does not flex its back.
- **One walker.** Reactions read the nearest threat only, and every animal treats a person the same way.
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

`npm test` runs [the kit's tests](../../test/animal-kit.test.mjs) for every animal in the catalog:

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
5. Run `npm test`. If a foot floats, the body is too high for the step: lower the clip's `root.lift` or shorten `stepM`.
6. Write the animal's [field guide](../field-guide/highwood-animals.md) entry, and say there what the model leaves out.

The two tree visitors are joint assemblies controlled by the listening place. Tree rings give the climber a surface to grip, a paired set of toes and the folded tail steady it against the stem. The owl uses a separate set of branches throughout departure and landing so the jay cannot arrive on a sleeping owl. An individual bird can still pass behind leaves. Look across the clearing before moving closer.

The [deer stance solver](../../src/animals/roe-stance.ts) keeps stride targets while moving and staggers the feet at rest. It samples slope under four separate marks, tips the spine and solves for the lift all four legs can reach. A second check follows the patch of ground under the grazing muzzle. In a moving view the client solves after interpolating the body, which avoids chasing the previous sample on a slope. Static parts of a joint share vertex paint and a draw call wherever the material allows.
