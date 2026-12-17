# Juniper walks for two

**Type: how-to · Playable · Last tended 2026-12-17**

Choose together.

### Two little sails

One of you stands at the turn and one walks back. When does the last sliver of white disappear?

<details><summary>Where to start</summary>

Open **Crew guide** and look for [West track · Above Alder Creek](mechanics/west-track.md). Take Kit’s bundle to Pine Elbow.

</details>

### Little lanterns on a log

Revisit a log this afternoon. Let one walker hang back. What disappears when the other approaches?

<details><summary>Where to wait</summary>

After rain, look nine metres northeast of Westfell edge for beetles. For woodlice, go 22 metres west and slightly north from Hillside walk around 4 pm. Stand back for five seconds and try V.

</details>

### A jay with a plan

Together, remember where it landed. Come back another morning. What did it forget?

<details><summary>Where to watch</summary>

Look northwest from Westfell’s north shoulder on a quiet morning. Keep your distance. Some birds come back for what they buried.

</details>

### Who slept up there?

A little bundle of grey felt with pale flecks tells you to look up.

<details><summary>When to return</summary>

Walk west from Westfell’s north shoulder at dusk. Watch for an owl settling on a branch. Check underneath in daylight.

</details>

### A straight line in the woods

Stand at the row’s end. Where was the gate? Who else knows when the pears are ready?

<details><summary>Which way to walk</summary>

Go southwest about 70 metres from the mill horseshoe pitch. Watch from a distance on a fine afternoon or at dusk.

</details>

### A beach above your head

Follow rounded stones through the trees while your partner walks the beach. Where do your turns match?

<details><summary>Where to start</summary>

Walk northeast about 125 metres from Pine Draw. Look across the slope above the north shore.

</details>

### Two glimpses of a boat

One person describes a picture from memory. The other searches the wrack after rough weather. Which detail settles it?

<details><summary>Where to compare</summary>

Check the east wall of Seabrook Hall and the sand just west of Shellglass Tide Pool after rain.

</details>

### A walk for two

Something catches the light. Who took this walk together before you?

<details><summary>Where to pause</summary>

At the old pears above Lantern Water, look south at the hinge from two steps back. Try V and aim lower with S.

</details>

## A walk someone remembers

One player notices something odd, then calls the other over to see. That is the reason these places exist. They share the island with the wandering wildlife and the ordinary business of the village. There is room for a surprise on the way home.

Start near a familiar place. Take a different path back from the fishing dock. Look up from the upper footbridge. Try a clearing twice, in different light.

<details>
<summary>Location and art checks for builders · spoilers</summary>

| Place | How to approach it | A detail to check |
| --- | --- | --- |
| Wishing Tree | East and a little north of Birch Flats | The watch has a scratch across its face. Look for beads, bangles, bells and glass at several heights. |
| Old Treehouse | Follow the west bank north from the upper footbridge | Walk the sloping bridge. Look back at the rail from the swing. The K in the green plank faces backwards. |
| Forgotten Landing | Follow the beach west from Mara’s fishing dock | Slabs lead to a worn quay. Two pairs of broken piles continue below the water. |
| Singing Stones | Walk west from the Cairn fire lookout | Look through each slot for a different length of windblown silk. |
| Moon Garden | North edge of Juniper Hollow | Watch the low flowers open near sunset. Look for the cup by the basin and small lights on a dry night. |
| Surveyor’s Secret | East from Fallow Ridge | Stand in the brass footprints and look north through two sights. |
| Tide Window | Head southwest from West Spur to the sea | Compare the rock pool at low and high water, half a cycle apart. Look back through the opening from the water. |
| Mountain Camp | Go northwest from the old rock shelter on Westfell | The two rolls face east. Look at the book, the two cups, and the picture under the roof by lantern light. |
| Wind Runners | From Lantern Water go north and a little west to the grassy headland | Watch the shore below, then compare the carved bills with the living birds. A string loops around each wing. |

**Play it twice.** Ask Wren at the mending bench and Kit at the Ferry Green workshop. Either partner can bring a story back. The next time you open **J**, the new Walks page should be ready. Try the shelf when the water is up or the bed of flowers before dusk. A second look at the right time changes the entry. Neither player has to wait to add the place itself.

