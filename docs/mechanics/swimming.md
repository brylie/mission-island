# Swimming and the Driftwood shallows

**Player guide · Playable on Juniper · Last tended 2026-12-15**

Players can wade and surface-swim in everyday clothes, tread water when they stop, and swim back to shore after falling from the skiff. Keep that recovery available to both crew members, including someone reconnecting in deep water.

## Review the surface stroke

Aim for a relaxed breaststroke that someone watching from the dock can read. During the pull, the hands sweep out and gather beneath the chin as the heels draw up. During the kick, the hands reach forward and the feet sweep back together. Leave a short glide with the legs trailing. The breath should clear the waterline. On stopping, ease into an upright tread with small hand movements and the face clear of the water. [Surface stroke refinement](https://github.com/brylie/mission-island/issues/107)

Scrub one cycle in the Crew character Workbench in everyday clothes and the starter swimsuit. Look at the shoulders and straps from the front and back through the reach. Then have one player watch from the side at Driftwood Beach while their partner wades in, swims across, turns, stops and comes ashore. Swap roles. Can the observer point out the kick, the breath and the glide at normal speed? Record any sudden change in pose separately from a pulse in the water around the swimmer. [Waterline effects](https://github.com/brylie/mission-island/issues/106) · [Shared playtest record](https://github.com/brylie/mission-island/issues/52)

## A window through the waves

From the village hall follow the track past the fields to Driftwood Beach. Who sees the silver patch first? Look for an individual fish from the middle umbrella. **V** raises the binoculars. Point at a fish and press **E**. A glimpse counts even if the fish turns away as you reach for the key. One note anywhere in a silver school counts for the whole crew.

Show Tove [the silver page](field-journal.md#the-silver-page) to borrow a mask. Leave your hands free. If you have a buoy or a box, swim ashore and put it down. Go for a swim, then press **V** to put it on. Look with the mouse or arrows. **W** heads where the mask faces, **A** and **D** slide sideways and **S** swims back. Follow the shelves of sand and stone, watching for space between the fronds. **E** records kelp from nearby.

The second page earns **fins for both players**. Either person can report the discovery. Try **Space** in the mask to dip down towards the bottom and again to rise. **V** or **Esc** returns straight to the surface view. The camera can look up while you travel forward. Give it a try with your partner framed against the sun on a bright morning.

| Try this | What might the other person see? |
| --- | --- |
| Watch from shore or a skiff. Let a swimmer move through the fish, then pause. | A different part of the school starts to turn. Follow one fish down the slope. |
| Look across a gap in the kelp. Let someone else swim through. | Blades part near the swimmer and drift back after they pass. |
| Wait for a shower or come back after dark. | The shafts disappear and the water overhead takes on the colour of the sky. |

### How the game shares a dive

The [host](../../server/crew-motion.ts) checks Tove’s kept favours for both loans each time. That lets earlier saves use the equipment without another visit. There is no separate purchase, equipment bag or breath clock. These controls belong to a fictional island game. [Earlier proposal for personal purchases](https://github.com/brylie/mission-island/issues/74)

The [movement model](../../src/diving.ts) keeps the existing surface position and carries a separate distance below it. Zero means the mask is on at the surface. An absent value means ordinary swimming or standing. Changing depth is independent of gaze. The floor limits downward travel and a gentle sideways deflection lets swimmers pass. The loan survives reconnects. A dive ends on input loss, getting out, boarding or rejoining. Close the mask to collect a floating object. A deep swimmer can cross under the skiff. Come up there in open water and the crew slides to a free strip of water alongside, still in reach of **F**. A surface swimmer nudges a bell float aside. That sideways movement fades with depth.

The [coastal school](../../src/simulation/coastal-school.ts) gives each fish a separate depth. The bottom limits its travel, and a startled fish dips towards cover. The school checks how close swimmers and boats are horizontally. Passing beneath the fish can still turn them. Try watching from the side while your partner swims under the school.

### Rehearsal

Choose **Through the kelp** in a playtest to start at the water's edge with both loans. The skiff is moored off the east end of the bed for this rehearsal. Use separate browser profiles. Compare an idle partner at the surface from above and below it. Check the same moment from the opposite direction and at both graphics settings. Have one player move across the other's view, change depth, come alongside and turn back. Record a clip, then try disconnecting deep and rejoining. The returning player should be able to swim back in ordinary view. Repeat with the afternoon light coming from the other side.
