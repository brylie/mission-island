# Watersheds and storm flow

**Type: explanation (process). Real world: draft, sourced, not yet checked by a person. On the island: playable**, see [In the game](#in-the-game). Last tended 2026-12-02. Model purpose: **illustrate** how rain becomes a stream and a stream becomes a flood, and **explain** in outline why a bigger catchment makes a bigger stream. It doesn't predict real floods. This page is behind the safety gate. It uses topic headings rather than the framework's process shape, like the [wildfire](wildfire.md) page; see [open questions](../../open-questions.md).

Rain that lands on a hill doesn't stay where it falls. It soaks into the soil, or runs downhill, and joins other water on the way. This page explains where that water goes, why some streams are tiny and others are big, how a stream rises in a storm, and why moving water over a road is so dangerous. It then compares the island's streams with real ones.

Source ids in brackets, like (`usgs-watersheds-drainage-basins`), point to entries in the [sources register](../../sources.yaml). Each entry has a short quote from the page it came from.

## If a stream or road is flooded

> **Safety: review pending.** A person must check this box against the sources before the page is verified.
>
> Don't walk, cycle or drive into flood water, and don't try to cross a stream in flood. Wait for the water to drop, or find another way round. The Scottish Government's Ready Scotland guidance says "Do not drive through flood water" and "Do not walk or cycle through standing or flowing flood water" (`ready-scot-rain-flooding`). The Scottish Fire and Rescue Service says "Even a few inches of moving water can knock you off your feet", and "In an emergency always call 999" (`sfrs-floodwater-2023`), or your local emergency number.
>
> **Turn Around, Don't Drown.** That is the US National Weather Service's slogan. It says about 15 cm (6 inches) of fast-moving flood water can knock an adult over, and about 30 cm (12 inches) of rushing water can carry away most cars. "It is NEVER safe to drive or walk into flood waters" (`nws-turn-around-dont-drown`). Those figures are American and in inches; the UK sources above give no depth.
>
> This box says what a member of the public should do. It isn't training. For real water skills, take a recognised water-safety or first-aid course. Guidance read 2026-11-26 (the NWS and Ready Scotland pages are undated; the SFRS release is dated 8 October 2023). Review by November 2027, or sooner if any of the pages changes.

## What a watershed is

A **[watershed](../glossary.md)** is all the land that drains to one place. The US Geological Survey says "A watershed is an area of land that drains all the streams and rainfall" to a common outlet, and that the word is "sometimes used interchangeably with drainage basin or catchment" (`usgs-watersheds-drainage-basins`). This page uses **[catchment](../glossary.md)** for the land above one point on a stream, and watershed for the whole basin down to the sea.

The line between two watersheds is a **[divide](../glossary.md)**. "Ridges and hills that separate two watersheds are called the drainage divide" (`usgs-watersheds-drainage-basins`). A raindrop that lands just one side of a ridge ends up in a different stream, and maybe a different sea, from one that lands just the other side.

Every point on a stream has its own catchment. A little way below a spring it may be a field's worth of hillside. At the mouth it is the whole watershed. Catchments nest inside each other like the branches of a tree: each side stream brings its own catchment to the main one.

## Where a stream begins

On a hillside, rain at first runs as a thin sheet or soaks in. Lower down, more ground drains to the same line, so more water passes along it. Where enough ground drains to one line, the water carves a channel, and a stream begins. That place is called a **[channel head](../glossary.md)**. How much ground it takes depends on the slope, the soil, the rock and the rain, so channel heads on thin soil over steep granite form from smaller catchments than on deep, soaking soil (unsourced).

## Soaking in, then running off

Not all rain reaches a stream straight away. Dry soil soaks much of it up. As the soil fills, it takes in less, and more of the rain runs off over the ground. The USGS says how much soaks in depends most on the rain itself, "the amount and characteristics (intensity, duration, etc.)" of the rain, and that once the soil can't take more, "more rainfall will become surface runoff" (`usgs-infiltration-water-cycle`, through a summarising tool). Bare rock sheds almost all of its rain at once (unsourced).

So the same shower does very different things on different days. After a dry week, a summer shower may barely raise a stream. After two wet days, the same shower can send it over its banks.

The share of the rain that runs off is called the **[runoff coefficient](../glossary.md)**, written *C*. A *C* of 0.25 means a quarter of the rain runs off and three quarters soaks in or evaporates.

## Why a bigger catchment means a bigger stream

Engineers who size a culvert or a ditch often start with the **[rational method](../glossary.md)**. It "estimates the peak rate of runoff at a specific location in a watershed" (`txdot-hdm-rational-method`). In words:

> The most water a stream carries in a storm is the share of rain that runs off, times the rain's average intensity, times the area of its catchment.

As a formula in metric units, *Q* = *C* × *i* × *A* / 360:
- *Q* is the stream's **[discharge](../glossary.md)**, the volume of water flowing past, in cubic metres a second;
- *C* is the runoff coefficient, which has no unit;
- *i* is the rain's average intensity over the [time of concentration](#time-of-concentration), in millimetres an hour. A short burst's intensity would give too high a peak when the rain around it is lighter;
- *A* is the catchment's area, in hectares. One millimetre an hour on one hectare is 10 m³ an hour, or 1/360 m³ a second, which is where the 360 comes from.

Double the catchment, and the peak flow doubles. That's why a stream grows as it goes downhill: every side stream and every slope adds area. It is also why the method is only used for small catchments. Texas's highway drainage manual limits it to "watersheds 200 acres or smaller", about 80 hectares (`txdot-hdm-rational-method`). In bigger basins, rain is uneven and water is stored along the way, so a simple product no longer fits.

## Time of concentration

Rain doesn't reach a stream's outlet all at once. Rain near the outlet arrives within moments. Rain on the far edge of the catchment takes longest. The **[time of concentration](../glossary.md)** is how long water takes from the most remote point to the outlet: the time from the "most distant point in the watershed to the point in question" (`nrcs-neh630-ch16-hydrographs`, NRCS National Engineering Handbook, chapter 16).

Only once that time has passed is the whole catchment sending water to the outlet together. That's why the rational method assumes "The duration is assumed to be equal to the time of concentration" (`txdot-hdm-rational-method`): rain that lasts at least that long brings the peak.

Engineers draw how a stream's flow rises and falls through a storm as a **[hydrograph](../glossary.md)**, a graph of discharge against time. The US Soil Conservation Service's simple version is a triangle. The flow rises to a peak, then falls away more slowly: the fall lasts 1.67 times as long as the rise. "The relationship of the triangular unit hydrograph, Tr = 1.67, gives K = 0.75" (`nrcs-neh630-ch16-hydrographs`), where *Tr* is the fall measured in units of the rise. A stream goes up faster than it comes down.

**Small, steep basins are flashy.** Water crosses a small catchment quickly, and runs faster down a steep one, so its time of concentration is short. Then the whole catchment sends water at once, soon after the rain starts, and the stream rises fast and falls fast. That is what hydrologists call a *flashy* stream. The NRCS handbook's peak-rate constant, which sets how sharp the hydrograph's peak is, "has been known to vary from about 600 in steep terrain" down to 100 or less in flat, swampy country (`nrcs-neh630-ch16-hydrographs`). For scale, the handbook's worked example, a Florida watershed of about 17 km², settled on a time of concentration of 8 hours (`nrcs-neh630-ch16-hydrographs`). A steep hillside stream of a few hectares may concentrate in minutes. That small, steep basins are flashy is an inference from these sources and the formulas, not a quote.

## How a stream rises

A stream in flood is wider than usual, but the change you most need to notice is that it gets **deeper and faster**.

Leopold and Maddock measured American rivers and found that a stream's "depth, width, velocity, and suspended load" each "vary with discharge as simple power functions at a given river cross section" (`usgs-pp252-hydraulic-geometry`, US Geological Survey, 1953). This is called **at-a-station [hydraulic geometry](../glossary.md)**. "Similar variations in relation to discharge exist among the cross sections" along a river (`usgs-pp252-hydraulic-geometry`): downstream, channels are bigger because more water shaped them.

At one place, the exponents usually quoted from their work are about 0.26 for width, 0.40 for depth and 0.34 for speed. Multiply discharge by ten, and the stream gets about 1.8 times wider, 2.5 times deeper and 2.2 times faster. Depth and speed outrun width. A stream that is ankle-deep and slow on a dry day can become waist-deep and fast in a storm while looking only a little wider. *Partial:* the power-function rule is sourced from the report's abstract, but these exponent values have not yet been checked in the report itself.

Water in a flood also turns brown with silt and peat washed off the land (unsourced), and it carries branches and stones.

## How dangerous is moving water

Deep water is dangerous, and fast water is dangerous, and the two together are worse. UK flood researchers working for Defra and the Environment Agency built a single number for it, the **[flood hazard rating](../glossary.md)**, to help "identify locations where there's a significant chance of loss of life or serious harm to people from flooding" (`defra-fd2321-flood-risks-people-phase2`, through a summarising tool). It is:

> HR = *d* × (*v* + 0.5) + DF

where *d* is the depth in metres, *v* the speed in metres a second, and DF a debris factor of 0, 0.5 or 1 for how likely floating debris is to add to the danger; "n = a constant of 0.5" (`ea-hrw-flood-hazard-rating-note-2008`). The debris factor depends on depth, speed and land use: in woodland it is 0 below 0.25 m deep, 0.5 from 0.25 to 0.75 m, and 1 when the water is deeper than 0.75 m or, it appears, faster than 2 m/s (`ea-hrw-flood-hazard-rating-note-2008`; text pulled by script, so a person must check the last part).

The ratings fall into classes. The thresholds below are the planning guidance's (FD2320), as explained in the Environment Agency and HR Wallingford's 2008 note (`ea-hrw-flood-hazard-rating-note-2008`):

| Rating | Hazard to people |
| --- | --- |
| Under 0.75 | Very low hazard: caution |
| 0.75 to 1.25 | Danger for some, including children, the elderly and the infirm |
| 1.25 to 2.0 | Danger for most, including the general public |
| Over 2.0 | Danger for all, including the emergency services |

Water 0.4 m deep, knee to thigh height on an adult, moving at 1.3 m/s, about a brisk walk, rates 0.4 × 1.8 + 0.5 = 1.22: danger for some, close to danger for most. That's why moving water that doesn't look deep can still sweep a person off their feet.

The FD2321 research itself put the step to "danger for all" at 2.5. The planning guidance lowered it to 2.0 to be more precautionary: "a Flood Hazard Rating of 2.0 is selected as a key threshold" (`ea-hrw-flood-hazard-rating-note-2008`).

## Flash floods and cloudbursts

A **[flash flood](../glossary.md)** is, in the US National Weather Service's words, "a rapid water level rise in a stream or creek" above flood level, "beginning within six hours of the causative event", such as intense rain or a dam failure (`nws-glossary-flash-flood`). Small, steep, flashy catchments are where flash floods start fastest.

How hard rain falls is measured in millimetres an hour. The American Meteorological Society classes rain as moderate "from 0.26 to 0.76 cm (0.11 to 0.30 in.) per hour", about 2.6–7.6 mm/h, and heavy at "over 0.76 cm (0.30 in.) per hour" (`ams-glossary-rain`). The Met Office uses a lower threshold for heavy rain (unopened).

A **[cloudburst](../glossary.md)** is a sudden, extreme downpour. "An unofficial criterion sometimes used specifies" a "rate of fall equal to or greater than 100 mm (3.94 inches) per hour" (`ams-glossary-cloudburst`). That's more than thirteen times the start of heavy rain. Many flash-flood storms are slow-moving or stalled, so they pour on one catchment for a long time (unsourced).

## In the game

### What the island does

- **Streams follow the ground.** Highwood's streams, their courses and their watersheds are worked out from the terrain itself. A stream begins wherever 2,000 m² (0.2 ha) of ground drains to one line. Show the `watersheds` [debug overlay](../../iteration-tooling.md#debug-overlays) to see each watershed in its own colour, with the divides where colours meet, and the `streams` overlay to see the network, darker blue where more ground drains to it. Alder Creek gathers 13.7 ha at its ford, just above its mouth, about a quarter of the island. It rises on Westfell's western end and runs about 700 m east before it turns south to the sea; the next largest stream, at Pine Draw, gathers 3.6 ha.
- **Rain by the island clock.** Every island day has its own kind of storm, in a pattern that repeats every nine days: steady rain, a heavy shower, a dry day, steady rain, a thundery shower, a dry day, drizzle, a cloudburst and a dry day. A shower lasts about 3.6 island hours. Each peaks in its middle; the cloudburst's peak, 110 mm/h, comes in a burst lasting most of its shower, as a stalled downpour. See [conventions](../../conventions.md#time) for island time.
- **Soaking in.** After a dry spell, a quarter of the rain runs off. Once 30 mm has fallen in the last 12 island hours, three quarters does.
- **Streams rise and fall.** Each stretch of stream gathers the runoff from its catchment, rises over its time of concentration and falls over 1.67 times as long. Between storms, a small baseflow keeps it running.
- **Wider, and much deeper and faster.** Each stream's width, depth and speed follow its flow with the at-a-station exponents above, so a flood deepens and speeds up a stream more than it widens it. The water turns silty grey-green as it rises.
- **The ford.** The west track dips to Alder Creek's bed and crosses it through the water: the island's first [ford](../practices/forest-roads.md#fords). On most days the crew can wade across. On the cloudburst day the water over the ford reaches a hazard rating of about 1.37, "danger for most", and the ford stays closed for about 43 seconds of play, a little over two island hours.
- **Turned back.** While any stream's rating is 0.75 or more ("danger for some"), a crewmate on foot can't step into it. Anyone the rising water catches can only wade back toward the nearer bank, not across. The flood can still be passed by sea, off the creek's mouth, through water about 0.8 m deep or more. The game says why: "This stream is in flood, too deep and fast to wade. It should drop in a couple of hours."
- **The rescue tour.** The pickup's [practice tour](../../mechanics/learner-driving.md#the-rescue-tour) stops where the west track leaves for the ford, and teaches not to drive or wade through water running over a road.

### Where the island differs

| Real | On the island | Why we simplified | What a player might wrongly learn |
| --- | --- | --- | --- |
| Time is real time. A small basin's time of concentration is minutes to an hour. | The island runs 180 times faster than real time (one island day is 8 real minutes). Flows are worked out in island time, so a stream takes as many island minutes to rise as a real one would, but only seconds of play. Two island hours of flood pass in about 40 seconds. | Players should see a storm swell a stream within a session. | That a flood passes in under a minute. Real floods last hours, and a stream can stay high long after the rain stops. |
| The rational method gives one peak flow for a small basin, assuming rain lasting the time of concentration (`txdot-hdm-rational-method`). | The game applies it continuously, through the storm, spread over time by a triangular hydrograph. | One simple, cheap rule for every stream, every moment. | That the formula predicts a stream's flow minute by minute. Engineers use it for one design peak. |
| In the NRCS method, the rise to the peak lasts about half the rain's duration plus a lag of 0.6 of the time of concentration (`nrcs-neh630-ch16-hydrographs`). | The rise lasts the whole time of concentration. | Simpler, and close enough to illustrate. | That a stream peaks exactly one time of concentration after rain begins. |
| How much rain soaks in depends on soil depth, type, cover and how wet it is. | One runoff share for the whole island, from 0.25 to 0.75 by recent rain. | One rule, readable in play. | That every hillside sheds rain alike. Peat, bare granite and deep soil behave very differently. |
| The hazard rating's debris factor is 0, 0.5 or 1 by depth, speed and land use (`ea-hrw-flood-hazard-rating-note-2008`). | It is 0.5 for any water deeper than 0.25 m, the woodland figure for 0.25–0.75 m, even where deeper or faster water would score 1. | Highwood is woodland, and its streams rarely pass 0.75 m. Faster water is simply left out. | That debris adds only a little danger in a big flood. |
| About 15 cm of fast water can knock an adult over (`nws-turn-around-dont-drown`). | A stream closes only when its rating reaches 0.75. In practice that happens as it passes 0.25 m, where the debris factor adds 0.5: at the ford, 0.247 m is open and 0.252 m is closed. A fast stream 0.24 m deep stays open. | No source read so far gives a speed for shallow water to close at. | **That fast water below the knee is safe to wade.** It isn't. |
| Steeper streams run faster (unsourced). | A stream's speed comes from its flow and catchment only, not its slope. A rough Manning check (roughness 0.06, our choice) gives about 2.2 m/s on Alder Creek's last reach, against 1.3 m/s in the game. | One rule for every stream. | That a steep torrent and a gentle stream of the same size run equally fast. |
| Flood water turns brown with silt and peat (unsourced). | Low water is dark green and flood water grey-green. | Art choice. | That flood water is grey. |
| A trickle can be a few centimetres deep. | Water is drawn at least 4 cm deep and 0.6 m wide, and at least 12 cm deep over the ford, though the dry-day flow there is about 3 cm. Rules use the real flow. | So it shows, and clears the road. | That the ford is ankle-deep on a dry day. |
| Cloudbursts are rare (unsourced). | One falls every ninth island day: about 193 mm in 3.6 island hours. | So a crew can meet a flood in play. Only the streams show how hard it rains. | That such a storm comes every week. |
| A stream's fall for Kirpich's formula runs from the top of its longest flow path. | The hillslope above a stream's head adds its length but not its fall. | Simpler; small streams rise slightly late. | That the first drops take that long. |
| Any water over a road is dangerous to drive into; 30 cm can carry most cars away (`nws-turn-around-dont-drown`). | The flood stops crew on foot only. Vehicles can still drive through the flooded ford. | Vehicle flood physics isn't built yet. | **That driving through a flooded ford is safe.** It never is. The rescue tour's lesson says so, and a vehicle rule is a follow-up. |
| A stream in flood spills onto its banks and the land beside it. | The water stays in its channel, however high the flow. | The water is a ribbon along the baked network. | That floods stay in the stream bed. |
| Rain varies from place to place, and storms move. | The same rain falls on the whole island at once. | Rain follows one island-wide clock. | That a cloudburst soaks a whole island evenly. Real cloudbursts are local. |
| Hydraulic geometry exponents vary from river to river. | Every stream uses the same average exponents (partially sourced; see above). | One rule for every stream. | That all streams rise the same way. |

**Real patterns the model misses:**
- floodplains, overbank flow, and water spreading out and slowing down;
- groundwater, springs and streams that dry up in summer;
- snowmelt and frozen ground;
- roads changing where water runs: the streams follow the natural ground, and [culverts](../practices/forest-roads.md#water) are worked out separately;
- streams carrying stones and logs, cutting their banks and moving their beds in a flood;
- the stream drawn as one ribbon of even depth across, with no deeper middle;
- local, moving storms.

## Notice this

Stand at the Alder Creek ford on a dry day and look at the water. How wide is it? How deep does it look? Come back on the cloudburst day. What changed most: the width, the depth, or the speed? Where does the water come from? Show the `watersheds` overlay and trace the creek's catchment uphill to its divides.

## A resident might say

"It's not just how deep the creek is, it's how fast as well. Don't chance it. Wait till it's dropped, or go round."

## Sources

All in the [sources register](../../sources.yaml).

- **Watersheds, divides and runoff:** `usgs-watersheds-drainage-basins`, `usgs-infiltration-water-cycle` (US Geological Survey Water Science School, tier 1, through a summarising tool).
- **Rational method:** `txdot-hdm-rational-method` (Texas Department of Transportation, Hydraulic Design Manual, tier 1). FHWA HEC-22 covers the same method and was not opened.
- **Time of concentration and hydrographs:** `nrcs-neh630-ch16-hydrographs` (USDA NRCS, National Engineering Handbook Part 630, chapter 16, March 2007, tier 1, text pulled by script). Chapter 15 (`nrcs-neh630-ch15-time-of-concentration`) couldn't be read.
- **Hydraulic geometry:** `usgs-pp252-hydraulic-geometry` (Leopold and Maddock, USGS Professional Paper 252, 1953, tier 1; abstract only).
- **Flood hazard to people:** `defra-fd2321-flood-risks-people-phase2` (Defra and Environment Agency, tier 1) and `ea-hrw-flood-hazard-rating-note-2008` (Environment Agency and HR Wallingford, 2008, tier 1, text pulled by script).
- **Flash floods, rain and cloudbursts:** `nws-glossary-flash-flood` (US National Weather Service, tier 1), `ams-glossary-rain` and `ams-glossary-cloudburst` (American Meteorological Society, tier 1, read from archived copies).
- **Safety:** `ready-scot-rain-flooding` (Scottish Government, tier 1), `sfrs-floodwater-2023` (Scottish Fire and Rescue Service, tier 1), `nws-turn-around-dont-drown` (US National Weather Service, tier 1).

All of these are agency or peer-reviewed sources (tier 1). Most are American; the flood hazard rating and the safety advice are British. Quotes marked as coming through a summarising tool or a script need a person to check them against the page.

**Unsourced, to add before this page leaves draft:**
- how big a catchment it takes to start a channel on steep, thin-soiled granite;
- that bare rock sheds almost all its rain;
- that small, steep basins are flashy, as a direct statement rather than an inference;
- the hydraulic geometry exponents (0.26, 0.40 and 0.34) from the report itself;
- that flood water turns brown with silt and peat;
- that many flash-flood storms are slow-moving or stalled;
- a UK source for the depth of moving water that knocks a person over;
- the Met Office's rain-intensity classes.
- **safety review pending:** the safety box above needs a person to check it against the current Ready Scotland, SFRS and NWS pages.
