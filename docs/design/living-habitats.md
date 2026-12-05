# Living habitats

**Type: design. Status: first slice built in the Workbench; not yet in the game. Last tended 2026-12-05.**

The island's wildlife should feel like a natural system that players explore, not a set of animals standing at marked spots. This page says how the game models that system, what the first slice builds, and what is still to decide. Try it in the [living habitat sandbox](../workbench.md#run-a-living-habitat).

**Model purpose: illustrate and explain.** It shows that food, cover and hunters shape where animals are and what they do. It does not predict real numbers.

## The idea

No animal has a set place. The ground decides what grows. What grows decides what food and shelter there is. Animals are put down by a seed where the ground suits them, and from then on each one decides what to do from its hunger, the hour, the rain, the cover around it, the other animals and any walker nearby. What a player sees on a given evening follows from all of that, so two evenings on the same slope differ.

The model has four layers. Each reads only the layer below it.

| Layer | What it holds | Changes | Where |
| --- | --- | --- | --- |
| Ground | Height, slope, soil water, bare rock, wind exposure, distance from the shore | Never, unless a tool edits it | `highwoodGroundAt` in [`highwood-habitat.ts`](../../src/worlds/starter/highwood-habitat.ts) |
| Habitat | Shares of pinewood, edge, heath, ridge, wet woodland, bracken, birch and shore that sum to 1 | Only when the ground does | `habitatFromGround` in the same file |
| What the habitat offers | Ground cover, canopy, how much food a cell can hold, how well it suits each species | Food stocks change as animals eat and plants regrow | [`habitat-grid.ts`](../../src/habitat/habitat-grid.ts), tables in [`habitat-ecology.ts`](../../src/assets/recipes/habitat-ecology.ts) |
| Animals | Each animal's place, energy, what it is doing and why | Ten times a second | [`habitat-sim.ts`](../../src/habitat/habitat-sim.ts), [`habitat-animals.ts`](../../src/habitat/habitat-animals.ts) |

This follows how a real pinewood sorts itself: soil, water, slope and wind decide what grows where ([Highwood habitats](../field-guide/highwood-habitats.md)). The older code already classified Highwood this way. The change is that habitat is now a pure function of the ground drivers, so a tool can shift one driver and watch the habitats, the food and the animals respond. The classifier's output did not move: the planting bake that reads it is unchanged apart from its source hash.

## What is real and what is tuning

Who eats what, where each animal lives and when it is active come from the [field guide](../field-guide/highwood-animals.md), which names its sources:

- Bank voles eat mostly plants (seeds, fruit, leaves), keep to dense vegetation such as bracken, and are active day and night (*source: mammalsoc-bank-vole, wikipedia-bank-vole, ptes-bank-vole*).
- Tawny owls eat mainly mice and voles, are nocturnal, roost by day, and hunt by dropping from a perch (*source: woodtrust-tawny-owl, wikipedia-tawny-owl*). The bank vole is among their prey (*source: wikipedia-bank-vole*).
- Pearl-bordered fritillaries use bracken slopes and woodland clearings, and the adults feed on spring flowers (*source: bc-pearl-bordered-fritillary*).
- A vole avoids its hunters by keeping to dense vegetation (*source: woodtrust-bank-vole*). In the model, cover is what saves a vole when the owl strikes.

Every number is game tuning: how many animals a hectare carries, how fast food regrows, how hungry an animal gets in a day, how far an owl hears, how often cover saves a vole. They are chosen so a 96 m patch shows its cycles within a few island days. None is a field measurement, and the tables say so. *Unsourced:* that the owl finds voles by sound and hears a moving one sooner, that rain makes an owl's hunting harder, that hunter numbers follow prey, that food regrows faster with light and soil water, that a butterfly cannot fly when cold (the field guide marks "adults fly only in sunshine" as unsourced), that voles space themselves out, and that animals get used to a walker who keeps their distance.

## How an animal decides

Each step, an animal works down this list and does the first thing that applies:

1. A hunter close by, if it notices, or a walker inside its flight distance: it flees. An animal that hides runs its refuge distance (8 m for the vole) to the best cover on the side away from the threat; others run straight away, or the nearest way that is land.
2. A walker inside its alert distance: it stops and faces the walker. If the walker comes no nearer it settles after four seconds and takes no notice of them for the next thirty.
3. It has no energy left: it heads for the nearest side of the patch it can reach in a straight line over land, and moves on.
4. It is not its hour (an owl by day, a butterfly in the dark or when the rain is above 20%): it rests, first making for shelter if it wants some.
5. Heavy rain: it shelters the same way. A starving animal does not: it feeds through the rain, and stops minding cover. An animal that is already eating finishes its meal first. The owl does not: it takes no notice of rain, as in its kit study.
6. It is hungry: a hunter listens from a perch and flies at what it hears; a grazer feeds where it stands if the food and cover are good enough, and otherwise travels to the best food in its range.
7. Otherwise it idles, wanders within its range, or rests if it is well fed and under cover.

An animal that is leaving reacts to nothing. One that flees runs until it has covered that ground, about ten seconds for a vole, before it thinks again. A butterfly caught by dark or rain comes down whatever it was doing, even leaving, and stays put whoever comes. Each animal also has a small chance, every ten seconds, of moving on for no reason but time.

The flight and alert distances come from the [animal kit](../craft/animal-kit.md)'s own reactions, so the kit's studies and the simulation agree. The simulation names an activity, and a table maps each activity to one of the animal's kit states, so the kit still does all the posing.

Three things make it a system rather than a set of separate animals:

