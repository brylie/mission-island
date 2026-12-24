# Juniper Island · family review

**Playtest guide · Ready for family review · Last tended 2026-12-24**

## Can you see my sail?

On a disposable [playtest host](../../CONTRIBUTING.md#run-a-live-playtest-scenario), try **West track · Kit’s bundle**. One person walks back to the approach. The other tries each loop at Pine Elbow. Which strip can you see first? Swap places before committing to the second turn.

Try **West track · Jo calls at dusk**. Decide together whether to go. Walk a few steps ahead, then let the gap widen. How does Jo’s pace change? Can the other player take over without a word? If you choose patrol, what tells you how it ended? Try **West track · Last steps to shelter** for a short solo turn. [Route clues and optional spoilers](../mechanics/west-track.md).

For a second walk, pin West track directions on both screens. Greet Jo together. While both of you are still by the lantern, have one person try **Wait with Jo**. Send the other to the next sail. Can you tell where to wave and who needs to move? Have the person beside Jo stop walking. When Jo pauses, compare the two hints. Swap jobs at the turn and try again with the sound off.

Try **West track · Last steps to shelter** together with **Crew guide** closed on both screens. Wait at the doorway. How do you know Jo’s safe and the walk is over? Have one player walk away while the other stays with Jo. Take turns trying **E** at the shelter for **See Jo’s print**. Once you both leave, compare **Crew guide → Jo’s print · Westfell** on both screens. Can you tell where the crew tied each strip? Does the same picture stay after another walk?

### Browser check · 17 December 2026

This run used browser tabs on one computer. A family session on separate devices remains open. In `headwaters` the pair cleared the grate before the branch. We tried `west-markers` and `west-call` solo and in pairs, shared a wave and swapped roles at the bends. In live `west-finish` both lamps sat flush and the print showed two walkers. In Workbench we edited the wait and lines, then discarded the draft.

In a separate temporary copy, we set the wait to four dawns, the call to 22:00–23:00 and daylight practice to patrol endings only. We changed Jo’s words and chose **Save to project**. Only `west-track.json` changed. Restarting `west-call` at 22:30 showed the edited line in play.

## Does the ride stay smooth on Low?

Use Safari or another WebKit browser. Note each computer model, OS and browser version, window size, host, connection and game revision. Choose **Options → Graphics → Detail → Low** on both devices. Compare the same stretch of road solo, walking together, far apart and riding in one truck. Swap drivers. Where do you first feel a hitch?

At each stop record both readings under **Graphics** on each screen. Frames per second (fps) count pictures drawn here. World updates received per second count messages from the host. A busy browser can delay both. In development or on a playtest server, press **M** to [mark the view](../iteration-tooling.md#playtest-marks). In a preview build take a device screenshot instead.

**Local ridge check · 18 December 2026.** On one Mac in WebKit at 1040 × 686 on Low (x −95, z 210, yaw 2.87), sharing geometry reduced draw calls from 1,654 to 1,431. Both samples drew 2,135,220 triangles at about 26 fps. We measured no speedup in this view.

## Where did lunch come from?

**Ask the crew for a bowl of green pea soup.** Start by the cottages. Let the first person who spots a pumpkin or reads the market clues lead the trip. Keep the route to yourself for now. If the crew asks for help, open **Crew guide → Farm to table → Pin lunch directions**. Record the first landmark they use to explain the trip back.

- **At the rail**, let one person call Clover. Can their partner find a way to help while she crosses the field? Try a round with sound off. See whether both can tell when the troughs are full.
- **On the road**, ask the carrier to give the basket to the other player. Watch which player gets the directions. Can the pair find both awnings when the counter on High Street is so familiar?
- **At the kitchen**, open the pantry and the menu on different screens. Let the cook take the last peas first. Can the other person tell where they went and take over the meal? After serving, try to find what the crew kept.
- **Before going home**, ask what the crew could take back up the lane. If they find the peelings, follow the return trip into the next planting. Let them choose what to grow next.

A shorter session can start with one of [three checkpoints](../../CONTRIBUTING.md#run-a-live-playtest-scenario). Use `farm-hands` for the yard, `farm-delivery` for a trip with the ingredients ready, or `market-lunch` for cooking alone. Use a disposable host. Changing checkpoints resets the island.

## Meet me by the mirror

1. Start **Juniper · First morning at home** at the cottages with one or two people. For two, open the same game in two browser profiles. Press **O → Open wardrobe**. Try **Poet** and **Sunbeam**, then make a change of your own. Turn, walk, save a favourite and **Apply**. Can you tell who is walking away from the back?
2. Make something for each other. In [Workbench → Crew character](../workbench.md#make-a-wearable-pair-of-glasses), try a pair of frames on the other person’s face shape. **Save glasses** and **Open design** in the wardrobe’s Glasses tab. One of you can wear the design while the other tries a different finish. Anyone can change back.
3. Try **Make a wrap** in the [same studio](../workbench.md#draw-a-wrap-for-your-partner). Draw a picture your partner will recognize across the street. Save the wrap. At home, use **Wrap → Open wrap → Apply**. Save a favourite, take the wrap off and try the favourite again.
4. Walk east to the clothing counter at the market. **E** opens it. Try a piece, turn around and take a look. Buying spends shared coins for **one** person. **Wear now** puts it on. Try stepping out from the awning. Which outfit changes most in a shower?

**Short route on a disposable playtest host.** Choose **O → Live playtest → Market · Try on work clothes**, set the crew size and start the checkpoint. This restarts the practice island for everyone with 24 shared coins. The family preview keeps play in memory. Reloading a tab rejoins it. Restarting a checkpoint or stopping its host resets progress. To continue on another day use a [regular named save](../player-guide.md) on your own host. A favourite stays local to the same browser, address and crew slot.

**Automated check, 15 December.** In two separate Chromium contexts one player bought the slicker and one bought the apron. Both saw 21 coins left. The second player changed to a windblown bob. Both refreshed. The array of players came back in a different order. Checking the actual slot IDs in both views showed the two correct outfits, hair, heights and shared balance. A 390 × 740 viewport fit the wardrobe without sideways scrolling. The [wardrobe tests](../../test/game-wardrobe.test.mjs) also check a reload on a day when the piece is off the rail, ownership, a simultaneous attempt to spend the last two coins and a design imported from a file. Whether it feels like you is for the players to decide.

In a later run the first player wore an original tree on tartan. The second chose the sailboat. The two designs remained distinct through purchases and a rejoin. Short samples over 60 animation callbacks each at the rainy market gave about 44 frames/s on High and 60 on Low with the other profile still open. These are local foreground measurements. In the learner pickup the shorter player drove and the taller player rode along. A low eye line in the first run led to a seated pose adjustment, checked through the windscreens in both vehicle studies.

## Which flowers did you see?

Try **Pinewoods · The day after** on a development playtest host. Stand either side of the snapped branch and compare what **E** offers. Have one player move it. Visit the loft after 18:00 and rest together. Come back in sunshine after 08:00. From the loft walk out towards the cottages, turn inland past the garden, pass the group of stones on the right, then look uphill before the track. Can you remember which side to look at? Stand a few paces back. Use **V** and look down to the centre of a flower. What if your partner comes closer?

**Automated check, 15 December.** In two separate Chromium contexts on the eight-minute clock, the two sides offered gold cups and rose bells. One player moved the wood to the rose side and the other saw the branch swing and heard it settle. Both used the home shortcut, walked to different loft bunks, slept, then walked from the loft back to Pinewoods. At dusk, yellow wildflowers at the edge had drawn more attention than the original buds. Check both approaches now that the rose tips stand higher. The next morning the rose bells were open. The butterfly landed and opened its wings in the first player’s binocular view. Shortly after nine the second player used “Move shelter to the gold cups”. The branch moved across that view, the flower stayed open and the butterfly returned to it. Holding Shift and sweeping past the flowers can land in the grass. Short, gentle taps work better. Under concurrent test load, a 60-frame sample with both clients connected gave 43–47 fps on high and about 60 on low at 1250 × 810. These are brief foreground frame samples. Human findability, screen reader and sustained device performance checks are still open.

**Coming home through the fields.** Compare both views of the gap behind the cottages in sun and rain. Aim the camera through a tree on the return to Pinewoods and look back at the warm windows after sunset. Plants should move in the same gusts as you pass and leave both approaches open. In a repeat after the landscape changes, both Chromium clients reached separate bunks, walked back and changed the shelter again. The same 60-frame sample with the tests running measured 44 fps on High and 60 on Low. A first automated walk overshot a turn and stopped beside a wall. Pausing for the player to come to rest between turns let the same keyboard route through.

Look again from both sides of the brush. Keep the taller meadow clumps clear of the recovering bed so a friend can see which flowers drew a visitor. At 5 metres through binoculars the shoots should meet the soil. On the final pass the butterfly settled on the same flower after the other player moved the brush. We sampled 47 fps on High and 60 on Low.

## Something happened while we were out

For a short walk on the working branch, start **Juniper · The silver page**. Step back to the pavement and stand either side of the path in front of Hall. One person can follow a bird from the roof. The other can keep the desk in view. **V** raises the binoculars. Use WASD to aim a little above the brass bell, then release the keys. Can you tell what moved in the room? Who noticed first? Talk to Tove after a visit. If nothing happens, try an ordinary trip elsewhere and wander back. [The returns desk](../returns-desk.md) is not in the first three frozen previews.

In a 15 December two-profile Chromium run on the 60-minute clock the first lens picked up **Jay** at 4 m. The second player saw Tove turn. Pressing E gave both a single sighting at Seabrook, and a conversation gave the crew a different kind of memory. A 60-frame sample with the first player on high detail in the lenses and the second on the street averaged 53 fps on this setup. This short warm sample excludes startup and recording. The same setup also produced an outing where the jay took over a minute to come in.

A fresh solo run on the eight-minute clock stayed near the cottages until Tove witnessed the visit, then walked east to the Hall using ordinary controls. Tove mentioned the white eyebrow and the ribbon. The field journal still had no jay entry. That check used the host state to decide when to leave home. A family can simply ask Tove when passing.

## What did we build it with?

Try **Ferry · A stone from home** with two seats. Leave the tally open on one screen. At the pallet on the other, fit one part. Can the person at the board tell what changed? Fit the other part. Fund the first stage together. Check the cross braces on the ticket window and look low on the wall for a trace of both choices. After the last stage, turn towards the water and try calling Kestrel home together.

**Automated check, 15 December 2026.** On the hour-long clock we ran two independent Chromium profiles. With one crew member watching the board, the other fitted stone and timber. Both parts reached the open tally. The board reader gave the remaining coins in three instalments, bringing down the cross braces. We then walked from the pallet right to the shutter. A camera buffer used to collapse the view at that last step. The new check holds at the position where the player actually stopped.

In separate checkpoints we boarded the flatbed and drove towards the restored ramp, then stood by the first bell looking out at Kestrel. In 60-frame samples by the bells on this Mac, the two clients averaged 60.58 and 60.20 animation callbacks per second on the first run, then 42.04 and 60.21 on the repeat. Chromium logged 12 WebGL program warnings per context after fitting the first stone in that repeat. Both players kept their views and completed the repair. The cause still needs isolating. Those samples don’t measure the whole trip or performance on another device. Listen near the end of the pier for a creak between the waves. The browser check picked up two distinct fender sounds in a half-minute of game audio. Try a family comparison with a person on the ramp and another out in the skiff.

## Two different viewpoints

In [Bark and bough](../bark-and-bough.md), try using only your partner’s description of a sound to decide which direction to look. Then swap. Can you pick out the beak hitting the wood and the jay calling without a marker? In the working tree the two **Westfell** shoulder presets make this easy to repeat.

On 15 December two automated Chromium players used the daylight Juniper checkpoint, jumped to opposite shoulders, raised the glasses, aimed at the moving birds and recorded each from about 7 m. Both journals gained both kinds. The clients held about 60 fps in the first run and 47–49 fps during paired canvas and sound recordings. A repeat with a concurrent coverage run measured 43 fps. The same taps were louder on the trunk side. These are local results with a shared GPU. The visit used test jumps, not the journey from home.

## Start at the cottages

For a fresh, save-free family test, use a separate loopback port and the normal hour-long day.

```sh
MISSION_ISLAND_CHECKPOINT=summer MISSION_ISLAND_DAY_MINUTES=60 MISSION_ISLAND_CREW_SIZE=2 MISSION_ISLAND_SAVE=off ./node_modules/.bin/vite --mode playtest --host 127.0.0.1 --port 5331 --strictPort
```

Open [the morning game](http://127.0.0.1:5331/) in a separate browser profile for each person. To play alone, keep only one profile connected and choose **O → Live playtest → Crew → Solo → Start checkpoint**. The first morning has the ordinary start, with trial names and a clock that waits for the crew. A new checkpoint replaces this outing for both people. Choose **Juniper · First morning at home** to start again.

* **Try the ordinary start first.** Each open a chest with **E**. Walk together to the fishing dock behind the trucks or look for the market across from the clock hall after 07:30. Which person makes the first discovery? Does the other spot a way to help?
* **An animal close up.** Under **O → Playtest events → Go to** choose **Westfell edge** and press **Go there** on each screen. Before moving, watch the gap between the birches uphill. Press **V**, then use **W** to lift your view through the grass and **A** to pan a little left, towards 310° northwest. A roe deer often browses here. Try again in daylight for a clearer view of its coat. At **Juniper Hollow · feeding ground**, look low behind the fallen wood. Compare what you can see when one person moves.
* **A duet.** If the crew wants to try the ending first, choose **Two Left Boots · One handle each** and start. Try **E** at one handle, listen, then let the other player respond. For the story that gets you there, try **Two Left Boots · Music for market day**.

## Eight minutes with no job

With dependencies installed, start this separate local playtest. It keeps no campaign save.

```sh
MISSION_ISLAND_CHECKPOINT=schoolyard MISSION_ISLAND_CREW_SIZE=2 MISSION_ISLAND_SAVE=off ./node_modules/.bin/vite --mode playtest --host 127.0.0.1 --port 5330 --strictPort
```

Open [the yard](http://127.0.0.1:5330/) in a separate browser profile for each person on the same machine. To play alone, keep only one profile connected and use **O → Live playtest → Crew → Solo → Start checkpoint**. Starting or restarting replaces the test session for both players.

1. With **E** take the basketball. Throw with **E**, **G** or the left button. Face your friend and tap. Give them a chance to send it back. Face the hoop and release near the middle mark. Try a deliberate miss off the board. Can your partner catch the rebound? Try a dunk one step from the rim. Stay there facing the hoop, with your friend about three metres behind. Jump when they tap to pass. Do both of you see the alley-oop and the same points?
2. Either chase the ball or wait for it to stop and press **E** away from it to return the set. Invent a rule. The other player gets to change it. For [another pitch](../mechanics/afternoon-yard.md), use **O → Playtest events → Go to** on each screen. Try **Ferry Green bocce**, **Mill horseshoes** or **Driftwood volleyball**. At the west end of the lane, can both of you see the throwing hand and follow the pallino with the default camera? Have one person hold Blue while Coral rolls. Both should see the result.
3. Pick **Lantern Water · Rose Moon** in **Live playtest** and start together. Make a gesture in the game to hear the pond. Wait for one player to hear something the other hasn't noticed. Turn to follow it, go for a swim, or find the room with the lights on. Try **New moon** at the same landing.
4. After the outing, can each person tell a story about something the other noticed or did that changed what happened?

Automated play used two isolated Chromium profiles with the game’s controls. The first shot passed through, a second went in off the board, a hard throw missed, and a tap with the mouse came back with **G**. On the other grounds a shoe rang the peg, a lob crossed the net and a bowl displaced the pallino. These checks leave ease of aiming, turn taking, unprompted moments of delight and conversational space for a human review.

## The silver page

Start a separate, temporary game from the project directory with dependencies installed.

```sh
MISSION_ISLAND_CHECKPOINT=juniper MISSION_ISLAND_CREW_SIZE=2 ./node_modules/.bin/vite --mode playtest --host 127.0.0.1 --port 5329 --strictPort
```

Open the local address in two browser profiles. The clock waits for both. With one profile, choose **O → Live playtest → Crew → Solo → Start checkpoint**. Wait for the player to reconnect. Use **Restart checkpoint** in that same panel for a fresh morning. A checkpoint replaces the test session for the whole crew. The normal island save is separate.

1. Try **E** on the pavement under the clock. Ask Tove about her missing page. Let the other player decide where to look.
2. Walk south from the market along Beach Trail. Try standing in the shallows in line with the middle umbrella. Watch for silver and try **E**. **V** raises or lowers binoculars. Under **O → Playtest events**, **Go to** can skip a walk during a review.
3. Return with the note. On a second trip let one person swim with the borrowed mask (**V**, then **E**) and the other watch the surface. Alone, try swimming into the shoal, backing up to standing depth and waiting a moment. Watch the fish find one another. Only the kelp note matters for the second trip.
4. Either person can turn in the notes. Walk north between the hall and the tea room to Ferry Green. Buy something at the samples and visit your cottage's back garden. Who chooses the tune?
5. Look for an envelope to the right of Tove's door. Can you hand off the post without meeting? For a longer outing follow the fire road to the west track. Listen downstream of the ford. **O → Respawn at home** is the quick route back.

## What to notice

Who leads at each stop? Was there an unplanned discovery or a stretch without anything to do? Could both players tell what their partner had changed? Did anyone lose the fish, get stuck on the route or need to read a lot to progress?

## Automated observations, 14 December 2026

These are development checks. A family has yet to review the route.

In the earlier behaviour-note build, two independent Chromium contexts reached Tove from opposite sides, one accepted and the other recorded the shoal, mask view and regrouping. The crew bank reached nine coins after the two hand-ins. The first run exposed an unintended extinguisher pickup beside the librarian. After changing proximity selection, both could talk on the first press. Walking left took and returned the extinguisher. Walking right picked up the weather book. A separate run spent nine coins at Kit's stall, returned to Blue's garden and triggered the piano. Test shortcuts skipped longer walks.

A sample of 60 browser frames per stop on this machine with two pages open at 1250 × 810 and Chromium Metal gave 48.47 fps at Alder ford and 26.66 in overview from there, 46.49 at Ferry Green and 55.22 behind the mask. High was selected for the observer at the ford. The other page used Automatic. These short measurements show the relative cost of overview and are not minimum frame rates. Follow view and binoculars both reached the sky at the top of a mouse sweep, without showing the body or ground.

Two rapid checks after the first snapshot addressed the obscured librarian and a misleading wardrobe choice. The `lagoon` top is a swimsuit and overrides trousers. Tove now wears a cardigan and Kit a work jacket. At a wide viewport conversations sit beside the speakers. Overhead, only regional and active destinations retain labels, with crew positions kept. Check the shoal's pale shoulder from shore as well as through the mask.

For a lighting comparison, use **High** and **Low** under **Options**. On High, the perspective camera centres the sun's shadow map on 64 m of nearby ground. At the 1536-pixel setting each texel spans about 4 cm in the light's plane. Island overview and Saltwind retain scene bounds. Inspect the eaves and road surface near the clock in daylight, after rain and in the evening.

### A longer, quieter outing

In playtest, use the Westfell glade shortcut to start on the edge of a clearing. In the regular game, explore on foot beyond the west track. Stay still and scan just above the grass through **V**. On a fresh morning the shortcut faces roughly 310°. Look for ears moving through the stems. Press **E** for a first sighting. Ask the other player to approach while the observer watches. Can they work out where the animal went by looking at the ground? At dusk look up as well.

Two Chromium pages on High at 1250 × 810 saw the same grazing deer through **V**, recorded one observation with **E** and saw it run when the second player advanced. The observer averaged 60.13 fps across 60 browser frames. A test instrument read the aim angles for steering. The actual controls were keyboard and mouse. A separate simulation followed the deer beyond 105 m, while a pose check sampled 150 locations per clip on Westfell slopes. Planted feet landed within 4 mm of the sampled terrain and the feeding muzzle stayed about 3–9 cm above the grass bed. These tests cover a sample of the terrain, not every possible pose or light.

### Two views of a clearing

From the Juniper Hollow feeding ground, take a few steps sideways if a trunk hides the hares. Can one person describe a movement the other hasn’t noticed? When the binoculars offer a record, use **E** to enter it. With the subject still in view, try **Enter** to point it out and **X** to clear. The mark stays at the spot. A living animal can slip away from it.

In two local Chromium profiles on High, the trunk blocked the note on the first approach. From about two metres to the left the observer could see the sheltering hare behind a second hare. The fox trotted across the view. Both players finished with the same three ordinary records for the roe deer, hare and fox. Sixty-frame samples on the observing client gave 59.97 fps in Westfell and 59.98 in the Hollow. This automated run used playtest travel and a read-only instrument to guide the binocular keys. A second check ranged a grazing deer 17 m away. When the observer pressed **Enter**, the partner received a mark at its exact horizontal position, (−789, 416). The heavier woodland layers still need a repeat.

### Start together at the cottages

Walk up the path between the two homes and look left for a hanging boat between twin beds. Take one line each with **E**. Try a big pull, then smaller ones. Can either player show the other how to steady it? Let go with **E** and trade places. Can someone manage both ends if the other goes inside? On the next visit, check the two flags.

In two local Chromium contexts on High the crew walked up from their own chests, took opposite ends, swapped after the first catch, raised the boat, lit the five windows and changed the bow flag. An earlier approach put a tree and a roof between the camera and the last catch. Moving the shelter farther up the path and composing the view while the rope is in hand kept both players visible. On the second run Blue averaged 54.5 fps across 60 browser frames. Moving the mouse gives free look back. Host tests separately covered a disconnected player, a solo catch, restoring a save and a night in the two berths.

For the return trip, choose **The Weather Boat · A little passenger** (`loft`) in the live menu. Walk to the middle between the lines, then press **E**. Try giving directions to a partner who can see the other bead better. Walk to the quilt together. On the local high quality run the players walked up independently, took opposite ends, reached three catches with both hands recorded and found the passenger resting on the amber bed. Blue's client averaged 55.5 frames per second over 60 animation frames at 1250 by 810 with both browsers running. This was scripted input on one machine. It doesn't establish how quickly a new family will read the cues.

### A shared lead from home

For a fresh campaign use a different local port with no playtest mode. This rehearsal keeps progress only until the host stops.

```sh
MISSION_ISLAND_DAY_MINUTES=15 MISSION_ISLAND_SAVE=off ./node_modules/.bin/vite --host 127.0.0.1 --port 5325 --strictPort
```

Open two browser profiles for a pair. The ordinary summer day lasts an hour. This rehearsal uses a quarter hour so the crew can try returning tomorrow. Ask one player to read the note at the cottages and the other to find the writer. Try asking about the little boat. Can the navigator guide the driver, without looking up a route? Follow the water. Give the other player a chance to suggest how to help. Go back to hear what the neighbour remembers.

Afterwards, what did your friend notice or do that changed the ending? Is there something you want to show them tomorrow?

**Scripted comparison.** Two Chromium contexts at 1250 × 810 took tools from the two cottages, walked through the depot and heard the story on the fishing dock. The second player took the lead there. Each chose a personal reminder. Both got into the yellow flatbed on **F**. A driver steered with **WASD** and braked with **Space** using the road centreline as a reference. The 640 m from the depot to Alder Ford took about 78 seconds with both seats occupied. This checks inputs, junctions and reachability. It cannot tell us whether the directions alone work for a family.

The first player brought fallen wood and launched from the far bank. The second found the hull, waited by the dock and caught it under way with **E**. Both could read the account of the repair and catch in the crew guide. A separate host run tried a sail, driving a swimmer across the course, waiting for the hull, disconnecting, saving and returning. The letter can wait while the crew go elsewhere.

On a second scripted route in rain the deck player caught the moving boat, used the ordinary **Options** return to the cottage, walked down to Mara, then went with the other player to the loft. Both rested to evening, then through the night. One found Kit at the blue porch before the workshop opened. Both received the same nine-coin balance. The east walk and Cottage Row were visited by different players before the final stamp at the hall. The new balance was 15 coins. A second press there started a conversation with Tove. The host retained one completed round. At the hall the client averaged 58.5 fps across 60 browser frames. These runs used the home return for the westbound crew’s trip back from the pool. They did not measure the return drive.

For a short replay, start the **Penny Post · A print for the crew** checkpoint (`shipyard`). This crew mended a sail. Speak to Kit, then try **Options → Respawn at home** and open the chest. Is the picture still readable below the window? After you file the special round, Kit can recall the drawing on the back of the ticket through **Ask about Penny**. Ordinary topics now come first.

## A welcome across the bay

The two **Ferry** checkpoints are independent snapshots. They can also be started in a new test session using the command above with `ferry-charter` or `ferry-bells` and an unused port. These examples skip ahead. During a campaign the neighbours you help and the orders you finish all count towards the [charter](../mechanics/ferry-terminal.md).

1. Try **A stone from home**. Read the charter beside the striped barrier. With no board orders completed, who has signed for you? One player uses **E** on the yard pallet with a stone and a board. Have the other player leave the tally open. Watch the order fall from two crates to one, then disappear. Check that the other player sees two different parts. Switch jobs at the board and decide together where your next load will come from.
2. Start **Three bells home**. One player stands at the end of the ramp. The other starts by the fishing dock. Use **F** and paddle with **WASD**. Choose a shape on the last plank and press **E**. Can one person describe the shape and the other find and ring it? Get close, then call a different shape. After three rings look out to sea.
3. Swap or both go out. Try a different order. The player on the ramp can also swim out, with no expiry on the call. Try circling a single bell. Can you tell that you still need the other two? When you return home, walk behind the cottages into the Weather Boat loft and listen. Who remembers the first order? Did either of you see something the other missed?

Two automated browser profiles in a save-free live playtest used the ramp and skiff controls. The shore player made three calls. The skiff passed Kite, Star and Sun. Both clients received the same three notes with both players credited. After the answer, 60-frame samples yielded 60.2 and 57.9 fps at 1250 × 810 in a repeat run. The tally reader kept Close focused while two incoming contributions changed the parts count, then committed five coins from the board. The other screen showed the same 22 remaining. The skiff faced back towards town after Sun, so the best view of the flags was from the ramp. Host tests separately cover playing without a caller, rejoining in a bell circle, a later tune, both paddlers, and retaining the first song. Family feedback remains open.

## Two Left Boots

To hear the result first, try **Two Left Boots · One handle each** (`encore`). Both players start at the market. Try **E** at the red crank, then the blue while the first part plays. Turn sound off in Options. Can you tell which part is playing by watching the little wooden birds?

On an ordinary morning, look for Ines outside the coral house across the square or at Seabrook Market. She leaves for work at 07:30. Have one player talk to her about Nell. That opens the search for both players. Can the other player find **Crew guide → Follow the music**? For a shorter test, start the **Two Left Boots** checkpoint (`goldfinch`).

1. Who wants to drive? Head up Fire Road in the red pickup. Let the passenger watch for the scarf and listen for a tune. At a stop, step out with **F**. Try **E** by the back of the cab on the driver’s side for a whistle. The passenger can try the other side for a throw bag. **G** sounds the whistle or charges a throw. If you miss, walk over, take the bag with **E** and try again. Or skip the gear and follow the pages.
2. Let one person start pulling with **E**, then walk toward the boards. Can the other person tell which wheel needs help? Try walking sideways or swapping ropes. Compare the tracks. Release movement keys while the other person catches up. **E** lets go. Even after someone finds Nell, the guide still says where to find her.
3. Return to Ines. Listen to what she remembers. Ask about her favorite tune. Spend a night at the loft, then find two cranks by the market boxes. Play the red and blue parts at the same time, or let one start ahead.
4. Each tell a story about something the other person noticed or did. What changed? What would you like to try next time?

**Automated route.** Two Chromium contexts at 1250 × 810 started a fresh 15-minute day, opened their cottage chests and walked east to the market. They heard Ines separately and drove roughly 200 m in the pickup on the road, including a turn in town. Only the driver earned 10 XP. A whistle near the scarf drew a caption and three audible notes on both screens. On a first run a throw missed. The second player picked the bag up, moved sideways, tried again and doubled the lines. On a repeat run the pair went around opposite roots. The second camera averaged 60 fps over 60 frames after the pull. The last few metres of the approach and the sideways corrections are sensitive to a walker's bearing.

Both players used **Options → Respawn at home** after the pull, walked to Ines and later returned home the same way to sleep at the loft. Two conversations credited seven coins and one trust gain in all. Both heard the same names for the throw and shared pull. The following morning both pressed **E** on opposite sides of the organ. The high and low parts began on the same host tick. This checked an ordinary outward trip and the return invitation. It did not test a downhill drive or whether a family could find the way without knowing the route.

## A familiar face

Use **Penny Post · A print for the crew** with two people. Let the player on the left ask Kit about the crossing. Look where Kit looks, watch the hand with the ink and press **What did you make?** Trade who speaks. Walk on a painted line side by side, come to a stop on the sloping walk by the mill and try a swim. Do the two members of the crew still feel like the same people when they turn away?

In **Two Left Boots · One handle each**, walk forward against the footboard and press **E** on each side. Look from an angle. Does each hand follow a different knob? Step away while it’s turning. When the tune finishes, change places. Compare that with hauling the same instrument up the muddy track on the previous outing. Can you tell from your companion’s posture when they’ve taken the strain?

Two automated Chromium profiles followed the cottage walk and turns to the market on a fresh game. On straight segments near 8 m/s the median change in leg swing per frame fell from 0.20 to 0.021 radians across two runs after smoothing. Frame times varied between the recordings. At the instrument both clients showed the duet caption, Nell faced the same players from both cameras, and each control returned after the tune. This is a visual and input check. Whether the characters feel natural still needs a family’s judgment.

## Through the grass

Start together at **Meeting room** in a night checkpoint. Walk backwards from the doors all the way to the road. One person can stay there to watch the other return. Then swap. Can you follow the narrow dark line without instructions? Does it feel like walking through a pool of light? Try High, then Low, and repeat in daylight. At **Juniper Hollow · feeding ground**, look behind the old willow with binoculars. Sidestep to separate the ears of the animal from the fronds. Let the other person tell you what they can see.

**Foreground pass, 2026-12-15.** Two local Chromium profiles, 1250 × 810 each, using the playtest stops and real movement keys. Both reached the road, returned to the lit entrance and repeated the route in daylight. During a High → Low → High change the visible grass range switched from 16.5 to 9.25 to 16.5 metres. The driver reported no WebGL errors. The approach still passes close to a leafy branch at camera height.

An eastward pass from the Hollow covered 56 m of camera travel at 55 fps with a 22 ms 95th-percentile frame. At Westfell a 56 m walk averaged 56 fps on High and 60 on Low. There the 95th percentiles were 22 and 20 ms, and the slowest frames were 58 and 25 ms. A separate westbound attempt from the Hollow reached an obstruction after 3.5 m and included a 149 ms hitch. The distant Cairn view in rain averaged 44 fps on High. These short samples cover one machine. They include streaming and movement and exclude the initial world load. Watch for hitches and check performance on older devices.

## An evening at the counting desk

On the working branch, start **Lantern Water · Rose Moon**, go west from the pond or use **Playtest events → Go to → Meeting room**. Look for a moving figure beyond the amber patch on the road. Stop by the two pads on the bench. Can one person describe how the next sound will start while the other steps into the yard? Come back at midday for a different room. [An evening habit](../mechanics/summer-day.md#when-the-doors-glow) explains the timing.

**15 December 2026 · Automated Chromium pair, local playtest.** Walked both profiles from the yard through the same doors, one near the left pad and one farther back. Reviewed both Web Audio outputs from the yard and through the next passage inside. The new plucks had a clearer edge at similar average level and the low call across the water still came through. In this short two-camera sample the profiles reported roughly 52 and 60 fps. The first moving take caught a wrist swivel accumulating between frames. The revised grip test covers both tunes including the long pauses and restart. A second pair of profiles checked the raised floor. One player watched as the other jumped from 11.88 m onto the red pad at 12.452 m, then returned to 11.88 m. The final step down was checked by position in island view. Both pads and the bare seat also passed in the movement test. In a separate Workbench run with **Listen here**, moving the paused clock from 0.01 to 0.54 seconds started no note. On resuming, the first pluck began at 0.57. The earlier three review snapshots predate this change. A family listen is still open.

## From the bell to the mill

Look northwest from the bell at Ferry Green. Which shoulder is under the tower? Try to keep the nearest saddle in sight as you leave by the school lawn. Compare the road approach, the shadows as the sun drops and the flight back. At Lantern Water, let one player swim away from the boards while the other walks inside the mill. Look across the water from both positions after it rains. Try turning the camera before leaving the boards.

**Landscape pass, 2026-12-15.** In two local Chromium profiles at 1250 × 810 with real playtest controls, **Juniper · The silver page** put one player on the landing and the other outside the mill via **Go to**. In the first recording the boards hid the swimmer on departure. The new camera came up over the boards and kept the swimmer visible on the way out and back. The two sides of the pond still have very different costs. At the landing in rain, the first High view averaged 44 fps with 5.36 million active triangles. Culling distant shrubs separately from canopy reduced that to 4.98 million at 47 fps, about 2,010 draws. Facing down the basin from the water gave 57 fps on High and 60 on Low. Low used 534 draws there. These brief local comparisons include the other open browser and use different weather instants. They give no guarantee for a particular GPU.

After warming the organ and changing the vehicle lamp only on transitions, a repeat of the 3.47 m walk into cover had a worst frame of 61 ms, then 24 ms on a second pass. Walking 56 m east from the Hollow averaged 55 fps with a 21 ms 95th-percentile frame. At Westfell over 56 m, High averaged 58 fps (21 ms) and Low 60 (20 ms). Both seats were connected. This follow-up preceded the village corner correction and closer sampling of the stain on broad shore stones.

The first shelter comparison was misleading. Hiding every weather ribbon still left the old player-centred particle shower inside the mill. With the duplicate removed the player could see dry bunting in the room at full rain. When trying another shelter, look up under its gable as well as straight through its doors.

## Two bells on the way to plant carrots

From a new **First morning at home**, take the tools and put them away with **1**. Walk between the cottages and follow Juniper trail north to Highwood fire road. Turn left, then right at the pumpkin onto Island Farm lane. Walk west behind the packing bench to the sheep meadow. Stop on the lane side of the two short rails, one person at each coloured post. With hands free, ring the green bell with **E** and listen from the other end. Try the yellow bell, then release the flock with **E** at the same post. Walk in through the gap. Return from the farm plots a few minutes later. Which patch grew while you were away? Where did Pip go when Mallow answered?

**Earlier trials before the move.** The next four paragraphs describe the old meadow near the beach. The **Dunes** end is now **Rowan**. Use the directions above to repeat the trial on the forest road.

**Scripted walk, 15 December 2026.** Two local 1250 × 810 Chromium profiles opened the two chests on a 60-minute day, walked past the trucks and round the bend to the lane, used both bells in turn, released the flock and walked into the field. No checkpoint jump en route. Both players saw the group respond. Three short frame samples were 60.20, 60.09 and 60.22 fps on this Mac, with one window explicitly switched to High. These short intervals say little about slow hardware.

The first run revealed a skipped peal on the other player’s screen when a call was timestamped at a tick it had already displayed. After the fix the two separate game output recordings contained both bell pitches (474 and 630 Hz), a lower bleat and a higher reply. The Workbench's [Two bells meadow](../two-bells-meadow.md) reproduced the response with **Farm plots** selected, then a different trace when changed to **Dunes**. Heavy rain paused feeding. On the flat field an offline check of skinned vertices across 150 poses each of walking, watching and grazing found at most 0.26 mm vertical error at planted hooves in the unscaled rig. This does not measure sideways sliding.

A separate host sweep kept the three sheep in fair daylight for 35,999 grazing updates at summer speed and 4,799 at the quick setting. With six fixed points in and beside the meadow and three changes of side, the median serialized pasture was 650 and 648 bytes respectively. It peaked at 676 bytes. These figures exclude the rest of the snapshot, compression and transport. In the summer run 95% of the updates took at most 0.006 ms in isolation, the longest 7.864 ms. Actual weather and a rest can change that path. [Tests](../../test/pasture.test.mjs) also check joining, a disk save, duplicate calls, recovered grass and the walking surface. A fresh family and a second physical computer remain to try it.

We repeated the two-bell trial with both game clients muted. The Rose Moon checkpoint put the pair at the pond after 20:00. We used **Go to → Library steps**, then walked west to the two posts. Each player’s visible status line named the farm, then the dunes, and said the flock was resting. Releasing the preference read “Both sides open” to both players. The action below stayed available. **Field** in Workbench now shows both bells, the cropped strip and all three animals at 0, 11 and 35 seconds. Switching to a name closes in on that animal.

A loaded truck on a former patch of empty ground could jump on first load. Parking at five positions overlapping the new scenery and replaying two seconds of physics found no remaining launch after migration. Automated checks also cover the load, driver, pedestrian and a second load.

## Where the stream lands

Try [the spring above the old mill](../spring-above-the-mill.md). Look uphill behind the red meeting house. Split up at the two wheels. Can one person describe what changed at the other end? Give it room while you swim or walk the circle together, then look back from uphill. What did your partner notice first?

For a quick repeat on a disposable two-player session, use **Go to → Old Mill · spring** and **Old Mill · lower slide**. At the fresh wheels, press **E** above, below, then above again. Both move off. Try **V** at **Old Mill · pine bank** looking northwest and **Old Mill · above the spring** looking south. In a dry morning run the short clock gives new growth in about half a minute. Allow a few minutes on a summer day. A visit can take longer. Rain or a nearby crew can change the result.

Two automated Chromium profiles started at the cottages with an eight-minute day and used these shortcuts. They saw Mill, a short spill, then Pine. One player used high detail, the other default. In the first lens test grass hid most of the bird from below. After tapering the grass, both could see it pick up a tuft, at four and six metres. One **E** recorded it for both. Both received the same lining time 36.1 seconds after the last turn. The high-detail window averaged 44 fps over a short 60-frame sample with both profiles running locally. This measures a single approach and excludes cold loading. See [the open warning](findings.md#2026-12-15--two-bells--program-warning-on-a-cold-jump). The drive from home, a second device and an unprompted family visit remain to try.

A second run held the pair still for six seconds by the spill, then changed the channel. The game’s own stereo output carries a high patter, two different wheel knocks and a lower bubbling sound at the foot of the joined channel. The old sound had a repeating paper-like rustle. Both players then pressed **E** on the same bird in the same visit. Both kept the name, bearing and distance on screen with one shared record and no false miss message.

### Coming home by the windows · 15 December 2026

Try **Juniper · First morning at home** with two seats. Ask someone to find the other front door by its picture. Open each chest and walk along the tiles to the cupboard on the other side of the door. Can each of you find the passage to the loft from the [little painted boat](../walking-home.md)? Face down the garden, turn left where the stones bend and take a line each. Try going to bed from the footboard another time. Compare the same walk at night. Which details lead you home?

Two local Chromium profiles played this from the ordinary 06:00 start on a save-free development host with a 60-minute day. They opened both wardrobes with **E**, walked round the back, turned to look at the water, and took the bow and stern in succession without a jump to the loft. A first pass put the camera behind birch leaves and selected a rest vote beside the second rope. The repeat at the same stern position (−52.42, 8.17) offered the line and both players held it. In **Two Left Boots** the same pair played the two parts at the market. The shared caption read *Goldfinch · Low and high together*. No human or LAN trial is implied.

As a rough local check over 60 animation callbacks each, the high setting gave 57 frames/s solo at home and 50 with the second profile open. At the organ it gave 47, with the low profile at 60 when brought forward in turn. These short foreground samples include browser scheduling. In a separate dawn run, both checked the fourth light on the character mesh, from porch to flatbed beam. The passenger kept the beam after the driver stepped out. Two further runs split the crew. When the driver passed x = 6 m heading east, Amber’s observer had the porch lamp back while the driver still had the beam. In the next run the second player used **Go to → Library steps**, walked to the pickup, and took the flashlight with **E**. Their shirt received the flashlight and the shirt on the first screen kept the porch light. Turning on a flashlight beside a moving lorry remains a separate check.

## Two stops after the tune

On the working branch, start **Two Left Boots · One handle each**. Play the cranks together. When the tune ends, one player steps towards the two hanging jerseys. The other walks towards the striped produce stall. Try E at each. Buy a Beacon Jersey and take Ines’s order. Check that one coin leaves the shared bank and only the buyer owns the shirt. If you see the seed prompt after taking the order, step towards Ines under the striped canopy to talk. Try the other part on a fresh visit.

From the organ, look up at the market. You should see through the serving opening to the scales, with no board across them. The distant beach name should stay behind the building. Look from both ends of the organ. See [the street study](../walking-home.md#find-the-market-by-its-sleeves) for a rainy or after-dark comparison.

## Two ways to the sea

On the working branch choose **Two Left Boots · One handle each**. Play the tune, then let one player slip behind the red crank. The other can look through the gap from the blue side. Follow the flowers between the walls until both players see a flag. Walk through the stones, then try separating. One person can stay on the sand and describe the tide pool while the other follows the paved route or the flag back to the cranks.

Check High and Low at the two bends. The second player should still see where the path leads with a shorter grass range. Listen for leaves on both sides. Take an extra few steps onto the sand beyond the arrival notice.

**Development run · 15 December 2026.** In two separate Chromium pages at 1250 × 810, the crew played both parts and walked out in turn. Both saw the discovery at Shellglass. One walked back up the path and played low again while the other stayed behind. Sampling 60 animation frames per page at the dune gave 45 fps on High and 60 on Low. At the end, looking across the organ and from the shore respectively, the samples gave 44 and 54 fps. These short desktop samples include other local activity. They give no guarantee for a particular device. The first prototype mixed dyed and plain vertices when merging the wall, which broke both Landscape and play. The mortar now has matching colour data. Check both by opening **Scenic view → Seabrook · Sailmakers’ walk** and starting the duet on the street.

## Who brought the last page?

Choose **Juniper · The silver page** with two seats. Look for an envelope under the clock, a few steps east of Tove. Face it with empty hands and press **E**. Walk west until you can describe the little slate to someone else. The partner can head east and follow the loop to the tower house, then take the folded page from its brass pocket. Can the person at school deliver that page? What changes on the wall? Let the other person file the answer at the clock. Try leaving an unfinished round overnight.

**Development run · 15 December 2026.** In two browser contexts the keeper gave the folded page to the second player, the first saw the drawing change at school, and the second returned to file it. Both sessions reported one round and six crew coins on a fresh save-free host. We used the playtest jump to the library for the return. The [save test](../../test/green-life.test.mjs) also passes a partly carried round between sessions. In the studio compare the school’s rain and seed replies, then visit the clinic by the market for the tea reply. The clinic faces the opposite way in the street.

We repeated the run with one player on each bunk, resting first to evening and then to dawn at the hour-long day setting. The next letter sent Blue to the tea room. Amber took the tin to the clinic. Both screens showed the new harbour drawing. Blue walked up the ramp under the heart sign and reached the closed door. A short sample at that doorway ran at 60 fps. A parallel browser run with a studio session had graphics warnings at startup. They did not recur in the two separate game runs.

## Kit’s little shipyard

Pick **Penny Post · A print for the crew** with two seats. One of you can ask Kit about the voyage. The other can go to the display and tell their partner what Kit drew. Check where that picture turns up at home. Try opening each chest. Walk back across Ferry Green and see if you can work out where the red point leads.

**Development run · 15 December 2026.** A pair of automated browser players heard Kit remember the patch. A four-coin payment and one trust came through once. We checked the workshop stock and travelled home with the playtest menu. The planter used to cut through Blue’s copy. Both framed copies were clear with the lids open after moving the mount.

In another run on the same host we held two views, the approach and the counter. Each sample spanned 180 animation frames per page. With both on high at 1250 × 738, the pages averaged 50 and 53 fps. On low at 833 × 492 both held 60. With mixed settings the approach averaged 47 on high and 60 on low. Chromium reported about 1.3 GB of used JavaScript heap per page. These are local development readings before a controlled memory study. They do not measure graphics memory or predict other devices.

## Make a home on Juniper

**Playable trial · 20 December 2026 · Family observations pending.** Begin with the [home-shop checkpoint](../../CONTRIBUTING.md#run-a-live-playtest-scenario). Use two separate browser profiles on the same host. The clock waits for both. One player is by the delivery crates in Seabrook, the other at Kit’s workshop. For a first morning from the front steps, use `summer` and try a change before earning anything.

1. Let the shopper look around and inspect something with an empty bank. Meanwhile the hauler lifts and delivers a crate with **E** twice. Ask each person to name the balance, the price and the home that will get the purchase. Let the shopper cancel once, then confirm. Can the hauler tell what happened from their own screen?
2. Follow the road west to the cottages or use **Options → Respawn at home**. Let the owner find the storage and make one change without help. Try a blocked position, rotation, cancel, storage and placement. Can the other person tell which way the chair faces and sit in it? While the visitor is seated, have the owner nudge or turn the chair. Can both players still see the chair under the visitor? Try again after the visitor stands and steps away. Cancel the change.
3. Swap roles. Turn in another crate and let the other buyer try the controls. Try keyboard and pointer, look for the difference between the two patios and the shared paint box, and touch up one picture. Leave the other as it was. Check where keyboard focus goes after painting. Turn a chair towards the picture. Can the owner open storage from the picture and the visitor sit? Visit after dusk and after the next dawn. Can both players still get to the street, chest, wardrobe and beds?
4. Repeat alone with one seat. Walk from the drop to Ferry Green for the purchase. For a real restart, use a named disposable save with the ordinary development host. Check the same balance, storage, arrangements, paint and access from both profiles. Checkpoints reset when their host restarts.

**A second try with the bank.** Start fresh, deliver two crates for four coins and try confirming both chairs at once. Can each shopper find two receipts and tell you the remaining balance? Hand in the third crate. The delivery bonus brings the bank back to five coins. Now have both shoppers confirm the last lamp. Did both see who got it and how much was left? Let a partner buy something while the other drives, then stop and find the receipts in the Crew guide. See if they recognise the tub’s short clink, and try a change with the sound off.

**On a small screen.** Have the lamp owner open the patio editor. The other player can buy today’s boards for two coins at Kit’s. While the editor stays open, switch back to Buttermilk boards and straight back to the new boards. Both switches are free. With both receipts showing, can the owner find the lamp card, place the light beside a chair by touch and move it one space without covering the target with a finger?

**Practice for the planned doorway.** When the middle-path warning appears, ask each person to find a way to leave room, then walk through together. Try the same idea when the [first room](../design/home-customization-agent-brief.md#floor-plan-trial-on-the-shared-plot) becomes available.

Ask each player separately **What did you change? What would you buy or build next? Was the paint worth doing?** Record where they needed a hint and whether they recognised the recipient before spending. Did one light per day lead to planning or disappointment? Write down the host’s day length with the answer, since that wait lasts 8 to 60 real minutes. Did the lamp’s glow show on the ground beside the chair? When a purchase was no longer possible, did the shopper understand why? Decide whether to expand optional care, change the shelf or try invitations and transfers. Keep those decisions open until a family tries it. [Controls and current rules](../mechanics/ferry-green.md#your-own-patio)

The [development run](findings.md#2026-12-20--home-shop--a-chair-for-each-cottage) used automated controls on one computer. It covers the purchase arithmetic, both visitors, a change of day and recovery. Let the family find their own way around before offering these steps.

## Two by the sea

Take the stepping stones between the cottages towards the loft. Turn right to the paint box behind Blue. With your hands empty, press **E** and pick the bench. **R** twice turns it towards the lane. Try a colour and **Place**. Leave **Done** to the end if you want to put a rug underneath. Ask your partner to add something you can enjoy together at dusk. Can they tell what you chose from the path? Try the two cushions from the front. Walk to stand.

**Development run · 15 December 2026.** Two isolated Chromium profiles walked over from the cottages, traded design roles and shared the bench. We tried tea, flowers, a rug and a lamp, then checked the shelf on a narrow screen. At Kit’s a spinner cost the pair one coin. At the mill both listened to Sol. We heard tableware, wood and cloth in the game mix and adjusted the listener for the overhead view. We widened the seated trouser fold and checked the view of Sol’s fingers over both shoulders. A solo run turned a plum bench with the keyboard, put it away, brought it back and sat down.

With both views running, short browser samples at the garden seat averaged 55 frames per second on high and 60 on low. Inside the mill we saw 51 and 60. One run had graphics warnings on first placement. They did not recur in the later runs with parallel shader compilation disabled on Metal. We did not isolate the cause. The tests cover the development machine. We still need a family to tell us how readily they can find the paint box and work out which way the furniture faces.

At 390 × 815 the shop’s sticky exit covered a decking price halfway down the list. We moved it outside the scrolling stock. At Kit’s, check the wallet before and after buying something. The shipyard print can add four coins before either of you opens the shop, so compare the change in both balances. Reconnecting after a reservation expires and getting out of a parked truck both need a fresh clearance check if the other player has moved a lamp.

### Leave a place free

Place the barrel near the bench. Pick **Grow flowers**. Ask one player to choose the left picture and the other to pick the right. Try **Grow together**. While one of you watches the middle stem, the other can walk right up to it. Do you agree about what opened? Try **On show** to put another flower in the middle. Next time, see what you can make with a picture you saved together.

Leave one cushion free, with room in front of it and a clear path from the east. Rest together at the loft until evening. Take a walk behind Blue on a dry day. If someone stops by, try talking from the front while the other player sits beside them. Look at the seat again after they leave. Which detail of your design did your visitor remember?

**Development run · 15 December 2026.** A fresh two-seat morning led to a Honey dusk fan from a Copper dusk fan and Honey sun star. Both players kept the picture and put an Indigo dusk star on display. Wren noticed the star when she sat down. One visitor heard about thread while their partner joined her. Our first attempt hid that conversation among unrelated gate errands. Wren now brings up the garden herself, with **Something else…** for her usual topics. The design has three possible walking approaches. Crowding the furniture together can prevent a visit. We haven’t watched a family discover this on their own.

On a second two-browser walk we turned the barrel four ways. The Copper flower stayed on the left in the close view. We tried changing both parents at once. One player saw “The flowers changed. Take another look.” and could choose again. A new picture opened, both players could switch the centre flower, and Wren left an indigo star stitched on the cushion. We checked the narrow layout with a browser viewport. The test used a nearby bench and lamp. The tall bookcase exclusion was checked in code only.

## A swim before lunch

**Discover the fins.** Follow the [outing for Tove](../mechanics/field-journal.md#the-silver-page) to borrow the mask. Swim out from the middle umbrella and press **V**. Can you record the kelp from the surface with **E**? Agree to help Tove with **A forest underwater** and show her the note to borrow fins for both players.

**Try the dive.** The **Through the kelp** checkpoint starts with the mask and fins already on loan. Swim out and press **V**. Swim with **WASD** and look with the mouse or arrows. Hold **Shift** to dive or **Space** to rise. Release both to hover. Press **V** again to return to the surface and lift the mask.

Let one person choose a gap between the leaves. Can the other describe the same place looking up from below? Try exchanging views. Compare the sound of entering the water with hearing your friend swim by. Check the same place after the morning weather changes.
