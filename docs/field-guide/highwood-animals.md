# Highwood animals

**Type: reference (entity entries and a roster). Status: preview** for the five built animals (Workbench, and the hare and fox in Juniper Hollow); the rest of the roster is **proposed**. **Last tended 2026-12-03.**

The Highwood is modelled on the native pinewoods of the Scottish Highlands ([habitats](highwood-habitats.md)). This page lists the animals that would live in a forest like that on an island, and describes the ones the game has built. Each is shaped and animated with the [animal kit](../craft/animal-kit.md) and can be watched in the Workbench under [Ecology → Animals](../workbench.md#model-and-animate-animals).

**Sources.** Real-world lines name their sources by id in the [sources register](../sources.yaml). Lines marked *unsourced* were written from general knowledge and still need a source opened and quoted. The models were shaped against the reference photos in [`animal-references.ts`](../../src/assets/geometry/animal-references.ts), which records each photo's licence and author.

**What every built animal gets wrong.** The distances at which they notice and flee a walker are game tuning, not field measurements. All of them flee more slowly than a crew member walks, so they can be caught up with, which no wild animal allows. A walker who stands still keeps them alert for ever; real animals get used to a still figure. Only day and night are told apart, so an animal that is really busiest at dawn and dusk is simply up by day here.

No animal is placed on Highwood yet. The built ones stand at a habitat's named place only in the Workbench's **On island** view.

## The roster

Twenty animals, chosen so that every Highwood habitat has something to watch, the kit's body plans are each used more than once, and at least three are out at dusk or night. The *Life* lines of the [habitat cards](highwood-habitats.md) name most of them. *Body plan* says what the kit needs before the animal can be built.

| # | Animal | Habitat | When | Watch for | Body plan | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | [Roe deer](#roe-deer) | Edges and gaps, birch, pinewood | Dawn and dusk | Grazing, then head up; bounds away showing a white rump | Four-legged walker | Built |
| 2 | [Capercaillie](#capercaillie) | Old pinewood | Day; display at spring dawn | Fanned tail and stretched neck in display; flushes with a clatter | Ground bird | Built |
| 3 | [Red squirrel](#red-squirrel) | Pinewood | Morning and late afternoon | Sits up to eat a cone; buries cones; dashes for a trunk | Hopper with a tail | Built |
| 4 | [Mountain hare](#mountain-hare) | Heath, ridge | Dusk to dawn | Sits up to look; crouches flat in its form; sprints uphill | Hopper | Built |
| 5 | [Red fox](#red-fox) | Edges, bracken, heath | Dusk, night, dawn | Trots a round; noses for voles; stops to watch you | Four-legged walker | Built |
| 6 | Pine marten | Pinewood | Dusk and night | Lopes along a fallen log; climbs head-first down a trunk | Fox plan, plus climbing on a trunk | Proposed |
| 7 | Crested tit | Pinewood, at snags | Day | Hangs from a twig; goes in and out of a hole in a dead pine | Small perching bird (new) | Proposed |
| 8 | Scottish crossbill | Pine canopy | Day | A small flock prising open cones; cone scales falling | Small perching bird, with the existing flock | Proposed |
| 9 | Great spotted woodpecker | Snags | Day; drums in spring | Clings upright to a trunk and drums; bounding flight | Small bird, plus clinging on a trunk | Proposed |
| 10 | Tawny owl | Pinewood, birch | Night | A shape on a branch by day; a silent glide at dusk | Perching bird with broad wings | Proposed |
| 11 | Common buzzard | Ridge and summit | Day | Circles on lift above the ridge; perches on a snag | Soaring bird, using the gull's lift | Proposed |
| 12 | Meadow pipit | Exposed ridge, heath | Day | Climbs, then parachutes down singing | Small perching bird | Proposed |
| 13 | Whinchat | Bracken slopes | Day, spring to autumn | Perches on the tallest frond; flits to the next | Small perching bird | Proposed |
| 14 | Otter | Alder Creek, wet woodland | Dusk and dawn | Swims with only its head showing; slides down a bank | Fox plan, plus swimming | Proposed |
| 15 | Common frog | Wet woodland | Wet evenings | Sits at the water's edge; one long jump in | Hopper, plus a held crouch and leap | Proposed |
| 16 | Common lizard | Heath, sunny rock | Warm days | Basks flat on a stone; gone in a flick | Low four-legged walker with a spine (new) | Proposed |
| 17 | Wood ant | Pinewood | Warm days | A needle mound seething; trails up a trunk | Mound model with a particle trail | Proposed |
| 18 | Pearl-bordered fritillary | Bracken slopes | Sunny days in late spring | Flits low over dead bracken; basks with wings open | Two-wing flutter (new) | Proposed |
| 19 | Pipistrelle bat | Over Alder Creek, glades | Dusk | Tight, jinking loops over water | Existing bat flock | Existing |
| 20 | Brown trout | Alder Creek pools | Day | Holds in the current; darts under the bank | Existing fish school | Proposed |

**How well would this list fit a real island?** Not perfectly, and that is a choice. It carries five hunters (fox, pine marten, otter, tawny owl, buzzard) and no vole or mouse for them to eat: small rodents would be the base of the real food web but are almost never seen. A capercaillie cock holds a territory of 50 to 60 hectares ([Western capercaillie, Wikipedia](https://en.wikipedia.org/wiki/Western_capercaillie)), so a small island could hold very few. Crested tit, Scottish crossbill and tawny owl rarely cross open sea, and many small islands have no foxes. The roster favours animals a player can watch and learn to recognise over a strictly likely island fauna. *The colonising claims are unsourced.*

Left out on purpose: **red deer** (the roe deer already fills the deer's place, and a second deer needs a herd), **adder** (a venomous snake needs a safety-reviewed entry first) and **ticks** (real on bracken slopes, but not something to watch).

The roster also answers the [fauna library issue](https://github.com/brylie/mission-island/issues/60), which asks for 18 species across fish, birds, mammals, invertebrates and amphibians.

## Roe deer

- **Recognise it.** A small, slim deer about 0.7 m at the shoulder, foxy red-brown in summer, with a black nose, a white chin and a pale rump patch. It seems to have no tail. The buck carries short upright antlers with up to three points. *Unsourced.*
- **Where it lives.** Woodland edges, glades and young growth, where cover and food are close together. *Unsourced.* Deer browse young trees and can kill or deform them (*sources: fls-deer-management*, on the [edges and gaps](highwood-habitats.md#edges-and-gaps) card).
- **How it changes.** The summer coat is red-brown and the winter coat grey-brown. Bucks shed their antlers in early winter and regrow them by spring. Most active at dawn and dusk. *Unsourced.*
- **Life around it.** Where deer are many, few young trees survive, so a wood's future depends on how many deer it holds. *Unsourced beyond the habitat card.*
- **In the game.** A buck in summer coat. It grazes, walks, lifts its head to watch, and beds down at night or in heavy rain. A walker within 40 m makes it stand alert and face them; within 18 m it bounds away. It lives in the Workbench only.
- **Divergence.** The model bounds at about 4 m/s, far slower than a real deer. Real roe deer keep to cover by day and come into the open at twilight and by night ([Roe deer, Wikipedia](https://en.wikipedia.org/wiki/Roe_deer)); the model grazes by day and beds down all night. An alarmed roe deer barks and flares its rump patch; the model does neither. It reacts to distance alone: real deer react to scent, sound and movement, and learn which people are harmless. It never browses a tree, so the game does not yet show the deer's effect on the forest. There are no does, fawns or winter coats.
- **Notice this.** When the deer lifts its head, which way do its ears point?
- **A resident might say.** "You'll see the white rump before you see the deer."

## Capercaillie

- **Recognise it.** A turkey-sized grouse of old pine forest. The male is slate-black with brown wings, a green sheen on the breast, a red wattle over the eye, a pale hooked bill and a white spot at the shoulder. *Unsourced.*
- **Where it lives.** Old pinewood with dense undergrowth (*sources: wt-caledonian-forest, woodtrust-caledonian*, on the [pinewood](highwood-habitats.md#pinewood-interior) card). It eats bilberry in summer and pine needles in winter. *Unsourced.*
- **How it changes.** At dawn in spring, males gather at a *lek* and display: tail fanned upright, neck stretched, wings drooped. *Unsourced.*
- **Life around it.** It is rare and declining in Scotland, and disturbance by people is one cause. *Unsourced.*
- **In the game.** An adult male. It pecks at the ground, walks, displays, and roosts at night or in heavy rain. A walker within 25 m makes it stand tall; within 10 m it flushes into low, fast flight.
- **Divergence.** The model displays at any time of day and year, alone. A real lek is a spring dawn gathering of several males, watched by hens. The model roosts on the ground; real birds roost in old trees with level branches. It lets a walker come within 10 m before flying; a real bird should never be approached like that, because one person can break up a lek ([Western capercaillie, Wikipedia](https://en.wikipedia.org/wiki/Western_capercaillie)). Scotland's birds descend from Swedish stock brought back after the species died out there, and few remain. There is no hen, which is smaller and brown.
- **Notice this.** Count the tail feathers in the fan. How does the bird hold its wings while it displays?
- **A resident might say.** "Keep back from the big black bird. It has few enough quiet places left."

## Red squirrel

- **Recognise it.** A small russet squirrel, about 20 cm long with a bushy tail almost as long again, a pale belly, and ear tufts that are longest in winter. *Unsourced.*
- **Where it lives.** Conifer woodland, where it feeds on the seeds in cones (*sources: wt-caledonian-forest, woodtrust-caledonian*, on the [pinewood](highwood-habitats.md#pinewood-interior) card).
- **How it changes.** It does not hibernate. In autumn it buries food to find in winter. It sleeps in a *drey*, a ball of twigs high in a tree. *Unsourced.*
- **Life around it.** Stripped cone cores under a pine show where one has been eating. *Unsourced.*
- **In the game.** It sits up to nibble a cone with its tail curled up its back, scurries, buries a cone, and stands tall to look around. A walker within 14 m makes it stand alert with its tail flicking; within 6 m it dashes away.
- **Divergence.** The model stays on the ground: it cannot climb, so it runs *from* a walker rather than *up a trunk*, which is what a real squirrel does. It curls up to rest on the ground instead of in a drey.
- **Notice this.** Watch the tail when the squirrel is alert. Is it still?
- **A resident might say.** "Look for chewed cones under the old pines. Then look up."

## Mountain hare

- **Recognise it.** A hare of high ground, about 0.5 m long, grey-brown in summer with a white tail, and with shorter ears than a brown hare, tipped black. *Unsourced.*
- **Where it lives.** Heather moorland and high heath. It rests in a *form*, a shallow scrape, often with its back to a rock or a bank. *Unsourced.*
- **How it changes.** It moults to white for winter and back to brown in spring, keeping the black ear tips. *Unsourced.*
- **Life around it.** It grazes heather and grasses, and is prey for eagles and foxes. *Unsourced.*
- **In the game.** It grazes, hops, sits up to look, and crouches flat in heavy rain. A walker within 20 m makes it sit up and face them; within 8 m it sprints away. The same body is used for Juniper Hollow's hares, where the [biome simulation](../../src/biome-model.ts) decides what they do and foxes hunt them.
- **Divergence.** The model is always in summer coat. It is out by day in the Workbench so it can be watched; real mountain hares feed mostly from dusk to dawn and sit tight by day.
- **Notice this.** When the hare sprints, which pair of feet lands first?
- **A resident might say.** "In winter you'd walk right past one. White on white, bar the ear tips."

## Red fox

- **Recognise it.** A slim, dog-like hunter about 0.4 m at the shoulder with a red-orange coat, white throat, black lower legs and backs to its ears, and a long brush, often tipped white. *Unsourced.*
- **Where it lives.** Almost anywhere with cover and small prey. It hunts along edges and through rough grass. *Unsourced.*
- **How it changes.** Mostly active from dusk to dawn. It listens for voles in the grass and pounces on them. *Unsourced.*
- **Life around it.** It eats voles, rabbits, hares, birds, insects, berries and carrion. *Unsourced.*
- **In the game.** It trots a round, noses along the ground, and stops to watch. A walker within 30 m makes it stop and face them; within 12 m it slips away at a run. In Juniper Hollow it patrols, chases hares and gives a nearby player space.
- **Divergence.** The model has no pounce, which is the fox's best-known hunting move. It behaves the same by day and by night, although real foxes are mostly out from dusk to dawn. Its *chasing* state is only used in Juniper Hollow, where the habitat simulation gives it hares to chase. Whether an island this size would hold foxes at all is an open design question: many small islands have none, and ground-nesting birds do better without them.
- **Notice this.** At a trot, which feet touch the ground together?
- **A resident might say.** "If it stops and looks back at you, stand still. It'll decide you're dull and carry on."
