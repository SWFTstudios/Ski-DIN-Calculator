# Contest courses and hand-laid parks

Buttermilk (Aspen) is where the X Games are held each January. The game has the whole mountain, 41 trails, with three contest courses on it, and three more of Copper's own parks. The features are in `tools/venues.mjs`; the lines are under `add` in `tools/resorts.json`. No event or sponsor names, logos or artwork are used in the game.

After changing a feature: `echo '["<run>"]' | node tools/resort.mjs --furnish`, then `node tools/pack.mjs`, then `node --test test/venues.test.mjs`.

| Course | From a source | Ours |
| --- | --- | --- |
| Slopestyle | About 1,700 ft long, three rail sections then three jumps (Freeskier, 2026). On Government trail (Aspen Snowmass). The big air is its last jump (Aspen Times, 2021) | Which rails, the first two jumps, the smaller side line |
| Big air | A single 75 ft jump, 23 m (Freeskier, 2026). The 2011 figure was 85 ft | Height and angle. The run-in is the real hill, not a scaffold |
| Superpipe | 567 ft long, 66 ft wide, 22 ft walls (Freeskier, 2026). The trench is in the lidar, falling about 17 degrees | Lip to lip is the game's 20 m |
| Pipe Dream | Small and medium jumps, rails and a 13 ft halfpipe, off the Woodward Express (Copper) | **Where it runs**: next to Vein Glory. The order of things |
| Peace Park | Off the Woodward Express (Copper). Made with Danny Davis (Colorado Sun, 2019) | **Where it runs**: next to Carefree. Everything in it |
| Red's Backyard | Rails of varying difficulty on Loverly Lane, right after Central Park (Copper) | Which rails |

Copper's superpipe was there already, at the foot of Main Vein. The indoor Woodward Barn is not in the game.

Sources: freeskier.com/everything-to-know-ahead-of-x-games-aspen-2026, aspentimes.com (slopestyle course makeover, 2021), aspensnowmass.com (Buttermilk parks and pipes), freeskier.com/winter-x-games-numbers-0, coppercolorado.com (mountain parks), coloradosun.com/2019/10/03/woodward-terrain-parks-eldora-copper-colorado.

A smaller halfpipe is `k` on the pipe feature: 1 is 22 ft, .59 is 13 ft.
