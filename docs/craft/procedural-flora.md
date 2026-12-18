# Procedural flora

**Craft guide · Game and Workbench · 2026-12-18.** These models illustrate recognisable plants and their growth.

How Mission Island grows trees, shrubs and groundcover from rules and seeds. It also covers why each technique was chosen, what it stands in for in a real plant, and what we learned building the Highwood species generator. Code lives in `src/assets/trees/`, and the species tables are in `src/assets/geometry/tree-species.ts` and `shrub-species.ts`. You can watch everything here in **Ecology → Plants → Highwood species** in the [Workbench](../workbench.md#compare-highwood-tree-species). For the real species, see the [field guide](../field-guide/highwood-plants.md).

## Between the boots and the canopy

Walk off the road towards the mill. The dark line in front of the doors is the part of the track where the seed sampler deliberately leaves space. Follow the edge and watch the light on the blades as a friend passes. For a repeatable comparison use [Underfoot](../workbench.md#underfoot).

- [Ground communities](../../src/assets/floor-community.ts) sample the surface under each candidate root. A metre grid gives the local grade and fall line. Thin the patch on exposed rock, sand and steep ground. Shorten it on lawns. Near upland water increase height and shift the colour. Combine the forest's litter, moss, heath and bracken fields with several overlapping noise scales. One colour family reaches across many plants. Water, floors, roads, beds, marked paths and play spaces get first refusal. This is a visual planting rule. It doesn't count individual plants in the food web.
- On High each 8 m square scatters up to 900 roots. Each accepted root carries a fan of nine curved blades, drawn as one thin instance. Bend and spread vary with the slope. A separate stream adds flowers, broad leaves, stones, twigs, moss and old needles without moving a single grass root. In [the shader](../../src/assets/effects/ground-layer.ts), roots stay put while tips react to the wind and the last three footfalls of each player. Both the pressure and the direction matter. Stems ease upright again over 1.15 seconds. The transient parting follows each client's view of the crew, without writing footsteps into a save.
- High keeps at most 7 × 7 squares and samples the existing sun shadow on supported WebGL builds. Low keeps 5 × 5. The near layer fades by 22 m or 15 m respectively and retires when the camera is over 14 m above the ground. Other layers carry the longer view. Re-entering the same tile gives the same scatter. The renderer streams nearest tiles first. A local index tests nearby segments of fixed paths and the full paved shoulder. Check live graded roads separately. The sampler pauses between two-row strips after about 1.65 ms of planting and uploads at most two complete patches per frame. An upload or a slow strip can take it over budget.
- On Low each 8 m square tries 24 × 24 roots. Each fan has five wider blades with one bend, or 25 vertices and 15 triangles. Before thinning and distance cuts that gives 8,640 grass triangles per ordinary tile, down from 40,500. Island Farm can draw three sprays per accepted root so sheep can leave a closely clipped trail. When Automatic changes detail, the new range applies immediately. Each retained tile keeps drawing its current grass and responding to grazing until its replacement finishes. A second switch cancels unfinished strips and reuses tiles already at the requested detail. Even an empty patch records its detail level. This keeps one result per square and one unfinished scatter across the whole field.
- Beyond the tips, [the terrain material](../../src/beach-material.ts) carries the field. Narrow strokes run through wider swathes. Both follow world coordinates, with brighter edges towards the sun. A pixel covering several stalks sees their average. The broader swathes last longer, then the hill keeps its patch colour to the skyline. This costs up to two noise samples in place of three, with no extra grass tiles, textures, uniforms or draws. The fourth beach channel carries positive Shellglass seams or negative turf cover. The [terrain builder](../../src/island-landscape.ts) checks that cover once per vertex before road clipping. The distant soil texture was much darker than the lit blade tips. Multiplying it by a grass tint left a bright edge moving ahead of a walker. Instead, blend in the average colour of the tips, with thinner cover over woodland litter. As each fan closes, it loses its highlight on its own staggered schedule. Rock, sand and ash still cover the turf. Only the close geometry represents individual bites and footsteps.
- Look lower in Juniper Hollow. Keep the centre of the grazing lawn cropped, with a soft transition to taller plants around it. The [white clover and tussock](../../src/assets/hollow-meadow.ts) are separate patches keyed to the habitat simulation. Each stem meets the local ground. A shorter bite changes the visible plant around its own root. The [fallen willow](../../src/assets/willow-fall.ts) keeps the old refuge footprint. Follow the ribs of its bark around the broken end to see the exposed rings, side shoots, moss and shelves. These details carry no additional collision or collection targets.

Walk uphill and watch a tuft beside the path. When every blade shrank together the edge looked like a wave. Each root now uses its seeded angle to vary the fade distance. Shorter blades fade first. On banks the shader scales the entire tilted fan towards its buried root so the slope offset vanishes with the width. The tile draw drops trailing blades only once even its nearest root has lost them. Flowers and litter fade within 65% of the grass range.

Check both detail settings when crossing a tile boundary. The first incoming row must be beyond even the longest fade, including scattered roots. The [ground tests](../../test/floor-community.test.mjs) check that margin and compare each shortened draw with the blade ranges sent to the shader.

At the two ends of Ferry Green a strip based on the centreline let grass grow through the rounded corners. Keep the segment index as a quick exclusion. For the remaining village sites, ask the [full road formation](../../src/roads.ts) where the edge actually lies. The [planting test](../../test/floor-community.test.mjs) samples both junction mouths at 20 cm intervals.

### Two checks a still missed

A real walk caught a rendering error. A Babylon vector exposes its coordinates through accessors. Spreading it into a plain object lost the coordinates before a footprint was offset. One invalid contact could spoil an entire draw of moving blades. The same mistake could silence a fern rustle on both clients. Its [positional sound](../../src/audio/foliage-contact.ts) takes the horizontal location from the plant and the height from the rendered walker. Read the fields by name and [exercise an accessor-backed position](../../test/lantern-water.test.mjs).

A GPU trace then found a different fault. Bark and culverts could draw with the shore shader, reading a shadow map as granite. With our installed Babylon version the last material plugin supplies an automatic shader key. Give each earlier custom surface its own persistent define too. Check the console during the walk, including graphics changes. Missing trunks can look quite plausible from a distance.

There is a second failure specific to [changing detail](../../src/graphics-quality.ts). When the sun stops supplying shadows, a cached High shader can still ask for its depth map while Low compiles. On the way down, wait for the replacement shader. On return restore hot swapping only for materials that had it enabled.

For the shapes and their limits see [the two Hollow plants in the field guide](../field-guide/highwood-plants.md#an-opening-at-juniper-hollow).

## Reading a species at a distance

A forest fills most of the frame in backcountry, so trees carry much of the feeling of a place. The aim was about two-thirds of the way toward [Firewatch](https://www.firewatchgame.com/)'s stylised trees, in the island's own warm, faceted, toy-scale look. That game's well-known lesson is that a small set of carefully shaped trees, repeated many times, reads as a convincing forest. They work because their **silhouette and gesture** are right, not because of leaf detail.

So the generator spends triangles on shape:
- how a trunk tapers and sweeps;
- how a branch leaves the trunk, sags and lifts;
- where the crown has gaps.

Look at the outline before choosing a texture. In **Silhouette**, even a pin-sized gap between a twig and its branch can give away a broken joint. In colour, look up under the lowest sprays, walk around the trunk, then inspect the same outline at a distance.

## From seed to tree

### Seeded, keyed randomness

Every plant is grown from `{ species, age, exposure, seed, tier }`. All variation comes from seeded pseudo-random numbers, so the same inputs always grow the same tree on every computer. That matters in a co-op game, where two players must see the same forest without sending it over the network.

A naive generator draws all its random numbers from one sequence, so changing anything early (one more branch, say) shifts every later number and reshuffles the whole tree. Instead, each part of the plant draws from its own stream, keyed by what it is: the trunk, stem 2, branch 5, the clump on branch 5. The key is hashed together with the seed and a per-species salt (`seedStreams` in `tree-catalog.ts`). As a result:
- The keyed draws link different ages of one seed. Age alters branch counts and spacing, so you can recognise similarities without expecting every fork to coincide.
- The near and far versions make the same fork decisions, so the same large branches shape both silhouettes.
- The species salt comes from a hash of the species' name, not its position in a list. Adding a new species never changes trees already placed on the island.

### Trunk: taper, flare and sweep

A trunk is a tube along a curved spine (`addTube` in `tree-mesh.ts`). Its radius tapers toward the top, and a *flare* widens it at the ground, as real trunks swell into their root collar. It continues a little below ground, and the forest stands it on the lowest ground under its base (see Standing on a slope), so it never floats on a slope.

Real trunks are rarely perfectly straight:
- **Sweep.** Each seed gives a gentle bow in a random direction.
- **Meander.** A slower side-to-side wander along the trunk.
- **Wind.** On exposed sites the whole stem bends downwind, more near the top.

Rings are packed toward the top, where the bend is strongest. A further close ring and a skirt of buried buttresses broaden the base of older trees. A plane between two points on a curve can miss the curve itself. A side limb therefore begins on the straight segment between the two **drawn** rings. The same segments locate a pecking bird. A bare limb with its own seed leaves room for a perched jay. The tube uses *parallel-transported* frames to limit twist along the spine.

A keyed choice in [wood-grain.ts](../../src/assets/trees/wood-grain.ts) gives some trees a lower shoulder with a spreading crown. These variants suggest an opening or a tighter stand. Neighbouring crowns do not yet compete for light. Verge trees keep the original position, height target and gameplay clearance. Their height and index choose a template age. The backcountry keeps the ages in its planting data. The visible root toes and broken stubs have no extra collision bodies.

### Branches: rise, droop and lift

A conifer or broadleaf branch has a recognisable *gesture*. It leaves the trunk on a shallow rise, sags under the weight of its foliage, and its growing tip turns upward toward the light. Each branch follows a simple curve in three terms:

```
height(t) = length × (rise·t − droop·t² + lift·max(0, (t − liftFrom)/(1 − liftFrom))²)
```

`t` runs from the trunk (0) to the tip (1).
- **rise** is the departure angle.
- **droop** is weight pulling the middle down.
- **lift** curls the tip back up after `liftFrom`.

The species tables set the three numbers:
- **Pine:** a shallow rise, a strong droop and a clear tip lift.
- **Silver birch:** a steep rise and a heavy droop with no lift, which gives its weeping twigs.

On exposed sites, a *drift* term pushes every branch downwind. Windward branches are shortened and leeward ones lengthened, which produces the one-sided *wind flagging* seen on coastal trees.

Branches are placed in *whorls* for pine, which grows a tier of branches each year, and in a spiral for broadleaves. The spiral steps around the trunk by the *golden angle*, about 137.5°, the same spacing many real plants use. It spreads branches evenly without lining them up. Every placement then gets a small seeded jitter.

### Forks make the gaps

A crown needs **openings where branches divide**, or it reads as a solid ball. Each branch may *fork* by chance. It stops partway, and two shorter children diverge from the fork point, each carrying its own foliage clump. The sky between the two children is an opening by construction, not by luck. A per-tree limit keeps the crown to the art brief's 3 to 9 clumps, so forks are spent only where there's room.

### From branch to spray

A pad now describes space that a group of shoots can reach. Its radius and lift describe the envelope. Growing a solid shell around that space made a disturbing view from below. A willow seemed to have a roof of shiny, stretched leaves.

1. Choose a ring on the limb for the base of a shoot. Sweep around the branch in a seeded spiral. A high shoot takes more light and a lower one darkens toward the twig.
2. Roll the strip about the actual line from its root to its tip, keeping its width perpendicular to that line. A second span bends over a shoulder. If the shoot doubles back, limit width by its length.
3. Draw the [printing plate](../../src/assets/trees/leaf-plate.ts) once for the scene. The sixteen cells include broad blades with differently lit halves, thin fans of needles, hanging foliage, bracken, flower spikes and a solid swatch for small fruit. The image is original linework grown in code from a seed. Its alpha cuts gaps in the lit surfaces, silhouettes and tree shadow pass. Both faces take light. Each age and species tints the same sheet.
4. The vertex alpha carries a separate **bend weight**. The production vertex shader displaces foliage according to height, a moving gust and a smaller flutter. The game uses shared island time for wind and the faster motion clock for movement. A landscape bookmark restores its clock offset before sampling the gust and the movement. A tree in a static study takes a controllable horizontal wind. The woody frame and the cast shadow hold their rest positions. This keeps landing surfaces stable but allows a small mismatch at moving tips.

The [bark plate](../../src/assets/trees/stem-plate.ts) uses one strip per tube. Set the width once from the base circumference, with a minimum for twigs and a maximum at 1.24 m. Keep that width through the taper. Changing width at every ring pulled the grain sideways. Using a full sheet for narrow limbs made pencil stripes through the binoculars. Keep a single cut line on the underside where possible. Height runs in metres along the wood with one repeat every 1.86 template metres. A planting scales the whole model. A twig can still have a colour seam along the cut. The seed offsets knots between neighbours. One half of the sheet has short dark scars on silver bark, the other overlapping plates on russet or grey-brown wood. Shrub stems and deadwood retain the ordinary bark recipe. Wood tint uses the baked linear mean of that recipe as a reference. Foliage uses the neutral midtone of the new plate. These are colour choices for the game.

### Shrubs, fronds and deadwood

The same parts make other forms:
- **Mounds** (juniper, heather, bilberry) grow shoots from a low base into overlapping envelopes. Heather puts smaller flowering stems through its upper surface.
- **Fronds** (bracken) have a three-sided stem through the first bend. Seen edge-on, a flat strip made the blade look suspended. Each one is an upright stipe then a nearly level double-sided blade, rising from separate points as real bracken does from its *rhizome*. The blade's width alternates along its length to suggest leaflets.
- **Snags and logs** reuse the tube with a ragged *cap* for a broken end, and stubby branches for snapped limbs. A log adds a root plate and moss on its upper side.

### Standing on a slope

A template is grown on level ground, but Highwood's plants stand on slopes up to about 65° ([`plant-seat.ts`](../../src/plant-seat.ts)). Placed at the ground under its centre, a plant's downhill side hung in the air: up to 0.55 m under an old Scots pine's root flare on a slope of 0.87, and more under the rim of a wide juniper ([#263](https://github.com/brylie/mission-island/issues/263)).
- **Trunks and snags** stand upright on the lowest ground under their base, sampled in 16 directions round the trunk's girth, and sink 8 cm more. Their uphill side runs into the hill, as soil banks against a real trunk on a slope (unsourced).
- **Shrubs** can't do that: a heather cushion 0.4 m tall would lose most of itself into the hill. Instead each is *sheared*: every point of the template rises by the slope times its offset, so its stems stay upright and its base follows the plane of the ground under three-quarters of its spread, as a heather mat lies on a bank (unsourced). The plane is lowered until no part of that ring stands below it. The shear stops at a slope of 0.7 (`maxShear`, about 35°): the Art Director found shrubs sheared further read as boards leaning on the cliff, their leaf texture stretched and a juniper's lower lobe pale and flat. Past it a shrub leans only so far, and its uphill side runs into the hill.
- **Too steep or broken.** A low mat under 0.6 m (`matHeightM`), heather and bilberry, is always planted: they hold steep banks (unsourced), and a mat that low barely shows being buried on its uphill side. A taller shrub whose base would be buried more than 35 cm (`shrubBuryM`), judged where the bake stores it, is left out of the planting bake: about 85 junipers on crags. Common juniper also grows as low, spreading mats on exposed ground ([Highwood's plants](../field-guide/highwood-plants.md#common-juniper-juniperus-communis)); the island has no prostrate form yet, so this is a simplification: a crag loses its juniper rather than growing a mat. A road draft previewed live re-checks burial too. Two stricter rules were tried first. Leaving out every shrub buried 35 cm dropped 484, on a median slope of 1.3 (52°), and the Art Director found Cairn's steep heath then read as bare rock; a limit as a share of each shrub's height dropped 1,600, as an ordinary hollow buries a heather cushion that much.
- **Bracken** rises from one crown, and **logs** follow the ground along their length, so neither changes.

A shear isn't a rotation, so normals carried by the same matrix tilt the wrong way, up to 35° under the steepest shear. The far merge carries each plant's normals by the inverse transpose of its matrix ([`plant-matrix.ts`](../../src/plant-matrix.ts)), and the near thin instances draw with copies of the tree materials that do the same in the vertex shader ([`sheared-normals.ts`](../../src/sheared-normals.ts)). Babylon's own non-uniform scaling flag doesn't help here: its thin-instance shader path ignores the flag and divides each normal by the squared lengths of the matrix's columns, which equals the inverse transpose only when the columns are at right angles, so a sheared shrub came out lit as if it stood upright (checked against `@babylonjs/core` 9.37.1; caught in review on #295). Seating a plant asks the ground 17 times, so each plant's matrix is worked out once and kept until the roads change, rather than every time a tile changes tier.

Tests (`test/plant-seat.test.mjs`) sample every planted base between the seat's own directions and hold it to the ground, with no tall shrub buried deeper than the limit, and check that a sheared shrub's matrix puts its base on its slope and tilts its upward normals with it.

### Age and exposure as visible traits

Every parameter is tied to something a player can see rather than to an abstract number:
- **Young** trees are conical and full to the ground.
- **Mature** trees self-prune their lower branches.
- **Old** trees grow stouter, with fewer, heavier forked limbs and a flatter crown. Only some have a snapped top. Each species has its own chance, and willow never snaps.
- **Exposed** trees are shorter, lean downwind and flag.

A designer tunes a species by changing what they would describe in words. The *Natural Systems* review checked these against real growth. It caught, for instance, that young trunks had been given a larger radius ratio than mature ones, and that bracken was growing as a rosette like a fern, which it doesn't.

## Near and far: one tree at two distances

A tree template spends 600–1,500 triangles nearby and 60–160 at a distance. At the far tier each large limb gathers adjacent small clumps into an envelope. Where a side branch supports that envelope, a straight tapered support reaches its centre. A tuft of up to ten simple two-triangle sprays replaces the bent near sprays. The budgets include the wood.

A test checks the silhouette height and spread on a pinned seed across species. Small twigs, gaps and timing of tile switches remain visible differences. Compare a fixed pose with **Near beside far**, then try a moving camera with **Tier switch by camera distance**. A distant plant can have nearly the same bounding box and still look wrong when the camera travels past it.

The [rendering page](rendering-and-detail.md) covers where to switch tiers and why budgets matter.

## Reviewing procedural art

The work went through three rounds of Art Director review, a Natural Systems review and a Game Architect review. These checks made the most difference:
- **Silhouette view.** Draw every species as a flat black shape against a pale sky. Colour hid that birch, alder and willow had become the same lollipop shape.
- **Several seeds side by side.** They should look like one species, never like copies, and never like a different species.
- **A tier switch at a fixed camera.** Flip between near and far without moving the camera, and look for changes in outline.
- **Measured acceptance checks.** "At least 40% of the trunk clear of foliage" can be checked on every seed. One good-looking seed in the viewport proves little.
- **A reference photo beside the model.** It's the art director's habit, built into the Workbench. See [Highwood species references](../highwood-species.md).

## Considerations and open problems

- **Seasons** are fixed in the templates today; [#211](https://github.com/brylie/mission-island/issues/211) plans runtime weights so a season doesn't multiply the template count.
- **Exposure** is binary; [#213](https://github.com/brylie/mission-island/issues/213) proposes a gradient.
- **Sway** affects foliage. Resting branch anchors, silhouettes in the unlit study and the shadow depth pass stay still.
- **Determinism is a contract.** A golden test pins one template, so any change that would reroll the island's placed trees fails loudly.
