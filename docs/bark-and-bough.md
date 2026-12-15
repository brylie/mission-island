# Bark and bough

**Play and craft · Updated 15 December 2026.** [Highwood field guide](field-guide/highwood-animals.md#great-spotted-woodpecker) · [Woodland listening places](workbench.md#model-and-animate-animals)

## A sound from somewhere above you

On Juniper, keep a little distance from a tree that seems to be tapping. Look around shoulder height before you search the crown. Each little volley comes from a great spotted woodpecker visiting a particular spot. The visitor climbs between stops. Look for its white shoulder against the bark. If a partner hears a rough falling call, look up to a low bough for a jay. A friend passing close to a tree can send the jay flying. The call has its own rhythm. A nearby roe deer may notice the flight too.

Taking turns as listener and spotter works well. Each camera hears the same bird in its own direction. Through **V**, sweep with **Shift** and the movement keys, let go of Shift to settle on the little flash of colour and use **E** if you want to note it. An entry belongs to both explorers. Watching a bird do something special has no extra stamp or reward.

## Two useful scales

* **Workbench → Ecology → Bark and bough** (`#bark-and-bough`) is an isolated study. Pick the bird, rotate to see the back, then remove the support for the front view. The cylinders show a tangent to a stem or branch. Play **Calling or probing** and compare 0.09 and 0.17 seconds. Try **Leave the tree** between 1.33 and 1.62 seconds. Pause again at 1.67 and 1.76 seconds to see opposite strokes. Regular intervals close to half the wingbeat period can make the wings look flat at every stop. The support moves away for the take-off study. The full forest controls the journey.
* **Ecology → Woodland listening places** (`#listening-places`) follows a moving resident at the real site. Pick **Westfell**, set the hour to 10 and the rain to zero. Follow **Woodpecker** and play from the beginning with **Listen here**. Compare the hop before two seconds, first taps, a look around and the new perch. The jay calls at a different time. Try a walker and heavy rain. **Whole glade** pulls back again. Switching subjects changes framing once. Orbit if a branch comes between you and the visitor.
* In the game the two **Westfell** shoulder locations in **Options → Playtest events** are camera checks. A fresh **Juniper · The silver page** starts in daylight. At the south shoulder raise the binoculars, pan a little left and a little up towards 209°. At the north shoulder try 309° and look well up. These are starting bearings for the first visit. The birds can leave. The menu jumps are for quick review, separate from a walk on a saved island.

## Attaching a visitor to a growing tree

The ideal circle of a stem can miss its actual surface by nearly the length of a small bill. The [tree survey](../src/woodland-sites.ts) uses the bark mesh that the seeded near tree already produces. Transform its vertices by the published planting scale and bearing. [Intersect the triangles](../src/bark-contact.ts) in two planes. A ray out through the stem finds the foothold. Looking up through a bough finds the branch top. Where surfaces overlap the survey prefers the one closest to the expected branch or trunk radius. The small inset helps the toes wrap the wood.

Keep a vertical strip of these points with six samples per hop. The exact stops lie on the samples, so repeated visits can use the same positions without retaining the bark mesh. The difference above and below gives the slope against which the tail braces and the bill aims. This is a centre contact approximation. Fine twigs, wind displacement, each claw and the far silhouette are outside the contact model.

The host picks another tree with room for its visitor. It leaves space for the other bird and prefers a place away from the crew. [The route](../src/simulation/bough-flight.ts) first clears the wood, bends around the main stems of the daytime perches at the expected crossing height, then comes in towards the surface. The two short end segments inherit the through course so the bird can push away from bark while turning. A height floor keeps it above the terrain. Ease the floor down at either end to reach the actual perch on an uphill face. Measuring horizontal distance alone missed a 12.6 cm jump. Testing the vertical endpoints too caught it, with all 840 routes meeting their holds after correction. Flight is free of a cell boundary. The course tests cover only the selected main stems. A leaf spray or a tree elsewhere on the route can still overlap the visitor.

A useful check when a tail appears to cross a branch in the binoculars is to project moving quill vertices onto the nearest bark triangles. The original Westfell rowan did catch the tail. A more level carriage, a dipped tip, a small side spur and a bend before the landing put a visible gap under the tail. A sweep of 42 planted trees with 168 resting poses per tree found a smallest point-to-face gap of about 54 mm. This samples three feathers in the folded pose with the body lowered for shelter. It covers neither flight collisions nor real anatomy. The [wood grain](craft/procedural-flora.md) keeps the print width steady through each taper.

## A folded wing is still a wing

[Bark and bough geometry](../src/assets/geometry/woodland-birds.ts) is in local millimetres, uniformly scaled to metres at the root. Profiles join crown, shoulder and breast in silhouette. Pigment at the rings forms the bib, cap and rump. The [wing sections](../src/assets/geometry/coverts.ts) use the same [deforming surface](../src/assets/gull-wings.ts) as the fishing dock gull, with separate chord and flank measurements. The white spots, dark tips and blue bars remain on the same vertices as the two wings fold, sweep back and open again. Lower jaw, lids, toes and tail move separately.

The five contacts in the [bark phrase](../src/assets/audio/birds.ts) drive both [the bill](../src/bird-phrase.ts) and [the sound of the wood](../src/audio/bird-recipes.ts). Variation changes the tone and strength. A host phrase age carries the start across both screens. Motion advances locally between snapshots, up to one simulation step. A player arriving halfway through hears the next phrase. A startled bird finishes a short phrase before leaving so the last notes still have a visible source. This is a fictional feeding rhythm. See the [woodpecker and jay](field-guide/highwood-animals.md#great-spotted-woodpecker) for the sourced natural history and differences from the living birds.

## Visual studies

Three photographs were viewed in the Workbench reference panel for proportion, colour placement and silhouette. The procedural forms, movements and sounds are original. No photographic pixels are included in the game.

* [Great spotted woodpecker on a tree trunk](https://commons.wikimedia.org/wiki/File:Great_spotted_woodpecker_(Dendrocopos_major)_on_a_tree_trunk.jpg), Zhanna Tyshchuk, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Compare the white shoulder, red vent and narrow supporting tail.
* [Eurasian jay](https://commons.wikimedia.org/wiki/File:Eurasian_Jay_-_Garrulus_glandarius.jpeg), Th. Voekler, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Compare the position of the blue panel below the shoulder.
* [Jay in flight from the side](https://commons.wikimedia.org/wiki/File:Garrulus_glandarius_-_view_from_side.png), Conrad Heimbold, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Compare the white rump and the tail in flight.
