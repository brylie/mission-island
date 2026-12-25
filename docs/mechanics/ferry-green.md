# Ferry Green and the garden rooms

**Type · mechanic and save contract · Juniper Island · Playable · Last tended 2026-12-24**

Kit lives in the blue loft on Cottage Row. From 08:00 Kit walks down the north crossing to the furniture workshop and starts back at 17:00. Press **E** beside the outdoor samples to step inside Kit’s workshop, even when Kit is at home. No order has to be running.

## Inside Kit’s workshop

Use **↑** and **↓** to walk the aisle and **←** and **→** to turn, or tap the controls below the room. Drag the view to look around. Try **See piano** to look along the keys and **Doorway** to step back. Find the Star library and look down at the Tide rug. **Open catalogue** shows all the names and prices without a walk. **Look around** returns to the same spot. **Back to the green** or Escape leaves the shop.

The boards and floor in this room are today’s samples. At the first dawn it’s spruce green with Skipper blue decking. At the second it’s wild rose with chequered tile. The pairs alternate at 06:00, even while the catalogue is open. Anything marked **Next dawn** can wait until then. Both starting finishes and any boards or tiles you own are always free to switch back to. Two people can sit together on the bare settle from the start. Five crew coins add cushions. The upright piano is always here for 18 coins, the value of three village post rounds when the ferry no longer needs a contribution.

The [showroom](../../src/workshop-view.ts) uses the cottage and garden models in a separate view. Only your view moves. Your crew member stays at the samples so the yard, delivery square and bocce lane stay clear. The view redraws when you move or the display changes and closes with the shop.

Pick a picture or finish to inspect it for free. Read the name of the cottage or the shared lawn, then check the cost and how much the crew will have left. **Cancel** or Escape returns to the list. Only **Confirm** can spend. Both players get a receipt with the piece, its destination, the cost and the remaining balance. If both of you buy at once, look for two lines. Missed a sale while driving? When you stop, open **Crew guide → Recent receipts from Kit’s** to read the last two since you connected.

A new finish or fitting goes straight into the garden room. A loose piece waits in storage at the place on the receipt. Its catalogue entry names the picture or paint box to look for. You can leave it in storage as long as you like.

If dawn arrives during a choice, the catalogue returns to [today’s offers](../../src/workshop.ts). Pick again before confirming. This also applies to the everyday pieces. A purchase your crewmate makes can change the bank or take the last light while you look at it. If that happens while you have **Confirm** selected, use **Back to catalogue** to choose something else.

## Your own patio

Take the stepping stones between the cottages, then turn towards the open room behind yours. Look for the same picture as on your front door. Amber has a sunrise and Blue has stars. Stand on the picture with empty hands and press **E**. On your own picture, this opens storage even with a chair facing you. Aim at the chair or step beside it to sit. While nothing is out on your patio, the prompt reminds you about the free flower tub. Try it before your first job. The picture is drawn to be the right way up in the layout view and from the house. Walking in from the garden, you see it upside down.

| What goes on each patio | How to get it | What to try |
| --- | --- | --- |
| Sailflower tub | Free in each cottage’s storage | Move it between the two sides. Choose a paint by name. These flowers stay together. For flower breeding use the barrel on the shared lawn. |
| Reading chair | 2 crew coins, the pay for one delivery crate | Turn it to face the loft or a visitor. Either player can approach the front or side and press **E** to sit. Press **E** or walk to stand. |
| Porch light | 1 crew coin, one for sale across both cottages each island day | Put it beside a chair. Look again at dusk. Sold out? The next light arrives at 06:00. |

Each cottage can own one of each piece. Packing your lamp keeps it yours. If one cottage bought today’s light, the other can buy tomorrow’s. The wait depends on the day length the host chose, from 8 to 60 real minutes. A full crew’s rest brings the next dawn sooner. Because a cottage can own only one light, the daily limit never holds up a solo player.

