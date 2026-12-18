# The afternoon yard

**Mechanic · Playable · 15 December 2026**

A throw belongs to the two people who made it work. Try inventing a rule together. Can you get the ball through the net after one bounce pass, or land a shoe on the right side of the peg? Your partner might find another way.

Nothing costs a coin. You can come and go during a job. Only the people nearby hear the result.

## Try a throw

Walk up to the ball or shoe and press **E**. Turn with the follow camera. In the island view your character faces the throw. Hold **E** on the next press, watch the bar, then let go. You can also use the **left mouse button** or **G**. Press **Shift+E** to set the piece down. **Esc** cancels a windup.

| Place | First try | Change one thing |
| --- | --- | --- |
| Community court behind the school | Face the backboard from the painted arc. Let go near the middle of the bar. | Try three quarters for a bank shot. Or stand a few paces apart and tap to pass. Your friend can catch a descending ball with empty hands. |
| Ferry Green, between the workshop and the north road | Take a bowl from either side rack. Stand in the chalk square behind the broad line to start and release a roll. If you step out, keep the bowl and try again from the square. Aim at the small pale ball, the pallino. Try a nearly full bar. | Move the pallino or knock another bowl away. Once the rolls finish the crew sees which played colour is closest, even if a friend already holds the next bowl. The pallino must be on the ground. Blue has two bands, coral one. |
| Driftwood, west of the umbrellas | Face along the sand and let go over halfway. | Try less power, or meet a lob on the far side. A low ball can hit the net or go underneath. Alone, run after it and send it back. |
| The old mill beyond the ford | Stand on the cord, line up the cap and release near halfway. | Let one person throw each shoe. Which stayed around the stake? A clang alone doesn't count. |

You can also press **E** to catch something close enough to reach. Try to be in place early. If a throw escapes the yard it comes back to its mark after a few seconds. To start fresh, wait for the set to settle and step away from the pieces inside the court. **E** returns the set. Nobody can reset a set while a friend holds a piece. Leaving the neighbourhood tidies up the equipment. The island keeps no league table.

## First basket

Stand a step in front of the hoop facing the board. Jump with **Space** and tap **E** on the way up. Your player lifts the ball and drives it down for a dunk. At the edge of reach it can still bounce out. If you land with it, try jumping a little closer or pressing earlier. To pass instead, tap while standing or face away from the rim.

- For an **alley-oop**, start in that same spot with empty hands and a friend about three metres behind. Jump as your friend taps to pass. Meet the descending pass before it bounces. The catch and dunk take one jump, with no second press. Stay on the ground to catch and keep it.
- Face the board and release around halfway for a **set shot**. Keep moving close to the basket for a lower **layup**, or jump farther out and release in the air for a **jump shot**.
- A basket earns **two** shared points. Release from beyond the painted arc centred on the hoop for **three**. The smaller semicircle at the free-throw line marks a different spot. The court keeps a running total for this visit.

## Under the hood

These are house rules for Juniper. The [site and equipment data](../../src/assets/geometry/recreation.ts) use metres and seconds. The island host owns each piece, [accepts a throw](../../server/recreation.ts) with the same clock as [cargo](throwing.md) and broadcasts motion to both seats. A friend nearby can see and hear a miss. Visitors further away can keep doing their own thing. A player leaving, sitting in a vehicle or swimming gives the equipment back. A reconnect sees the current play if the court is still active. Loading a saved island starts with equipment in place. The pieces never enter the saved inventory.

- **Hands.** Both cameras attach the ball to a socket on the moving player. A carrying palm supports it at the hip. The other hand joins as you lift. A tap pushes forward, a basketball shot reaches high and a volleyball lob follows through with one hand. The host still decides possession, launch and scoring. [Arm and ball tests](../../test/crew-reach.test.mjs) compare palm distance with the radius for different builds.
- **Aim.** Aiming within about 13 degrees of the basket softens small errors. Long shots climb higher to clear the front rim. A dunk waits for the jumping player to reach above the ring before releasing downward. The [solver](../../src/simulation/playground.ts) adjusts the launch. All outcomes still require contact or actual passage. The ball must cross the plane of the hoop from above, moving downward inside the rim. It counts only once per throw. The 30.2 cm game ball and 62.4 cm ring centreline preserve a 16.1 cm radial allowance before the rim tube. The sizes favour visibility and are specific to Juniper.
- **Physical limits.** The ball meets the face of the board, the ring and the support. The hanging net is visual. The volleyball net has a rectangular contact area. Bocce uses circular plan contacts with a height check. Only rolled bowls and the pallino can be knocked. A bowl put down with **Shift+E** stays out of play. Throws compress the last part of the arm swing into one launch pose. Shoes settle flat with their open ends pointing up the lane. A ringer needs the peg in the opening at rest. The free play simulation uses the local ground and yard boundaries. It does not simulate collisions with the whole vehicle fleet, players' bodies or distant buildings.
- **Feedback.** A contact carries a material, strength and sequence number. Each listener uses their own camera. A new connection skips sounds from before it arrived. A moving bowl adds small irregular friction sounds over the dry lane. They cease when the piece sleeps. Contact sequences identify the latest impact per piece, so very rapid rattles may merge before the next snapshot.
- **Review.** Try the [two-seat route](../playtests/juniper-family.md). [Host and contact tests](../../test/recreation.test.mjs) cover duplicate release, misses, rebounds, handoffs, reconnects and reset. The [route tests](../../test/recreation-routes.test.mjs) measure the full areas and drive the flatbed, pickup and tractor around both bends.
