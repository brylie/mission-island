# Juniper walks for two

Choose together.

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
| Old Treehouse | Follow the west bank north from the upper footbridge | Walk the sloping bridge. The initials face into the deck under the old sail. |
| Forgotten Landing | Follow the beach west from Mara’s fishing dock | Slabs lead to a worn quay. Two pairs of broken piles continue below the water. |
| Singing Stones | Walk west from the Cairn fire lookout | Look through each slot for a different length of windblown silk. |
| Moon Garden | North edge of Juniper Hollow | Watch the low flowers open near sunset. Look for the cup by the basin and small lights on a dry night. |
| Surveyor’s Secret | East from Fallow Ridge | Stand in the brass footprints and look north through two sights. |
| Tide Window | Head southwest from West Spur to the sea | Compare the rock pool at both ends of a Shellglass cycle, then look back through the opening from the water. |
| Mountain Camp | Go west and uphill a little north of Westfell | The two rolls face east. Look at the book, the two cups, and the picture under the roof by lantern light. |

The [Workbench](workbench.md#walk-the-approaches) locates the sites. Use the normal follow camera as well as a close view. Check play at the approach, inside the shelter, and on the way out. Each approach in [the movement tests](../test/curiosity-sites.test.mjs) uses actual walking steps.

</details>

### How the island holds the details

The [layout](../src/assets/geometry/curiosity.ts) gives both host and renderer positions in metres. North is positive z. [Walking surfaces and solids](../src/curiosity-sites.ts) exist even when a player looks away. The visual batches [load near the camera](../src/assets/walk-scenery.ts) and unload at a larger distance so a step across the boundary does not keep rebuilding the place. Only the moving parts need separate transforms.

The watch hangs on extra forks grown with the island's alder bark. One vertex buffer serves all the opening flowers. Refitting its local bounds at dusk also requires refreshing the world bounds, or a distant garden can lose its flowers to camera culling. Compare the view from the path before and after dusk. The sea stays at the ordinary island level. Only the perched pool inside the arch follows [Shellglass](../src/shellglass-tide.ts). Its water and the evening blooms are compressed island effects.
