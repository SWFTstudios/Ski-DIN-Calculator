# Snow and surfaces: what you ride on shows in the body

Asked for by Elombe on 2026-12-28: powder should float. You sit a little further back, let the pillows lift you, and it should look nothing like skiing ice on your
edges. Code: `public/surfaces.js`, the float in `public/freeride.js` (`floating`), the ice in `public/course.js` (`icy_`). Checks: `test/surfaces.test.mjs`.

Numbers in [brackets] are sources below. **Ours** means we chose it by eye, because no source gave a number.

## How far back?

Coaches do not agree. For skis, most of them call sitting back the top mistake [2][5][6]. REI lets the weight move towards the heels if the ankles stay flexed [1].
A CMH guide says it can feel slightly back, only enough for the tips to float [5]. For snowboards, REI says about 5 cm of hips back [3], and Burton and Never Summer say
to load the back foot [4][7].

So here a skier's hips are about 6 cm behind the boots and the tips come up, with hands in front and shins still forward (ours: a bit more than most coaches say, so
that it can be seen). A snowboarder's hips and shoulders are both 6 to 8 cm back. Both ease forward as speed or the snow lifts them.

## What each surface does

| Surface | What the readings say | In the game |
|---|---|---|
| Powder, skis | Feet close, both skis loaded nearly the same, a small crouch and rise each turn, hips forward and up at the change, hands in front, steady pole plants, turns down the hill [1][2][5] | Feet close and level, folded in the belly of the turn, long and light at the top, tips up, arms open as you rise |
| Powder, snowboard | Loose knees, a little more on the back foot, open surfing turns on a low edge, quiet arms [3][4][7] | Hips and shoulders back over the back foot, nose clear, deep in the turn and light between turns |
| Pillows | Snow squeezes together and pushes back [8] | Soft bumps 8 to 15 m apart lift and lower you by about 7 cm each way (ours) |
| Ice, skis | Wider feet, hands up, over 60% on the outside ski, smooth early edges [13] | Feet about 40% wider than usual, lower, chest over the outside ski, the edge chatters |
| Ice, snowboard | No source found | Lower, arms out, chatter (ours) |
| Crud | Centred, even weight, loose legs as shock absorbers, hands forward [14] | Each leg folds over its own lump while the chest stays level |
| Groomed | Edges [1][15] | As it was |
| Rough jibs | Knees bent, flat base [16]. No source for how concrete or bark feels | Steel is quiet, concrete rattles, bark is roughest and a knot tugs at your feet now and then (ours) |
| Riding from one to another | No source found | Deep snow grabs the skis and the body tips on. Leaving it, they shoot ahead (ours) |

## Physics

- Snow under a ski is squeezed and springs back. Trapped air is under 20% of the lift in fresh powder, so it is no air cushion [9].
- More speed, more area and a steeper hill mean you sink less [8]. A setup's own width counts too (`sinks` in freeride.js).
- Sliding on new dry snow costs more (0.060 to 0.079) than on groomed snow (0.042 to 0.059) [12]. The drag in the game was not changed.

## Where the ice is

Superstar and Dream Maker at Killington, and Tremblant's trails: patches on the steeper parts, in the middle where everybody scrapes the snow off, blue and shiny. Which patch lies
where is made up. There is none in soft snow, before jumps or on rails.

Nothing here changes speed, line, balance or where you look. A test rides ice and groomed snow with the same stick and compares them. Ice that holds less, or bark that slows you
down, would change the game itself, so that is Elombe's choice.

## Powder through your own eyes

Set by eye against a three hour first-person powder film Elombe picked (nBaRhSDZA1c on YouTube, 34:09 to 36:09; only looked at, nothing from it is in the game). In it the snow is
smooth and soft with hardly any contrast, the ski tips come up at every change of turn and are gone in the belly of it, about every second and a half, one glove with its pole comes
up at each plant, a little snow curls off the tips, and you never see your own chest.

- `surfaces.js`: tips and nose rise much more as you float up, and one ski leads the other. `floating()` in `freeride.js` moves you up and down more. That is only drawn.
- `sight.js` and `views.js`, by `inDeep`: less of your own body is bent into the picture, the eyes rest a little lower and further out over the chest.
- `mountain.js`: untouched snow has broad soft swells instead of a fine grain, and fewer glints. `clouds.tips` in `powder.js` is the snow off the tips.
- Cloudbreak's lines are drawn and felt deep now, but slow you as before (`firm` in `roam.js`, `ridden` in `freeride.js`). A test compares the two rides number by number.

## Sources

1. How to Ski Powder. REI. https://www.rei.com/learn/expert-advice/how-to-ski-powder.html
2. 5 mistakes holding you back in powder skiing. Stomp It Tutorials (Jens Nyström), Carv blog. https://getcarv.com/blog/5-mistakes-holding-you-back-in-powder-skiing-and-how-to-fix-them
3. How to Ride Powder. REI. https://www.rei.com/learn/expert-advice/how-to-ride-powder.html
4. How to Snowboard in Powder. Burton. https://www.burton.com/blogs/the-burton-blog/how-to-snowboard-in-powder
5. How heli-ski pros ski powder. Roko Koell, ACMG, Ski magazine/CMH. https://www.skimag.com/performance/how-heli-ski-pros-cmh/?scope=anon
6. Common mistakes when skiing powder. Alpine Institute. https://www.alpineinstitute.com/common-mistakes-when-skiing-powder/
7. Learn to snowboard in deep powder. Never Summer. https://www.neversummer.com/blog/learn-to-snowboard-in-deep-powder
8. Lance's Lab: Rocker Revelations. L. Riek, Backcountry. https://backcountrymagazine.com/stories/lances-lab-rocker-revelations/
9. Lift mechanics of downhill skiing and snowboarding (abstract). APS DFD 2005. https://meetings-archive.aps.org/dfd/2005/am/11
10. Dynamic compression of highly compressible porous media with application to snow compaction (abstract). Wu et al., J. Fluid Mech. 542. https://cambridge.org/core/journals/journal-of-fluid-mechanics/article/dynamic-compression-of-highly-compressible-porous-media-with-application-to-snow-compaction/C60C20FA1FC965F9E4ECD25319F7A5AF
11. The Friction of Snow Skis. S.C. Colbeck, CRREL. https://arc.lib.montana.edu/snow-science/objects/issw-1992-018-027.pdf
12. Snow-friction of freestyle skis and snowboards. Wolfsperger et al., Frontiers 2021. https://www.frontiersin.org/journals/mechanical-engineering/articles/10.3389/fmech.2021.728722/pdf
13. How to Ski on Ice. Laurie Todd (CSIA 4), Carv blog. https://getcarv.com/blog/skiing-on-ice
14. How to Ski Crud. Public Lands. https://www.publiclands.com/blog/a/how-to-ski-crud
15. Alpine Ski Performance Guide. PSIA-AASI. https://thesnowpros.org/wp-content/uploads/2025/01/alpine-ski-performance_guide-jan24.pdf
16. Beginner Snowboarding Tricks. REI. https://www.rei.com/learn/expert-advice/beginner-snowboarding-tricks.html
