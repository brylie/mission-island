# Walking home by the windows

**Art and engineering note · Playable on Juniper Island · Last tended 2026-12-15**

Look back from the lorry at breakfast. One door carries a little sun coming up over the water. Three stars hang over a second pair of waves next door. Those help answer *Which one is ours?* Try taking your partner back to one of them with the house labels out of view.

The two sea chests repeat the sun and a star. They keep telling you whose tools belong where after the letter has disappeared. Look between them for a tiny wooden hull with a scrap of red sail. It hangs where the flagstones meet a strip of worn ground. The stones there start to bend left long before you can see both bunks. Leave room to see the other player on that bend.

The frontage is 12.35 m along the road and 1.84 m deep. The kerb rises less than two centimetres above the asphalt and leaves the centre line where it was. Keep the [apron and track data](../src/assets/geometry/cottage-threshold.ts) and the [paving](../src/assets/loft-walk.ts) together. The same strip sets the visual height at the chests and both spawns. It also keeps the procedural grass off the mats, leaving a separate bank of cottage flowers along the walk. The flat apron stays open for loading the truck.

On a bend, an abrupt change of bearing can fold the inside edge of a strip back over itself. The first loft turn had three reversed triangles. Bisecting the angle between the incoming and outgoing sections and growing the verge from the middle of the edge kept the path facing up. Compare the same spot from the standing camera and overhead.

Face the loft while turning under Blue's birch. The [camera arm](../src/camera-clearance.ts) stops at the near side of a crown. During a jump its pivot can already be in the buffer. Let the lens pull outwards away from the trunk, even in mid-air. Otherwise the view can jump from over the shoulder to inside the player.

## A window takes two steps

Stand in the passage looking across at the side of Blue Cottage that faces Amber. Shift sideways just far enough for the curtain to move across the cup. A frame stands proud of the boards. Inside it are two thin pieces of scenery, a painted room at the back and a piece of drawn cloth in front. Their changing overlap gives a sense of depth. One of Blue's front windows also has the earlier [parallax effect](../src/assets/effects/interactive-surfaces.ts) in the space between those layers. The [returns desk](returns-desk.md) and [old mill](architecture.md) go further. They use actual openings, with geometry on both sides.

The painted rooms have no path through them. A scheduled resident's window light comes from their existing routine. The public buildings and the crew's own cottages have an independent morning and evening rhythm.

## Try changing it

Open **Starter buildings → Island houses** in [Workbench](workbench.md). Change the building, try a finish and switch on the windows. The clock setting lets an artist check the Hall dial. Use the landscape for the light on the path, the nearby roofs and changing outdoor light. Look from below the sill too. Walk around the back of a house on the green to check the second doorway.

1. Choose a pair of small paintings for a frontage in the [room patterns](../src/assets/geometry/rooms.ts). The atlas has four columns. The upper half holds room paintings and the lower half holds the corresponding curtains. All the rooms in a scene share the two sheets for lamplight and daylight. The four broad side windows and the two at the back cycle through six different alternatives. On deeper occupied houses such as the boatwright’s, an extra narrow window in the middle of each side echoes the front room on that side. A pair of wider, shallower sashes brings the upper rooms of Blue cottage and the boatwright’s loft onto the same sheets.
2. Keep the two [openings](../src/assets/window-seats.ts) clear of the doorposts. The tea room and school have slimmer bays. The glass, shade and projecting sill share this width, including on a rotated street front.
3. [Build the frame](../src/assets/casements.ts). The room mesh stays separate when the wall and frame are batched into the village, so one home can change the light without changing the others. Each window adds two quads to the same house draw. The openings in the curtain use alpha testing. In the first render, forgetting to read the colour texture's alpha turned a clear opening into a black rectangle.
4. Look for an awkward seam at more than one distance. The back of a shirt gave us a useful example at the street organ. A very fine thread of geometry could break into disconnected dots at ordinary play distance. Tinting the rings of the same shirt keeps the seam on the moving cloth and saves a draw.

## Where the light lands

For the street, [one batch](../src/assets/window-light.ts) spans both front windows of each house. An artist chooses a lamp position behind a pane. The [fragment shader](../src/assets/effects/window-light.ts) works backwards from the ground to the lamp, finds where the line crosses the wall and tests that point against the sash and bars. The edges soften with distance. Each passing player has a rough body volume on that line. Paired silhouettes can interrupt the same pool. This is a local illustration. A crate, a curtain tie or the shape of the player's fingers won't cast a projected shadow that way.

The projection carries the household light state. A separate hooded street lamp and a close porch light can tint moving people. The local light budget is small. A parked flatbed keeps its lit lenses after dark but gives up the projected beam until the wheels roll or someone gets in. A player with a torch, a vehicle in motion and different camera positions can change which nearby sources reach a surface. Compare the lane after dark with the moonlit woods. The village uses locally placed light to welcome players back without lifting the whole island's night sky.

We found a trap when the truck set off. The local light was enabled but the character still looked dark. In this build, standard materials use the first four matching lights in a mesh's light list. Enabling another lamp can append it after those four even when it has a priority set. Look at the first entries on the moving shirt, as well as the scene. The sun, sky and valley moon can already occupy three. At the cottages the fourth goes to a nearby porch, fading through zero at the midpoint. The porches and street lamps step aside for a nearby hand light, brake beam or headlights. [Range is local](../src/local-beam.ts) to each viewing camera. It allows six metres behind the walker and softens over the last five. The other player can drive beyond that range and still see the road ahead while you see the porch again. Several equipment lights at the same time can still compete for that slot.

## A two-person check

Start **First morning at home** with two seats. Take each chest's tools. Step along the tiles to the cupboard on the other side of your door. Can you both open a wardrobe? Try coming back by the garden in low light. For a second check, sit together in the truck while the lamps are lit. Have the driver step out, then return and drive away. Check the passenger's light before switching seats.
