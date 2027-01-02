# Adding a resort

One entry and one command. It takes one to two minutes, or about five for one as big as Park City, and prints about eight lines, so there is no need to read the trail data or the ground files.

    pip install rasterio numpy scipy contourpy pyarrow shapely
    node tools/resort.mjs <id>      # builds, rides and checks everything
    node tools/forks.mjs            # finds where you can turn off one trail onto another
    node tools/pack.mjs             # updates src/packs.js
    node --test test/resorts.test.mjs

`PASS` means it is ready. `LOOK AT` says what to look at. Then raise the cache name in `public/sw.js`.

## The entry, in `tools/resorts.json`

| Key | What it is |
| --- | --- |
| `name`, `place` | As shown in the mountain list. Plain names only: no logos and no copies of the resort's own map |
| `prefix` | Four letters that start every run name of this resort. No two resorts share one, and `ruka` and `trem` are taken |
| `box` | West, south, east, north in degrees, with a little room around the lifts |
| `ground` | `usgs:<project>[,<project>]` for the USA (a folder in the `prd-tnm` bucket under `StagedProducts/Elevation/1m/Projects/`), or `canada:<tile>` for a tile of the HRDEM Mosaic, such as `9_2` |
| `sides` | The parts of the mountain, each with the first letters of its lifts' names. A trail belongs to the lift nearest its middle. The first part takes every lift not named. Lifts under `-` belong to another resort, and their trails are left out |
| `parks` | Terrain parks by their name on the map: `S`, `M`, `L`, `XL` or `pipe` for a 22 ft halfpipe. Only list what the resort says it has |
| `east` | Optional, for two hills whose lifts share names: `{"of": <longitude>, "side": "Bear Mountain"}` puts every lift that starts east of that line in that part |
| `foot` | Optional: the sign at the bottom of each side |
| `skip` | Optional: names to leave out |
| `add` | Optional: parks the map doesn't draw, each with `name`, `level` (`green`, `blue`, `black`, `double`), `size`, `line` (longitude, latitude, top first) and, if you want to choose it, `id`. Put its name and size in `parks` too |

Projects that cover other resorts, checked in December 2026: Breckenridge, Keystone, Vail, Winter Park `CO_Central_Western_2016`; Snowmass, Buttermilk, Steamboat `CO_CONMGaps_D24`; Telluride `CO_SanLuisJuanMiguel_2020_D20`;
Park City `UT_Central_QL1_B1_2018,UT_FEMAHQ_2018_D18` (the statewide survey has a hole there); Alta and Snowbird `UT_StatewideNCentral_2020_A20` (not tried); Jackson Hole `WY_GrandTetonNP_D22`; Palisades Tahoe, Northstar, Heavenly `CA_SierraNevada_B22`; Big Sky `MT_Statewide_Phase4_B22`; Sun Valley `ID_SouthernGaps_D23`; Killington, Stowe `VT_Statewide_A23`; Big Bear `CA_SoCal_Wildfires_B1_2018`.

## What it does by itself

- Reads trails and lifts from OpenStreetMap (by way of Overture Maps) and strings pieces with the same name together from top to bottom.
- Measures the ground along each trail, and how far apart the trees stand.
- Leaves out trails with a cliff, an uphill stretch, or almost no drop. They stay on the map as thin grey lines.
- Sets out jumps, rails, moguls, pipes and powder. A park gets the features that suit its size and that the hill's own speed carries you over. They are ours, not the resort's. A park laid out by hand in `tools/venues.mjs` gets exactly that instead. See `contest-parks.md`.
- Rides every trail on skis and a board, from three starting places, and takes out any that fails. Then it joins trails down to the base and rides those too.

## Going live

The ground does not fit in the Worker, so it is one file per resort in the `laps-clips` bucket. **Before** deploying, run `node tools/pack.mjs --upload`. File names carry a fingerprint, so this never touches what the live game reads.

## Free roam

