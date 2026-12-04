# Highwood animals

**Type: reference (entity entries and a roster). Status: playable** for the hare and fox in Juniper Hollow on Starter Island, **preview** for all eleven built animals in the Workbench; the rest of the roster is **proposed**. **Last tended 2026-12-04.**

The Highwood is modelled on the native pinewoods of the Scottish Highlands ([habitats](highwood-habitats.md)). This page lists the animals that would live in a forest like that on an island, and describes the ones the game has built. Each is shaped and animated with the [animal kit](../craft/animal-kit.md) and can be watched in the Workbench under [Ecology → Animals](../workbench.md#model-and-animate-animals).

**Sources.** Real-world lines name their sources by id in the [sources register](../sources.yaml). Lines marked *unsourced* were written from general knowledge and still need a source opened and quoted. Every quote in the register for this page was checked word for word against its page on 2026-12-03, except the otter, common lizard and meadow pipit quotes added on 2026-12-04, which a research pass matched but `scripts/check-source-quotes.mjs` has not yet checked (they have no `quote-match` lines); whether each quote supports its claim still needs a person's check. The first eight models were shaped against the reference photos in [`animal-references.ts`](../../src/assets/geometry/animal-references.ts), which records each photo's licence and author. The otter, common lizard and meadow pipit were modelled first and compared with their photos afterwards; that comparison lengthened the lizard's tail, warmed the pipit's legs, lightened its back and removed two pale wing bars the photos do not show. It did not change the otter.

**What every built animal gets wrong.** The distances at which they notice and flee a walker are game tuning, not field measurements. Every built animal except the capercaillie flees more slowly than a crew member walks (8 m/s), so it can be caught up with, which no wild animal allows: a real roe deer has been recorded at up to 37 miles per hour (*source: woodtrust-roe-deer*). Only the capercaillie's flush, at 9 m/s, outpaces a walker; the crested tit flies at 4 m/s and the meadow pipit at 5 m/s, both a quarter of a metre off the ground. A walker who stands still keeps them alert for ever; real animals get used to a still figure *(unsourced)*. Only day and night are told apart, and dawn and dusk count as day: an animal that is really busiest at dawn and dusk is simply up by day here, and the pine marten and the otter stay lying up until full night.

No animal is placed in the Highwood forest yet; the hares and foxes of Juniper Hollow are the only kit animals in the game. The built ones stand on the island only in the Workbench's **On island** view, each at a spot the island's habitat model counts as its habitat.

## The roster

Twenty animals, chosen so that every Highwood habitat has something to watch, the kit's body plans are each used more than once, and at least three are out at dusk or night. The *Life* lines of the [habitat cards](highwood-habitats.md) name most of them. *Body plan* says what the kit needs before the animal can be built. The *When* and *Watch for* cells of the proposed animals are *unsourced*: they were written from general knowledge to plan the work, and each animal gets sourced when it is built.

| # | Animal | Habitat | When | Watch for | Body plan | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | [Roe deer](#roe-deer) | Edges and gaps, birch, pinewood | Dawn and dusk | Grazing, then head up; bounds away showing a white rump | Four-legged walker | Built |
| 2 | [Capercaillie](#capercaillie) | Old pinewood | Day; display at spring dawn | Fanned tail and stretched neck in display; flushes with a clatter | Ground bird | Built |
| 3 | [Red squirrel](#red-squirrel) | Pinewood | Morning and late afternoon | Sits up to eat a cone; buries cones; dashes for a trunk | Hopper with a tail | Built |
| 4 | [Mountain hare](#mountain-hare) | Heath, ridge | Dusk to dawn | Sits up to look; crouches flat in its form; sprints uphill | Hopper | Built |
| 5 | [Red fox](#red-fox) | Edges, bracken, heath | Dawn and dusk | Trots a round; noses for voles; stops to watch you | Four-legged walker | Built |
| 6 | [Pine marten](#pine-marten) | Pinewood | Dusk and night | Lopes with an arched back; stands up to look, bib showing | Four-legged walker (climbing still to come) | Built |
| 7 | [Crested tit](#crested-tit) | Pinewood, at snags | Day | Hops with both feet; raises its crest when alarmed; flits off | Small hopping bird (perching and clinging still to come) | Built |
| 8 | Scottish crossbill | Pine canopy | Day | A small flock prising open cones; cone scales falling | Small perching bird, with the existing flock | Proposed |
| 9 | Great spotted woodpecker | Snags | Day; drums in spring | Clings upright to a trunk and drums; bounding flight | Small bird, plus clinging on a trunk | Proposed |
| 10 | Tawny owl | Pinewood, birch | Night | A shape on a branch by day; a silent glide at dusk | Perching bird with broad wings | Proposed |
| 11 | Common buzzard | Ridge and summit | Day | Circles on lift above the ridge; perches on a snag | Soaring bird, using the gull's lift | Proposed |
| 12 | [Meadow pipit](#meadow-pipit) | Heath, exposed ridge | Day | Walks, never hops, picking for insects; pumps its tail; flies up showing white outer tail feathers | Small walking bird (song flight still to come) | Built |
| 13 | Whinchat | Bracken slopes | Day, spring to autumn | Perches on the tallest frond; flits to the next | Small perching bird | Proposed |
| 14 | [Otter](#otter) | Alder Creek, wet woodland, shore | Dusk to dawn | Humps along the bank; stands up to look; bounds away | Four-legged walker (swimming still to come) | Built |
| 15 | [Common frog](#common-frog) | Wet woodland | Night, and by day in rain | Sits propped on its fore legs; freezes flat; leaps away | Hopper with long folded hind legs | Built |
| 16 | [Common lizard](#common-lizard) | Heath, exposed ridge (sunny rock) | Warm, dry days | Basks flat on a stone; runs in short dashes; gone in a flick | Low four-legged walker with a three-part tail | Built |
| 17 | Wood ant | Pinewood | Warm days | A needle mound seething; trails up a trunk | Mound model with a particle trail | Proposed |
| 18 | Pearl-bordered fritillary | Bracken slopes | Sunny days in late spring | Flits low over dead bracken; basks with wings open | Two-wing flutter (new) | Proposed |
| 19 | Pipistrelle bat | Over Alder Creek, glades | Dusk | Tight, jinking loops over water | Existing bat flock | Existing |
| 20 | Brown trout | Alder Creek pools | Day | Holds in the current; darts under the bank | Existing fish school | Proposed |

**How well would this list fit a real island?** Not perfectly, and that is a choice. It carries five hunters (fox, pine marten, otter, tawny owl, buzzard) and no vole or mouse for them to eat: small rodents would be the base of the real food web but are almost never seen. A capercaillie cock holds a territory of 50 to 60 hectares (*source: wikipedia-western-capercaillie*), so a small island could hold very few. Crested tit, Scottish crossbill and tawny owl rarely cross open sea, and many small islands have no foxes. The roster favours animals a player can watch and learn to recognise over a strictly likely island fauna. *The colonising claims are unsourced.*

Left out on purpose: **red deer** (the roe deer already fills the deer's place, and a second deer needs a herd), **adder** (a venomous snake needs a safety-reviewed entry first) and **ticks** (real on bracken slopes, but not something to watch).

The roster also answers the [fauna library issue](https://github.com/brylie/mission-island/issues/60), which asks for 18 species across fish, birds, mammals, invertebrates and amphibians.

## Roe deer

- **Recognise it.** A small, slim deer about 0.7 m at the shoulder, red-brown in summer, with a black nose, a white chin and a pale rump patch. It seems to have no tail. The buck carries short upright antlers with up to three points.
- **Where it lives.** Woodland, especially its edges, coming out into fields to feed. Deer browse young trees and can kill or deform them.
- **How it changes.** The summer coat is red-brown and the winter coat grey-brown. Bucks shed and regrow their antlers each year. *Unsourced: when the antlers are shed, and that it is most active at dawn and dusk.*
- **Life around it.** Where deer are many, overgrazing stops woodland regenerating.
- **In the game.** A buck in summer coat. It grazes, walks, lifts its head to watch, and beds down at night or in heavy rain. A walker within 40 m makes it stand alert and face them; within 18 m it bounds away. It lives in the Workbench only.
- **Divergence.** The model bounds at about 4 m/s, far slower than a real deer. Real roe deer keep to cover by day and are likelier to come into the open at night and twilight (*source: wikipedia-roe-deer*); the model grazes by day and beds down all night. A surprised roe deer bounds away with its white rump flashing and may bark (*source: woodtrust-roe-deer*); the model does neither. It reacts to distance alone: real deer react to scent, sound and movement, and learn which people are harmless *(unsourced)*. It never browses a tree, so the game does not yet show the deer's effect on the forest. There are no does, fawns or winter coats.
- **Notice this.** When the deer lifts its head, which way do its ears point?
- **A resident might say.** "You'll see the white rump before you see the deer."
- **Sources.** woodtrust-roe-deer, mammalsoc-roe-deer, fls-deer-management, wikipedia-roe-deer.

## Capercaillie

- **Recognise it.** A very large grouse of old pine forest. The male is glossy black with red over the eye and a green sheen on the breast, and is about twice the size of the hen. *Unsourced: turkey-sized, very large, "old" forest, the brown wings, the pale hooked bill and the white shoulder spot.*
- **Where it lives.** In Britain, only the native pinewoods of northern Scotland. It eats the buds, shoots and berries of pine, bilberry and grasses. *Unsourced: bilberry in summer and pine needles in winter.*
- **How it changes.** In spring, males gather at a *lek* and display: tail fanned, chest puffed out. *Unsourced: that this happens in spring at a lek, at dawn, with the neck stretched and wings drooped.*
- **Life around it.** It died out in the UK, was brought back using birds from Sweden, and is at risk of extinction again. *Unsourced: disturbance by people as one cause.*
- **In the game.** An adult male. It pecks at the ground, walks, displays, and roosts at night or in heavy rain. A walker within 25 m makes it stand tall; within 10 m it flushes into low, fast flight.
- **Divergence.** The model displays at any time of day and year, alone. A real lek is a spring dawn gathering of several males, watched by hens *(unsourced: spring, dawn, several males, hens watching)*. The model roosts on the ground; real birds roost in old trees with level branches. It lets a walker come within 10 m before flying; a real bird should never be approached like that, because even one observer at a lek can make the hens fly off before they mate (*source: wikipedia-western-capercaillie*), and the Woodland Trust asks people to stay a good distance away (*source: woodtrust-capercaillie*). There is no hen, which is smaller and brown *(brown unsourced)*.
- **Notice this.** Count the tail feathers in the fan. How does the bird hold its wings while it displays?
- **A resident might say.** "Keep back from the big black bird. It has few enough quiet places left."
- **Sources.** woodtrust-capercaillie, wikipedia-western-capercaillie, wt-caledonian-forest, woodtrust-caledonian.

## Red squirrel

- **Recognise it.** A small russet squirrel with a bushy tail almost as long as its body, and ear tufts that grow large in winter. *Unsourced: the 20 cm body length and the pale belly.*
- **Where it lives.** It spends most of its time in the trees. *Unsourced: conifer woodland and feeding on cone seeds.*
- **How it changes.** It does not hibernate. In autumn it buries seeds and nuts to eat in winter. Its nest is a *drey*, a ball of twigs high in a tree.
- **Life around it.** *Unsourced:* stripped cone cores under a pine show where one has been eating.
- **In the game.** It sits up to nibble a cone with its tail curled up its back, scurries, buries a cone, and stands tall to look around. A walker within 14 m makes it stand alert with its tail flicking; within 6 m it dashes away.
- **Divergence.** The model stays on the ground: it cannot climb, so it runs *from* a walker rather than *up a trunk*, which is what a real squirrel does *(unsourced)*. It curls up to rest on the ground instead of in a drey.
- **Notice this.** Watch the tail when the squirrel is alert. Is it still?
- **A resident might say.** "Look for chewed cones under the old pines. Then look up."
- **Sources.** woodtrust-red-squirrel, wt-caledonian-forest, woodtrust-caledonian. *Unsourced: the times of day it is active.*

## Mountain hare

- **Recognise it.** A hare of high ground, about 0.5 m long, brown in summer with a white tail, and with ears shorter than a brown hare's, tipped black.
- **Where it lives.** Heather moorland. It rests by day in a *form*, a shallow scrape that gives shelter. *Unsourced: that the form is often backed by a rock or bank.*
- **How it changes.** Its coat turns white for winter. It is most active at night. *Unsourced: that the ear tips stay black in winter.*
- **Life around it.** It eats heather, grasses, rushes and sedges. Eagles take adults. *Unsourced: foxes taking the young.*
- **In the game.** It grazes, hops, sits up to look, and crouches flat in heavy rain. A walker within 20 m makes it sit up and face them; within 8 m it sprints away. The same body is used for Juniper Hollow's hares, where the [biome simulation](../../src/biome-model.ts) decides what they do and foxes hunt them.
- **Divergence.** The model is always in summer coat. It is out by day in the Workbench so it can be watched; real mountain hares feed mostly from dusk to dawn and sit tight by day.
- **Notice this.** When the hare sprints, which pair of feet lands first?
- **A resident might say.** "In winter you'd walk right past one. White on white, bar the ear tips."
- **Sources.** mammalsoc-mountain-hare.

## Red fox

- **Recognise it.** A slim, dog-like hunter about 0.4 m at the shoulder, with russet-red fur, pointed ears and a bushy tail. *Unsourced: the white throat, black lower legs and white tail tip.*
- **Where it lives.** Almost any habitat.
- **How it changes.** Most active around dawn and dusk. *Unsourced: often seen by day, and listening for voles and pouncing.*
- **Life around it.** Rabbits and voles are common prey. *Unsourced: insects, fruit, hares and carrion.*
- **In the game.** It trots a round, noses along the ground, and stops to watch. A walker within 30 m makes it stop and face them; within 12 m it slips away at a run. In Juniper Hollow it patrols, chases hares and gives a nearby player space.
- **Divergence.** The model has no pounce, which is the fox's best-known hunting move. It behaves the same by day and by night, although real foxes are most active around dawn and dusk. Its *chasing* state is only used in Juniper Hollow, where the habitat simulation gives it hares to chase. Whether an island this size would hold foxes at all is an open design question: many small islands have none, and ground-nesting birds do better without them *(unsourced)*.
- **Notice this.** At a trot, which feet touch the ground together?
- **A resident might say.** "If it stops and looks back at you, stand still. It'll decide you're dull and carry on."
- **Sources.** woodtrust-fox.

## Pine marten

- **Recognise it.** A cat-sized hunter, about half a metre long, with chocolate-brown fur, a pale-yellow patch on the throat, pale-edged ears and a long fluffy tail.
- **Where it lives.** Native woodland and conifer plantations. In Britain most live in the Scottish Highlands and Grampians. It dens in hollow trees or under the upturned roots of fallen Scots pines, and its claws make it a great climber.
- **How it changes.** Shy and mainly out at night. Its summer coat is thinner and darker. It does not hibernate.
- **Life around it.** It mainly eats small mammals such as voles and mice, and a lot of fruit and berries in summer. Foxes and golden eagles prey on it.
- **In the game.** It noses along a scent, lopes, and stands up on its hind legs to look. By day and in heavy rain it is lying up on the ground; night brings it out. When it is up, a walker within 20 m makes it stand alert and face them; within 8 m it dashes away, awake or resting.
- **Divergence.** The model cannot climb, and climbing is half of what a pine marten is: it stays on the ground and rests there instead of in a den. Its bound is flatter than the real arched lope. *Unsourced:* where pine martens return, red squirrels are thought to do better against grey squirrels, and a marten also takes squirrels, eggs and chicks. The island has no grey squirrels.
- **Notice this.** When it stands up, what colour is its throat? No other animal in the wood has that.
- **A resident might say.** "You'll not see it by day. Look for it crossing the track after dark."
- **Sources.** woodtrust-pine-marten, mammalsoc-pine-marten.

## Common frog

- **Recognise it.** A smooth-skinned frog, mostly brown, olive green or grey, with long striped hind legs, webbed feet and a dark band around the eyes. Males grow to 9 cm and females to 13 cm.
- **Where it lives.** Outside the breeding season, in gardens, meadows and woodland. It lays clusters of spawn in shallow water.
- **How it changes.** Most active at night. It spends the winter in pond mud, under logs or under rocks, and comes out in early spring.
- **Life around it.** It eats invertebrates such as flies, worms, snails and slugs. *Unsourced: herons, otters and foxes eating it.*
- **In the game.** It sits propped on its fore legs with its hind legs folded, crawls and hops. On a dry day it stays tucked away in the damp; night or rain brings it out. A walker within 5 m makes it freeze flat; within 1.5 m it leaps away.
- **Divergence.** The model is plain olive above and cream below, with a brown patch behind the eye, a faint ridge down each side of the back and dark bars on the outside of the hind legs. It never enters water, spawns or swims, and there are no tadpoles. Its leap is a low hop: a real frog clears several times its own length *(unsourced)*. That frogs come out in rain to keep their skin damp is *unsourced*; it is the reason the model's behaviour is built that way.
- **Notice this.** How do the hind legs lie when the frog sits? How much longer are they than the fore legs?
- **A resident might say.** "After rain the path by the creek is all frogs. Mind your feet."
- **Sources.** woodtrust-common-frog, froglife-common-frog.

## Crested tit

- **Recognise it.** A small bird, 11 to 12 cm long, with an upstanding black and white crest. *Unsourced: the brown back, buff underside, white face, black bib and the black line curving round the cheek.*
- **Where it lives.** In Scotland, only in the remnants of Caledonian pine forest and in pine plantations. It nests in a hole that it digs itself in a standing dead tree. That is why [snags](highwood-habitats.md#pinewood-interior) matter.
- **How it changes.** It stays all year. It stores food in early winter to last through late winter, and breeding usually begins in late March.
- **Life around it.** It eats insects, spiders and pine seeds, clinging to trunks and hanging from branches to find them. Red squirrels take chicks from the nest.
- **In the game.** It picks over the ground, hops with both feet together, looks about with quick turns of the head, and flits a few metres. It roosts at night and in heavy rain. A walker within 8 m makes it raise its crest; within 3 m it flies off.
- **Divergence.** The model lives on the ground. A real crested tit feeds on trunks and branches and nests in a hole in a dead tree, and the model can neither perch on a branch, cling to a trunk, nor use a nest hole. Its crest is four plain cones in black, white and grey, a coarse stand-in for the real black and white crest. The black collar round its neck is *unsourced*. It does not call, and its trilling call is how most people find one *(unsourced)*.
- **Notice this.** Watch the crest when a walker comes near. What does the bird do with it?
- **A resident might say.** "Find a dead pine still standing and wait. If there's a crestie about, it'll come to that."
- **Sources.** rspb-crested-tit, tfl-crested-tit.

## Otter

- **Recognise it.** A long, slender animal with thick brown fur, a thick tail and short legs (*source: woodtrust-otter*). Its chest, belly and throat are pale (*source: mammalsoc-otter*). It has a broad nose and small ears, and webbed feet (*source: woodtrust-otter*). The body is 60 to 80 cm long, with a tail of 32 to 56 cm (*source: mammalsoc-otter*); the Woodland Trust gives a longer 94 to 155 cm from nose to tail (*source: woodtrust-otter*). It is the only otter in the British Isles (*source: mammalsoc-otter*). A mink is much smaller and darker, with a narrower snout (*source: swt-otter*).
- **Where it lives.** Rivers, canals, lakes, wetlands and coasts (*source: woodtrust-otter*), wherever there is clean fresh water, enough food and quiet cover to rest in (*source: mammalsoc-otter*). Its den is called a [holt](glossary.md): a hole in a riverbank, among tree roots, in a thicket or among rocks (*source: woodtrust-otter*). It also rests in several places in overgrown vegetation (*source: woodtrust-otter*).
- **How it changes.** On fresh water it is largely out at night, and dawn and dusk are good times to look for it (*source: mammalsoc-otter, woodtrust-otter*). On the coast it hunts in the sea by day (*source: mammalsoc-otter*). It mostly lives alone (*source: mammalsoc-otter*). Cubs first leave the holt at about 10 weeks old (*source: woodtrust-otter*). *Unsourced: that it does not hibernate.*
- **Life around it.** It eats mostly fish such as trout and eels, and also waterbirds, amphibians and crustaceans (*source: woodtrust-otter, swt-otter*). Sometimes it looks for food on land (*source: woodtrust-otter*). It has no natural predators in the UK (*source: woodtrust-otter*). Its droppings, called [spraints](glossary.md), are left on rocks, logs and fallen trees by the water as messages to other otters. They hold fish bones and smell sweet and musky (*source: woodtrust-otter, swt-otter*). The signs are easier to find than the animal (*source: swt-otter*): look for five-toed tracks 40 to 80 mm across (*source: woodtrust-otter*).
- **In the game.** It noses along the bank, ambles with a humped back, bounds, and stands up on its hind legs to look. By day it lies up on the ground; night brings it out, and rain makes no difference to it. When it is up, a walker within 25 m makes it stand alert and face them; within 10 m it gallops away, awake or resting.
- **Divergence.** The model never enters the water, and swimming is most of what an otter does: its muscular tail and webbed feet make it a strong swimmer (*source: woodtrust-otter*). It lies up in the open instead of in a holt, leaves no spraint and does not fish. It keeps to the night even on the shore, where a real otter hunts by day (*source: mammalsoc-otter*). Its top speed of 2.5 m/s is slower than a walker. *Unsourced:* the humped walk, the bound with an arched back, and standing up on the hind legs to look.
- **Notice this.** When it stands up, where does the pale fur start and stop?
- **A resident might say.** "You'll find the spraint on that flat rock long before you see who left it."
- **Sources.** woodtrust-otter, mammalsoc-otter, swt-otter.

## Common lizard

- **Recognise it.** A small lizard, 10 to 15 cm long, and more than half of that is tail (*source: woodtrust-common-lizard*). It has scaly skin and a small, pointed head (*source: woodtrust-common-lizard*). Most are brown or brownish-grey, with a pattern of spots or stripes down the back and rows of darker marks along the sides (*source: woodtrust-common-lizard, swt-common-lizard*). Males have yellow or orange speckled bellies; females have paler, plain ones (*source: woodtrust-common-lizard*).
- **Where it lives.** Open woodland, heath, moorland, dry stone walls and sea cliffs (*source: woodtrust-common-lizard, arc-common-lizard*). It likes open sunny places with thick cover close by (*source: froglife-common-lizard*). It lives on the ground but may climb (*source: froglife-common-lizard*). It lives further north than any other reptile (*source: swt-common-lizard*) and is the only reptile native to Ireland (*source: arc-common-lizard*). It is found across Britain, but not on most Scottish islands (*source: swt-common-lizard*).
- **How it changes.** It relies on the sun's warmth to stay active (*source: woodtrust-common-lizard*), because a reptile relies on outside heat to warm its body *(unsourced)*. It hunts by day, after warming up by basking in the sun, and it keeps to the same basking spots (*source: woodtrust-common-lizard*). It hibernates under rocks, logs or dead wood, often in groups, from about October or November to March (*source: woodtrust-common-lizard, froglife-common-lizard*). It comes out in early spring, and may come out to feed in a mild winter spell (*source: froglife-common-lizard*). *Unsourced: that it hides away in rain and at night.*
- **Life around it.** It eats small invertebrates such as flies, spiders and snails (*source: woodtrust-common-lizard*). Birds of prey, crows, foxes and cats prey on it (*source: woodtrust-common-lizard*). Caught by a predator, it can shed its tail, which keeps moving and distracts the attacker (*source: woodtrust-common-lizard*). The tail grows back, usually shorter (*source: swt-common-lizard*). Most lizards lay eggs (*source: swt-common-lizard*), but this one is [viviparous](glossary.md): it keeps its eggs inside its body (*source: arc-common-lizard*) and bears up to 11 live young around July or August (*source: froglife-common-lizard*).
- **In the game.** It basks pressed flat, creeps, runs in short dashes and props itself up to look. In the dark, or when the rain is above 30%, it tucks itself away. A walker within 4 m makes it freeze; within 2 m it darts off. Tucked away, it stays put whoever comes near.
- **Divergence.** The model's legs bend under its body, where a real lizard's stand out to the sides, and its body does not bend from side to side as it runs: only the three-part tail swings. It cannot climb, never sheds its tail, bears no young and does not hibernate, because the island has no winter for it yet. It tucks down in the open instead of under a stone. A real common lizard is missing from most Scottish islands (*source: swt-common-lizard*), so its place on this one is a choice. *Unsourced:* that a real lizard's legs stand out to the sides and its body bends as it runs, and that it hides from rain and at night. The model uses rain and darkness to stand for being too cold to be active.
- **Notice this.** How much of the lizard is tail?
- **A resident might say.** "Walk softly on a sunny morning and look at the tops of the stones. A rustle means you were too quick."
- **Sources.** woodtrust-common-lizard, froglife-common-lizard, arc-common-lizard, swt-common-lizard.

## Meadow pipit

- **Recognise it.** A small, brown, streaky bird (*source: rspb-meadow-pipit*), 14 to 16 cm long (*source: swt-meadow-pipit*). It is brown above with black streaks, and cream below with black spots on the breast (*source: swt-meadow-pipit*). It has dull pink legs and a small, pointed beak (*source: swt-meadow-pipit*), and a very long hind claw (*source: wikipedia-meadow-pipit*). In flight it shows white outer tail feathers (*source: rspb-meadow-pipit*). Its call is high and piping (*source: rspb-meadow-pipit*). It is easy to overlook (*source: bto-meadow-pipit*).
- **Where it lives.** Grassland, uplands and saltmarsh (*source: bto-meadow-pipit*). It is the most common songbird in upland areas (*source: rspb-meadow-pipit*). It nests on the ground, hidden in thick vegetation, in a nest the female builds from dry grass and hair (*source: swt-meadow-pipit*).
- **How it changes.** In summer it sings in a long parachuting descent (*source: bto-meadow-pipit*). It leaves the uplands in winter (*source: swt-meadow-pipit*), when it gathers in small flocks (*source: rspb-meadow-pipit*), and some British birds fly to southern Europe and North Africa (*source: bto-meadow-pipit*). *Unsourced: that it is active by day and roosts on the ground at night.*
- **Life around it.** It always feeds on the ground, mainly on insects and other invertebrates, and also on seeds (*source: wikipedia-meadow-pipit*). It uses raised perches as lookouts (*source: wikipedia-meadow-pipit*). Merlins and hen harriers prey on it (*source: wikipedia-meadow-pipit*). Cuckoos often lay in its nest, and the cuckoo chick pushes the pipit chicks out (*source: swt-meadow-pipit*).
- **In the game.** It picks for insects, walks with its head nodding and its tail pumping, stretches up to look, and makes short low flights. At night and in heavy rain it roosts on the ground. A walker within 10 m makes it stand alert and face them; within 4 m it flies up and away.
- **Divergence.** The model has no song flight, though in summer the real bird sings in a long parachuting descent (*source: bto-meadow-pipit*). It flies a quarter of a metre above the ground at 5 m/s, slower than a walker, and cannot land on a rock or a post to look out. It stays all year and alone, where real birds leave the uplands in winter and gather in flocks (*source: swt-meadow-pipit, rspb-meadow-pipit*). It does not call or nest. *Unsourced:* that a pipit walks instead of hopping, and that it pumps its tail.
- **Notice this.** Does it hop with both feet, like the crested tit, or put one foot in front of the other?
- **A resident might say.** "Every small brown bird on the ridge is a pipit until it proves otherwise."
- **Sources.** rspb-meadow-pipit, bto-meadow-pipit, swt-meadow-pipit, wikipedia-meadow-pipit.
