# Swimming and the Driftwood shallows

**Player guide · Playable on Juniper · Last tended 2026-12-20**

Players can wade and surface-swim in everyday clothes, tread water when they stop, and swim back to shore after falling from the skiff. Keep that recovery available to both crew members, including someone reconnecting in deep water.

## Review the surface stroke

The [surface pose](../../src/assets/crew-surface.ts) repeats every 1.6 seconds in the game and Crew study. The spine leans from the hips and the neck counters the lean. The heels turn outward as the knees bend. The ankles point again as the legs close. This affects the picture only. Swimming speed and submerged fin strokes have separate controls. During the pull, the hands sweep out and gather beneath the chin as the heels draw up. During the kick, the hands reach forward and the feet sweep back together. Leave a short glide with the legs trailing. The breath should clear the waterline. On stopping, ease into an upright tread with small hand movements and the face clear of the water. [Surface stroke refinement](https://github.com/brylie/mission-island/issues/107)

Scrub one cycle in the Crew character Workbench in everyday clothes and the starter swimsuit. Look at the shoulders and straps from the front and back through the reach. Then have one player watch from the side at Driftwood Beach while their partner wades in, swims across, turns, stops and comes ashore. Swap roles. Can the observer point out the kick, the breath and the glide at normal speed? Record any sudden change in pose separately from a pulse in the water around the swimmer. [Waterline effects](https://github.com/brylie/mission-island/issues/106) · [Shared playtest record](https://github.com/brylie/mission-island/issues/52)

## A window through the waves

From the village hall take Beach Trail south past the market courtyard to Driftwood Beach. Who sees the silver patch first? Look for an individual fish from the middle umbrella. **V** raises the binoculars. Point at a fish and press **E**. A glimpse counts even if the fish turns away as you reach for the key. One note anywhere in a silver school counts for the whole crew.

Show Tove [the silver page](field-journal.md#the-silver-page) to borrow a mask. Leave your hands free. If you have a buoy or a box, swim ashore and put it down. Go for a swim, then press **V** to put it on. Look with the mouse or arrows. **W** heads where the mask faces, **A** and **D** slide sideways and **S** swims back. Follow the shelves of sand and stone, watching for space between the fronds. **E** records kelp from nearby.

The mask alone keeps you at the surface. Swim out from the middle umbrella to record the kelp without diving. Once either player records it, both masks point you back to Tove. If neither of you has accepted **A forest underwater**, talk to her and choose **Agree to help Tove**. You can record the kelp before agreeing. Then press **E** by Tove to show the field notes and borrow **fins for both players**.

With fins, hold either **Shift** to dive or **Space** to rise. Release both to stay at that depth. Holding both also keeps you level. You can look up while swimming down. **V** swims you up and removes the mask at the surface. Press **Shift** to cancel that ascent or **Esc** to exit immediately.

| Try this | What might the other person see? |
| --- | --- |
| Watch from shore or a skiff. Let a swimmer move through the fish, then pause. | A different part of the school starts to turn. Follow one fish down the slope. |
| Look across a gap in the kelp. Let someone else swim through. | Blades part near the swimmer and drift back after they pass. |
| Wait for a shower or come back after dark. | The shafts disappear and the water overhead takes on the colour of the sky. |

## Two ends of a story

Speak to Tove again once she lends you fins. Try to pick out a little red fork of cloth from the beach. One player can watch where it moves while the other looks down through a mask. You can go together. It will be there tomorrow too.

<details>
<summary>If the crew would like a hint</summary>

Follow the post down. There’s a blue loop by a pair of painted drums. Its partner is gold and floats at the surface.

- Swim close to a loop at its own depth and press **E**. Swim away from it. Backing up lets you watch. The drum clicks as it turns and holds its place if you come closer again. **E** releases the line. You can change your mind, surface or take turns.
- If someone has the other end, try drawing the two loops apart together. Each pull goes further while both lines are working. One swimmer can do the whole job by taking one loop at a time.
- Try the skiff for the upper line. Stop near the gold loop, press **E** and paddle away. Paddle ashore to leave the skiff until the crew have fins. With fins, stop beside clear water and press **E** to slip out when the prompt says “Leave skiff”. **F** also works. Take the mask off to climb back in.
- Tell Tove when you’ve seen the fish fly. Try asking about the paint. **Something else** takes you back to her other stories.

On your next trip, watch which way the red pennants stream. Hold **Shift** as you paddle to raise the school sail. A partner can do the holding while you steer. Try turning around and feeling the difference. With the wind behind you, the sail adds speed. Pointing straight into it, you have just the paddles. The little metal fish turns tail to the same breeze. It can look different when you come back another day.

</details>

### How the game shares a dive

The [host](../../server/crew-motion.ts) checks Tove’s kept favours for both loans each time. That lets earlier saves use the equipment without another visit. There is no separate purchase, equipment bag or breath clock. These controls belong to a fictional island game. [Earlier proposal for personal purchases](https://github.com/brylie/mission-island/issues/74)

The [movement model](../../src/diving.ts) keeps the existing surface position and carries a separate distance below it. Zero means the mask is on at the surface. An absent value means ordinary swimming or standing. Changing depth is independent of gaze. The floor limits downward travel and a gentle sideways deflection lets swimmers pass. The loan survives reconnects. A dive ends on input loss, getting out, boarding or rejoining. Close the mask to collect a floating object. A deep swimmer can cross under the skiff. Come up there in open water and the crew slides to a free strip of water alongside, still in reach of **F**. A surface swimmer nudges a bell float aside. That sideways movement fades with depth.

The [coastal school](../../src/simulation/coastal-school.ts) gives each fish a separate depth. The bottom limits its travel, and a startled fish dips towards cover. The school checks how close swimmers and boats are horizontally. Passing beneath the fish can still turn them. Try watching from the side while your partner swims under the school.

### What lasts

The [wind fish](../../server/windfish.ts) remembers the turns of each drum, who last moved it, whether the skiff helped with that last pull, whether the two lines were worked together and when the fish rose. Boat travel is measured at the centre of the hull. The visible loop follows the rendered starboard stern cleat, using the same fitting coordinates as the boat model. The host gives the crew one lending record, five coins and one point of trust on speaking to Tove. A different favour can still be in progress. This is a shared story with no extra journal boxes.

A held line is temporary. For each new grip the host counts only increases in distance beyond that grip’s farthest point. Moving back and forth along the same stretch pays out once. Blue takes 5.3 island metres and gold 6.8. Once both crew have drawn a little line, each metre counts as 1.45 while both hold on. A full drum releases automatically. Disconnecting releases a hand. If you both started pulling and one person finishes the two drums, Tove remembers that you started together. A host restart keeps saved work and credits and leaves both hands free.

### Rehearsal

Choose **Through the kelp** in a playtest to start at the water's edge with both loans. The skiff is moored off the east end of the bed for this rehearsal. Use separate browser profiles. Compare an idle partner at the surface from above and below it. Check the same moment from the opposite direction and at both graphics settings. Have one player move across the other's view, change depth, come alongside and turn back. Record a clip, then try disconnecting deep and rejoining. The returning player should be able to swim back in ordinary view. Repeat with the afternoon light coming from the other side.