One piece of ground for the whole mountain, `public/land/<prefix>roam.js`. What lies outside it is in `docs/open-world.md`: add the resort to a region in tools/wild.py too. Nine mountains have one, Tremblant and Ruka too.

    python3 tools/roam.py <id>              # ground, tree cover, trails, links and lifts, 200 KB to 2.2 MB
    node tools/backwoods.mjs <prefix>roam   # the made-up paths and cabins, always after roam.py
    node tools/pack.mjs
    node --test test/roam-all.test.mjs

If the mountain mostly falls east, south or west, give its quarter turn in `BEARING` in roam.py. Then add the resort to `ROAM` in `public/course.js`, with the trail you start on. `public/roam.js` is the ground, the trees, the side hits and which way is down. `public/roamview.js` draws what is near you.
A rider there carries `base`, the way down from where they are, and `turn` is measured from it. Trees and side hits come from whole-number hashes, so every phone has the same ones.
The small map and the trail signs while riding (`public/minimap.js`) need nothing extra: they read `trails`, `lifts`, `onTrail`, `ground`
and `onMap` of the open course and the resort's file in `public/maps/`. `test/minimap.test.mjs` checks every resort with a free roam by itself.

Split screen leaves free roam out, because the mountain is built round one rider.

### Paths through the woods and neighbourhoods of cabins
All of them are made up. `tools/backwoods.mjs` finds where they fit on the real ground and writes them into the mountain's land file as `paths` and `hoods`, and
the pins for the picker's map into `public/cabins.js`. The same ground always gives the same ones. Change how much a path winds, how steep it may get and how
many trees it needs in `path` and `lane` in that file, then run it again, then `node tools/pack.mjs`.

- `public/hoods.js`: the shape of a path (`wall` on the outside of a bend, `ridden` for how packed it is), and of a low cabin whose roof you ride (`roofShape`).
- `public/roam.js` puts them on the hill: `trod(s, x)` is the path here, `heap(s, x)` everything on top of the ground. Kickers, logs and porches come by themselves.
- `public/villageview.js` draws the pieces `cabin`, `den` (the low one), `tent` and `logs`. A neighbourhood is `village.hoods`, a base is `village.bases`.
- A path has no title, so nothing treats it as a trail: no poles, no lamps, no computer riders. Nothing steers you along one.
- `test/backwoods.test.mjs` rides every path, every lane and every roof on every mountain.

## Ledges, logs and stumps
Trails at big resorts get a few fallen logs and tree stumps at their edges by themselves (`wild` in `public/course.js`), and free roam gets logs, leaning
trunks, stumps and park rails (`jibs` in `public/roam.js`). Nothing needs to be mapped. They stand only where the ground is even, clear of the park
features, and always in the same places. `JIBS` in `public/course.js` has the pieces for a hand-laid run: `ledge`, `gap`, `jam`, `log` and `stump`.
The Jib Line uses all of them, with trees inside the run set by `groves`. `public/jibs.js` draws them, with an orange flag on each side.
`test/jibs.test.mjs` rides them.

## Barrels, kinks and bends
`JIBS` also has `barrel` (any thickness), `kinks` (down-flat-down in metres), `sag`, `wave` and `bow`. A rail bends sideways with `curve:[[metres, degrees to the left], ...]`,
and `CURVES` has the usual ones: `c`, `s` and `elbow`. Such a rail has `f.side(d)`, metres left of its straight line, and `f.slant(d)`, the way it points; straight rails have neither.
The Steel Yard has every shape. In a resort's own file, 'Long tube', 'Down-flat-down' and 'Flat rail' get another thickness, length or bend by themselves (`vary` in `public/course.js`).
Sizes that are published: tubes of 6 cm, boxes 20 and 40 cm wide, 3 m modules, rails up to 18 m
([Vertical Technik](https://pdf.archiexpo.com/pdf/vertical-technik-ag/snowtoys/63622-67814.html)), snowmaking pipe 30 cm thick and 6 m long, tubes up to 12 m
([SAM](https://www.saminfo.com/page/what-s-in-your-park-2016)). No maker publishes how far a C, an S or a rainbow bends, so those are ours. `test/shapes.test.mjs` rides them.