- **Food is eaten and grows back.** A vole that feeds in one cell lowers its seed stock, and when the stock runs low the vole travels to a richer cell. Stocks regrow with daylight and soil water.
- **Hunting depends on behaviour and cover.** The owl hears a scurrying vole much sooner than a resting one. A vole struck in bracken usually escapes, and one struck in thin cover usually does not. Rain covers the sound.
- **Numbers follow food.** A patch's [carrying capacity](../field-guide/glossary.md) for a species is what its suitable ground and its present food allow. When numbers are below that, newcomers arrive: voles are born beside a well-fed parent, owls come in from the edge at night, butterflies appear on warm days. When food is short nothing comes, and a starving animal leaves. The owl's food is voles: with no voles no owl arrives, a starving owl leaves, and with no owl the voles recover.

Each animal carries a short reason for what it is doing ("hungry", "heavy rain", "a tawny owl close"). The sandbox shows it, and a field journal could quote it later.

## Time

An island day is 480 seconds, eight minutes ([conventions](../conventions.md)). The model works on three time scales.

| Scale | What changes |
| --- | --- |
| Within a day | Who is awake, who shelters from the shower, where the voles feed, when the owl hunts |
| Across days | Food stocks rise and fall, animals arrive and move on, the owl comes and goes with the voles |
| Across seasons | Nothing yet. [Climate and seasons](climate-and-seasons.md) plans four seasons ([#32](https://github.com/brylie/mission-island/issues/32)). When they exist, regrowth rates, which species are present (the whinchat and the fritillary are seasonal) and breeding should read the season. |

## Never the same twice, and still the same for both players

The simulation is deterministic: the same seed and the same surroundings give the same run. That is what makes it testable, lets a save carry on exactly where it stopped, and lets the Workbench replay a moment.

Variety comes from three places. The game will pick a new seed for each world, so every crew's island has different animals in different places. Within a world, the weather, the day and above all the crew's own movements feed back into every animal's choices, and the population turns over as animals arrive and leave. And nothing is authored: there is no list of animal sites to repeat.

**The host owns animal state.** Decided on 2026-12-05. In co-op, every screen must show the same animals doing the same things, so two players can point at the same owl and share the discovery. The host steps the simulation and sends each animal's place, heading and activity; each screen poses the kit model from that. This is how Juniper Hollow's hares and fox already work. The alternative, replaying each animal from a seed on every screen, only reproduces while nothing the animal senses has changed, and a walker is always changing it.

## Scope and order of work

The model is island-wide by design and Highwood-first in practice. A patch is built from any function that says, for a point, whether it is land, its habitat shares and its soil water. Highwood has baked ground to answer that. The southern half of Starter Island and Saltwind do not yet, so they need their own samplers before they can join.

Built in this slice:

- The ground drivers split from the habitat rules, with the planting bake unchanged.
- The ecology tables, the patch grid and the simulation, for the bank vole, tawny owl and pearl-bordered fritillary.
- The [living habitat sandbox](../workbench.md#run-a-living-habitat) on five pieces of Highwood ground, with ground-driver edits.
- Island overlays for ground cover, canopy, soil water and each species' suitable ground ([iteration tooling](../iteration-tooling.md)).

Later steps, in a likely order:

1. Run it on the host. Step the patches around the crew, send animal frames in the snapshot, and pose them on each screen. Save the state with the world. The same rule should reach the wildlife each screen still makes up for itself today (bats, gulls and sandpipers): what one player sees, the other should see.
2. A far-field layer. Ground the crew is not near keeps only numbers per cell, and animals are made from those numbers as the crew approaches, so an owl seen leaving one glen can be the one that turns up in the next.
3. The other twelve kit animals, and plants as things animals use: violets and bugle for the fritillary, perches for the owl and whinchat, burrows and runways for the vole.
4. Replace the fixed scenes. Juniper Hollow's clearing and the `habitatSites` review list in the animal studies are the old pattern. Juniper Hollow becomes a patch like any other, and the list stays only as a place to open a study.
5. Seasons, once the island has them.
6. Brushes that edit the ground drivers of one area and save the result.

## Decisions for a person

- **Should a hunt end in a catch?** Juniper Hollow counts escapes and close encounters and never shows a catch. This model lets the owl catch a vole: the vole is gone, with no blood and no animation of the kill, and the owl sits for a while. That is honest about how a wood works, and it is what makes vole numbers respond to the owl. The sandbox has a setting that turns every strike into a near miss, to compare. Recommended: keep catches, shown this plainly. The choice is the game's tone, so it is the maintainer's.
- **Do the tawny owl and the pearl-bordered fritillary belong on a small island?** Still open; see [open questions](../open-questions.md).

## What the model gets wrong

- Three species stand in for a food web of hundreds. The owl eats only voles, where a real one also takes birds, amphibians, young rabbits, and insects and worms when food is scarce (*source: woodtrust-tawny-owl*).
- A vole that is caught simply disappears, and young voles appear full-grown. There is no nest, litter or growth.
- The owl listens from the ground, because the kit has no perches yet.
- Owls come and go with the voles, where real pairs probably never leave their territory (*source: rspb-tawny-owl*).
- Voles have no tunnels or burrows to bolt into (*source: woodtrust-bank-vole*); a cell's cover stands in for them.
- Animals that leave go to "the wider island", which does not exist yet as a model. Newcomers arrive whenever the patch has room and food, as if the land beyond were always full.
- Food is two numbers per cell, "seeds" and "nectar", not plants. The fritillary's real need, violets in sparse vegetation with leaf litter (*source: bc-pearl-bordered-fritillary*), is stood in for by how well bracken and edge suit it.
- Animals choose among whole cells and walk straight to them. They do not follow runways, avoid roads or path around trees.