Use the [same controls as the shared lawn](#a-place-for-two). Select a piece and drag or tap, or use the arrow keys. Press **R** to turn and **Enter** on the layout to place. The triangle points forward. The dashed strip in the middle stays clear. If the footprint turns dashed, read the reason beside the controls. Try the opposite side, turn a chair away from a pot, or wait for a visitor to stand. A seated guest keeps the chair under them while you try a different spot with the outline. **Put away** remembers the last position, paint and direction. **Cancel** keeps the previous arrangement.

If **Place** or **Put away** becomes unavailable while you have it selected, focus returns to the layout. Use the arrows to try another spot or Escape to cancel the preview. To check a paint colour, use Tab to move between the swatches. The ring marks the current paint even when the keyboard focus moves on.

A new piece starts on the free spot nearest the middle. That keeps the porch posts out of the view from a chair you place without moving it.

Buying is quiet. The receipt says where to find the piece. In the catalogue, a pale green card marked **Save up** costs more than the bank holds. You can still open it. **Escape** on a price goes back to the catalogue. **Escape** in the catalogue leaves the shop.

Browsing and previewing are quiet. A nearby player can hear the piece land at the new spot or hear it at its old spot when you pack it. You can also read the result beside the controls with sound off.

With nothing selected, try **Touch up the sunrise** or **Touch up the stars**. The colours deepen, the edging changes and the picture gains rays or stars and a second wave. You can tell fresh paint from worn paint by its shape as well as its colour. This is free, optional and permanent. There is no timer, upkeep bill or penalty for leaving the paint alone.

Only the owner can arrange or touch up a patio. Visitors can sit there, sit on either garden-room settle and play a fitted piano. Follow the clear strip away from the boards to reach the [two beds in the boat loft behind Amber](#the-weather-boat).

For a place both of you can change, follow the path to the little paint box behind Blue. A similar-looking chair, lamp or pot on that lawn has its own place on the shared shelf.

## A home that changes

Each cottage has a three-metre-deep open room behind it. The canopy and front posts frame views into a neighbour's garden without switching scenes. A plain cupboard and a bare settle keep the furniture footprints occupied from the start. The purchaser can add cushions, trade the cupboard for an upright piano, paint the panelling and change the floor. Try the room in [Workbench](../workbench.md) under Site furnishings. The list and the room both use [the stock and shapes](../../src/assets/geometry/green-life.ts).

New room finishes and furniture are priced in crew coins. The workshop identifies the buyer from the connection and uses their own cottage, even if they last visited the neighbour's. Installed items cannot be bought again. A new finish stays available after switching away. Trying on something already owned never spends money. Only an explicit choice in the catalogue can spend coins. A bare E cannot.

Press **E** at an installed piano to hear a tune and open the keyboard. Amber and Blue start with different answers to the ferry bell. Choose **Next tune** when the last note fades to cycle through six short melodies. Try playing together, even at the same piano. Joining mid-tune lets you play along without restarting the music.

Tap the keys or use **A S D F G H J K L** for the white keys from middle C to high D. **W E T Y U O** play the black keys. Try **A D G** together for a C major chord. Choose **Leave** or press **Esc** when you're done.

The host chooses each melody and timestamps it per piano. Both clients use the same [recipe](../../src/assets/audio/ferry-tune.ts) with slightly detuned piano partials. The bell retains its own brass arrangement. The host checks that players can reach the installed piano and allows up to four strikes per player in 200 ms. Each player must wait at least 80 ms to repeat the same note. Individual notes travel as live notices, audible within 18 metres of the piano. The host checks reach again for **Next tune** and changes the melody without reopening a closed keyboard. Music stays out of saves. Playing individual notes triggers no save checkpoint.

A silver fish on the shelf remembers the first outing with Tove. A brass ferry remembers completing the bell's story. Both are shared memories. Pressing E at a cottage's street door still offers the guide by day and sleep by night.

## A place for two

From the front steps, take the stones between the cottages towards the boat loft. Find the little open paint box on the grass behind Blue. Press **E** with empty hands. An empty lawn belongs to both of you from the first morning. Try setting a bench so you can watch each other at work in the loft. Turn a chair towards it. See what happens to the light as evening comes in.

- Pick a picture or a piece on the grass. Point to another spot or drag. With the keyboard, Tab to the picture and press Enter, then move with the arrow keys. **R** or **Turn** rotates a quarter turn. The little triangle marks the front. Each paint has a name.
- **Place** shares the arrangement immediately. Your partner can be standing there watching. **Cancel** or Escape leaves the previous design intact. **Put away** keeps the item with its last position, direction and colour. If that spot now holds something else, try a different one. **Done** takes you back to your feet.
- A check on a picture means that piece is already out. Rugs can slide under the furniture. Leave room for knees, the crew, loose tools and a way out. Walk up to the front of a cushion and press **E** to sit. Press **E** again or walk to stand. The pair of cushions in the old mill work too. Listen for Sol between supper and nightfall.

| How it reaches the shelf | What you can use |
| --- | --- |
| On the first morning | Two by the sea, Sunrise rug, porch light, book basket, tea for two, barrel garden, Captain’s chair and Mate’s chair |
| Kit’s workshop on Ferry Green | Sail spinner for one crew coin, Tide rug or bird bath for two, Star library for three |
| A trip home with Button | Button’s little house |
| A print with Kit | Penny’s cradle |

There is one of each shared piece. Rearranging, painting and storing are free. Only a purchase confirmed under **Shared lawn** at Kit’s workshop spends on this lawn. The personal garden room uses a separate set of finishes. Placing the little house or the bath makes a decoration. It does not summon a cat or a bird.

## A visitor for the evening

From the garden shelf, put out the **Barrel garden**. Finish placing it and choose **Grow flowers**. The two small flowers on either side are your choices. Pick the left or right picture, then one of the flowers below it. A friend can pick the other one. Try a Copper dusk fan with a Honey sun star. Which bits do you think the middle one will borrow?

**Grow together** works for one person too. Watch for the curl in the middle or go and do something else. It takes about half a minute. Both choices stay still until then. You keep every different design you find. Either of you can come back later and use the same pictures, even if your friend has gone home. To swap the middle flower for an old favourite, choose **On show** and then its picture. Come back after sundown and see which ones are wide awake.

These Sailflowers are made up. In Juniper’s game the new one borrows a colour from one side, a petal shape from the other and its favourite light from either. Two copper flowers always give copper. A sun and a dusk flower can give either. Put the barrel away and the little book goes with it. You can try another idea without spending coins or losing a design.

**A small invitation.** Leave a seat near the flowers and enough room for somebody to walk up to it. Try the loft bunks to pass the afternoon together. On a dry evening Wren sometimes leaves by the back door of the lilac cottage after work, crosses Harbor Road and comes round behind Blue. You can sit beside her. She remembers the first open flower in the middle while she’s sitting there. On the way home she can tell you what she made. Look carefully at the seat when she’s gone, or ask her about it next time you’re in town. There’s no need to wait for her.

## Three traces of an earlier crew

1. Read the bell on the common. Its emblem also appears on a scratched stone beyond the road. Look for an opening in the wood. Reading the stone first works too. One player's discovery is enough.
2. Fit two pieces of timber to the bench. One player can fit both, or share the job. The source Wren teaches and a storm-broken bough above the ford both work. Each use fits one plank in the order shown. Once the bench stands again it stays whole.
3. Return when the [ferry terminal](ferry-terminal.md) is open. Ringing the bell adds a brass boat at both homes. You can play again whenever you visit.

A stone compass rose joins the two paths. Its red and ochre point aims at the ferry. Follow it when you leave for the harbour. From the middle you can see the bell, the bench and the little model of Penny above Kit’s paint samples. The model stays the same as a reminder of how Kit imagined the boat would look.

Kit also has an errand after the starter shift. Agree to bring a depot crate to the brass square beside the workshop. The old sail goes up on delivery. The host reserves the depot crates for an active delivery or ferry timber haul. A waiting favour resumes when they are free again. The late crew member sees the sail from Kit's kept favour, independent of the order in which the village loads.

## The reply in the brass pocket

An envelope sticks out of the hall pocket when a letter is waiting. The post takes two replies from different doors. Return the last one to the clock hall. Carry it in the shared postbook so either partner can finish the next leg. A crew with its hands full needs to set the item down first. Stand beside the door you mean or aim directly at it. The nearest of an extinguisher, letter and conversation wins a bare **E** on the hall pavement. Aimed choices take precedence.

A fresh crew normally visits the east walk and school first. If the [Shipyard print](#penny-post) takes that first turn, the rotation advances to Tea next while the ferry is still closed. The sequence advances with completed rounds, so playing every dawn or skipping a week both let the crew hear all four stories. A ferry reunion joins the rounds after restoration. The [rounds](../../src/worlds/starter/residents/rounds.ts) name a pair of existing [pockets](../../src/assets/geometry/seabrook-post.ts), the sender's story and the two answers. A new round comes at dawn after completion. An active letter survives any number of dawns.

Look beside the school door before you post the second reply. A seedling on the slate gives way to a rainy ford when you bring back the weather page. A different round brings a frog. Across the road, look for a heart in the loop of a stethoscope. Count the enamel cups at this clinic and check the front of the counter after the late shift receives its parcel. The same emblem marks the sheltered door along Sailmakers’ walk. You can step up to the door. The building stays closed, with the post pocket on the street side. The drawing changes as soon as the second letter changes hands. It stays through filing, sleep and the start of the next round. Only the most recent reply is on show. When a different building gets the next reply, the first returns to its usual picture.

Try **Island houses → Last reply** in the [Workbench](../../workbench.html#house). Choose School or Clinic. The studio shows the doors first, and the island view turns the building to its street. The [drawing](../../src/assets/childrens-post.ts) comes from the existing [postbook](../../src/island-post.ts). Each slate reuses its own canvas, redrawing only when the selected picture changes. The chalk hop and the footstep sound use the same [paving bounds](../../src/school-paving.ts).

The island pays six coins. While the ferry project is open the post sponsors the current stage up to its outstanding cost and gives the crew any change. The contribution counts in the returning player's column, with the postal share identified in the tally. The bank never gets debited. A round carries a sequence number and a route ID. The host checks both against the next legal step, so two simultaneous arrivals cannot repeat a stamp or double the payout.

## A night beyond West Track

**A first outing.** Ask Kit about the hills. Leave the pickup at the end of West Track. Look for a short timber post with cream and teal bands. When the worn ground runs out, try looking between the trees further up the slope. Trade who goes ahead when you hear water. There is no deadline. The old stone, the deer opening and a place to stay for the night are close enough for a morning walk.

**A question to take home.** Which part of the day would you have missed if your partner hadn't been there?

<details>
<summary>The shelter, the two roles and finding the way back</summary>

The campers used the two floorboards to aim lanterns at an old sail. Try stepping forwards and backwards. One board moves a hull up and down. The other moves a sail across the water. Tell your partner what is moving. Both people can lead. Try changing sides before you finish. Each board will stay where you left it if you step off sideways. A solo visitor can take the two parts in turn. The inlaid lines bracket the balance point. Listen for a different note at each board and watch the picture even with sound off.

When both parts settle, each piece keeps the colour of the crew slot that last worked its board. One person can leave the same colour on both. Try standing back to see it in the light. The treasure is the shared picture itself. Nothing goes into a pocket or a job counter.

Move beside either blanket and use **E**. During the day the first rest brings the whole crew to evening. Rest again there to sleep until dawn. Each connected person votes, with a second press to cancel a pending vote. At night, crew members can also turn in back at home. In the brief golden hour between the two usual rest periods, both need to be at camp to skip to dawn.

Compare the sail the next morning. Tell Kit when you're back in town. If Kit starts with Penny, choose **Something else…**. Use **V** and look away from wildlife and other things you can note. In this part of Westfell the binoculars now give a second bearing, **Pickup**, to wherever the crew's truck actually is. Turn until the two numbers agree. A bearing is a direction. The ground between can still be steep, and you might prefer to follow the worn path and painted posts back. The normal home option remains available.

</details>

### How the night sail works

* The [host model](../../src/sky-fold.ts) takes the mean of the grounded walkers' positions on each rocker. A held offset moves its picture at bounded speed. The settle window starts when the last moving board comes to rest and both images are within balance. Half a second of stillness keeps a run across the deck from finishing the picture. The marked region extends 36 cm either side of each stud. The chime means a picture has entered this region. Listen for every inward crossing, even if a small correction was too short to produce the sound of wood moving. A glassy answer comes only with the first crossing.
* The crew's optional `greenLife.fold` holds two image offsets, the last crew slot on each side and the calendar time of a completed crossing. A person leaving midway releases a board and keeps the offset. The server takes a save checkpoint on completion. Every view reads the same state. A later dawn changes the illustration even if you slept somewhere else. Kit remembers who worked the two halves on the day of the crossing and the following day. The older lines return on the third day and this cycle repeats. Old saves can start with the shelf empty.
* The [portrait](../../src/assets/sailing-shadow.ts) is a small painting on the sail with artwork driven by the two offsets. There is one local light on the shelter meshes. The two lanterns and the shadows moving on the cloth are an illusion. The chimes are [short procedural voices](../../src/audio/westfell.ts), positioned on the floorboards and the sail. Entering earshot or skipping overnight resets the listener's comparison so the last response won't play again.
* The [walk](../../src/west-track.ts) is a strip of softer growth and scuffed earth across existing land. Seven painted timber posts stand beside the path, about 40–65 m apart along the walk. They have no collision or journal entry. The deck, blankets, screen, lanterns and flanks have physical boundaries. The host steps across a level deck. The [shoe rig](../../src/crew-floor.ts) samples the actual tilted board under each heel and toe, using the same fall back to level as the projected image. The [rock shelter](../../src/assets/west-ledge.ts) leaves a low space under a mesh roof. A tapered jump limit and a lower follow camera help fit people under it. The ground still has one effective walking height per horizontal point. A full cave with routes above and below would need layered floors, overhead collision, camera and weather boundaries, and a way to restore a save to the correct level.
* [The game checks](../../test/sky-fold.test.mjs) cover the passage, changing roles, resting, camera, contact, saving, rejoining and the two sounds. For quick visual comparisons use [the Westfell study](../workbench.md#look-under-the-westfell-shelf). A two-person playtest can use **Go to → Westfell · old sail** to start on opposite sides. To check discoverability, start at the cottages instead.

## A broken branch

A trunk on the high side of the west track has a loose branch. Taking one piece fills one space in the same timber pocket as Wren's material. The trunk stays. Fungi and moss appear after two island days and a new shoot after five. The model marks the extra shelter earlier if the crew leaves the branch. This is a compressed storytelling clock for [deadfall](../field-guide/highwood-plants.md#deadwood). The weather model's repeating cloudburst resets the loose material and the local growth stages. It does not erase the bench, reset friendships or regrow the old tree. In Workbench compare **Fallen wood at the ford** before and after the bough is taken.

## Persistence and checks

The optional world field `greenLife` holds a room per crew slot, repair contributors in board order, the last gathered storm number, and times for the stone and bell. Missing data gives two empty rooms with the free wall and floor. A room stores stable stock keys. Reject a paid finish without a matching purchase, duplicate stock, a future storm or a completed tune without the required verse and bench. The socket dispatcher recalculates reach, money and availability on every request. Board and storm indices make retransmissions harmless even when a partner just acted. Music and ringing are session only.

The cottage and patio belong to the [crew slot](../../server/crew.ts). A returning player gets their old slot if it is still available. If another player has taken that slot after the reservation expires, the furnishings stay with the cottage. The current occupant can use and change them. The shared lawn and memories stay on the island for everyone.

See [shared interaction rules](../../src/green-life.ts), [host transitions](../../server/green-life.ts), [placement](../../src/garden-sites.ts), [the storage and checkout contract](../architecture.md#cottage-storage-and-the-workshop) and the [room](../../test/green-life.test.mjs) and [patio](../../test/cottage-patio.test.mjs) regression cases.

## The Weather Boat

There’s a shelter behind Amber’s cottage. Between the two berths hangs a model ferry. It starts at the bottom with all the windows dark. Try it before taking a job, or on the way home.

1. Choose a line and press **E**. Walk away to raise your end and closer to let it down. The little brass bead follows the end of the hull. Aim for the height of the diamond beside it. Near the right spot the diamond shines and changes shape. Each side has its own pitch.
2. Ask your partner to take the other line. A sharp tug rolls the boat and dips the opposite end. Hold it steady together until you hear a short reply and see the next light on the beam.
3. Swap ends if you like. **E** ties the line where it is. One player can set both ends in turn. Stand at a mark and let the boat settle before tying.
4. After three catches the cabin lights up. Each line now changes one of the flags. From the middle, sail it again. The lamps stay lit. During the day both players can [rest until evening](summer-day.md) at the berths. Visit at night to turn in. Either player can get up again while waiting.

The [host](../../server/boat-loft.ts) measures the walks against two [cleats](../../src/boat-loft.ts) and integrates two coupled, damped springs. The visible boat is rigid. The two line heights determine centre height and roll. The lines meet the actual tool grips on the animated crew. The model exaggerates coupling for play. A narrow capture band and separate sound, shape and text cues help with small movements. A crew sharing both lines needs a shorter hold. If a partner drops out or walks out of reach, the line ties itself. Seated or sleeping crew cannot operate the lines.

Catches, handprints for each end, completed crossings and flag choices travel with the island. Saving between catches retains the last secured height. On reload both lines start free. The first completed crossing lights the windows permanently. Replays pay no money. The launch works without any earlier favor. The room choices stay personal.

### A little passenger

After dawn following the first completed crossing, listen on the way home. Look up at the cabin. The middle prompt now offers a new trip. Collect the two lines and ease the boat down to three different pairs of marks. Once she lands, follow the little blue collar to the amber quilt. Ask Kit about it before sailing again. There's no deadline and no payment.

The save records the first crossing on the island calendar and remembers whether the passenger is aboard, has just landed, or is home through a replay. Coming back halfway down restores the last downward catch, even after a disconnect. The final leap is a transient pose. A crew joining afterwards sees the kitten safely asleep. [Tests](../../test/boat-loft.test.mjs) cover a save at each catch and a subsequent crossing.

### The clock over the post

Stand south of the post and look back at the road. The long hand goes round once each game hour. The shorter one has already travelled half a division by half past. Both read the same fractional shared hour as the HUD, including after a rest. The dial in the earlier village also kept time. The larger contrast between hand lengths and the pale dial help from the pavement. See [the hand geometry test](../../test/hall-clock.test.mjs).

Each catch changes the next physical action immediately. The live key and movement cue stay visible under the crew news. A disconnected owner's line ties automatically even after the host frees a seat and the remaining players change order.

## Penny Post

A wax seal on a tool chest links home to the little fishing dock. The stones between the cottages lead behind Amber to the Weather Boat. Follow the lamp or walk down to talk to Mara first. **E** takes the tools as usual. That first letter is a welcome, with no acceptance step. The delivery card returns at the crates. The Crew guide keeps the trail of an unfinished letter near the top. Take each question in turn. **Something else…** leads to everyday favours and **Ask about places to explore** unfolds Mara’s other two leads. **Ask about Penny** brings the story back.

**We’ll help** at the end of the questions puts Penny’s lead on your screen. Your partner can choose **Crew guide → Follow Penny Post** to navigate. **Put away Penny Post** shows the regular shift again. The pin is a local reading choice for this session. Loading the flatbed, a practice tour, an active order and a fire can also bring their own directions forward. No pin is needed for either player to help.

Turn left at the **Fire Road** sign near Seabrook, keeping the school to the right. At the sign for Cairn, keep left. Turn left at **West Track**. The creek crosses at **Alder Ford**. Follow the bank uphill. The short signed approach ends here. From here the crew can go exploring on its own.

<details>
<summary>Inside the letter, including both ways to mend the boat</summary>

Mara and Kit used to post letters across Lantern Water by toy boat. One letter stayed inside Penny. Ask either neighbour or happen upon the blue hull by the metal screen at the lower end of the swimming hole. The whole crew shares the find. Choose a repair together.

* West of the inlet, the stand with the red flag takes one timber. Either the fallen bough above the ford or timber from the regular materials run fits. The person with the wood does the carving. The low boat carries the loft’s bow pennant.
* East of the inlet, the stand with the linen flag uses the sailcloth Kit lends in conversation. Either crew member can carry on. The white sail catches a different current and crosses more quickly.

Use **E** by the inlet below the footbridge to launch. Moving to the other bank changes the course. A swimmer can deflect Penny with a wake, catch her in open water with **E**, or leave her for their friend at the pier. The toy waits beside the east edge of the deck indefinitely. Try again with the same repair as often as you like. One person can run both ends. Try landing without anyone getting wet.

Mara remembers who mended the boat, how, who launched and who met it. Take the old invitation to her, then see Kit after the next dawn. Each conversation earns a single favour, one trust and five or four coins respectively. No other accepted favour needs to be dropped. The crew’s first repair determines the [woodcut](../../src/assets/woodcut.ts) Kit hangs at the workshop and beside both cottage doors. Look for a new keel or a patched sail. The next free round at Hall • Post carries a new stamp, with a folded clue to a place off the road. Finishing it uses the usual village post rules. Until the crew finds the stone, the guide keeps the ticket and its directions. On any active round **Crew guide → Put away the village post** gives that player the shift directions again. The other player can keep following the letter.

</details>

The host records crew slots, island times and the contributors’ in-game names as they were at the time under `world.greenLife.penny`. A swimmer’s wake, motion and position of the floating toy live on the running host, so a reconnect sees the same crossing. Restarting the host puts an unfinished crossing back at the slip. Repairs, the first completed passage, the neighbours’ replies, the prints and a finished stamp round persist. Skipping the night never spends a second timber or resolves a trip automatically. Old islands without this record can begin the story at any point in their career.

[Study Penny in the Workbench](../../workbench.html#penny-post) uses the same boat, shore, current and host tick. Change the launch bank, repair, pennant and rain. Seek backwards to replay. The free swimmer and conversations need the live game.