- Compare Wren’s watch with the initials and the old berth number. When the crew has heard about all three objects and found them, look in the margin by the landing sketch. If Bram hasn’t already named the pair, a line suggests going back to him. Asking him last can give you his fuller answer straight away.
- Each player can tie one ribbon after inspecting the watch. The two keepsakes belong to the two saved crew slots. A player can give the seat a new push when the first push has had time to move away.
- At Wind Runners, press **E** to read the rail. Try a wheel each or walk along the rail and free both. Step to either end to see the picture behind the doors. When you visit again, the little flags show who did the work. Look for their colours over at the Wishing Tree. Give a freed wheel a push and listen to the change of pace. Even if you switch sides later, the flags remember which player freed each wheel.
- At Mountain Camp, press **E** to read the book by the door. Look at the drawing, then ask Bram about his walks again. If you find the headland first, press **E** to read the words between the wheels. Either reading gives you something new to ask Bram about. His answer can change after the second wheel is free. The first player can be at the harbour as the second turns the wheel.
- At the compass, stand on the shoe prints and press **E** to line up the sights. Only the person at the lens gets the close view. The body and forked tail are in the near ring, the two hinged blades on the far post. Move away, press **E** again or give it four seconds. The spread wings stay for the crew. [The camera test](../test/survey-lens.test.mjs) checks the active camera and both sight lines.
- In the shelter, stop by the book beside the entrance. Walk farther in to rest beside the blankets. Each connected player has to agree to a skip. Rest together in daylight for evening, then choose again to wake for sunrise. Press **E** while waiting to withdraw a vote.
- The strips of sail in the wind holes move even with the sound off. The highest rock sings the lowest part. A melody in this game is a choice by the island's designers.

The [Workbench](workbench.md#walk-the-approaches) locates the sites. Use the normal follow camera as well as a close view. Check play at the approach, inside the shelter, and on the way out. Each approach in [the movement tests](../test/curiosity-sites.test.mjs) uses actual walking steps.

</details>

### How the island holds the details

The [layout](../src/assets/geometry/curiosity.ts) follows [the island’s conventions](conventions.md) for both host and renderer. [Walking surfaces and solids](../src/curiosity-sites.ts) exist even when a player looks away. The visual batches [load near the camera](../src/assets/walk-scenery.ts) and unload at a larger distance so a step across the boundary does not keep rebuilding the place. Only the moving parts need separate transforms.

The watch hangs on extra forks grown with the island's alder bark. One vertex buffer serves all the opening flowers. Refitting its local bounds at dusk also requires refreshing the world bounds, or a distant garden can lose its flowers to camera culling. Compare the view from the path before and after dusk. The sea stays at the ordinary island level. Only the perched pool inside the arch follows [Shellglass](../src/shellglass-tide.ts). Its water and the evening blooms are compressed island effects.

## Keeping a shared memory

[The nine stories](../src/worlds/starter/walk-stories.ts) use a stable place name in code and a resident ID. The resident’s question and the object each have a separate action. The host checks [which questions and visits are available](../src/interactions/walks.ts) at the moment of a press. It [adds only the missing part](../server/walks.ts) to the saved journal. Hearing a memory leaves the shift, a current favour, coins, observation XP and species records alone. What the crew has heard and what they have seen can arrive in either order. The reply on a later visit uses both pieces. The book keeps the answer the crew heard until someone asks again.

The water in the little basin rises and falls with Shellglass. The star and the second look use [one threshold](../src/walks.ts) on the way in and the way out. See the [field guide to the pool](field-guide/places/tide-window.md) and [evening flowers](field-guide/places/moon-garden.md) for comparisons with real shores and gardens. See [A place worth coming back to](craft/places-to-remember.md) for the brass sight, sound and flowers.

For a new place, put its approach and point of interest in the layout. Add one memory, an object to inspect and a sketch for the page. Put any moving parts in the site builder. Add a trip there and back to the route test and a press in [the two-person tests](../test/game-walks.test.mjs). Check that old saves without a Walks section still open, another crew member sees the result, and a request from afar cannot add an entry. The [save reader](../server/journal-save.ts) checks that ribbons, late sightings and the timestamp of a push make sense for places already visited.

The [audio recipe](../src/assets/audio/ridge-song.ts) supplies one voice per wind hole. A [shared gust calculation](../src/walks.ts) lifts each strip of silk. The sound worker adds a little filtered noise and bends each note as the simulated breath rises. The host clock determines which hole to hear, so a change of frame rate cannot pile up sounds. Each voice follows the gust at the loudest point of its note. The tallest stone has the lowest voice at 196 Hz. Rejoining at the swing does not play an old creak. A new push belongs to the whole crew, but a nearby listener plays the sound only within 0.43 real seconds of it. [Audio tests](../test/audio-ridge.test.mjs) check which stone is sounding, distance, mute and the end of each voice.
