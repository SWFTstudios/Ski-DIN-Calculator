# Real ranges, grass and trees

## The mountains on the horizon

Nine resorts show the mountains that really stand around them: Mammoth, Copper, Breckenridge, Keystone, Park City, Big Bear, Buttermilk, Tremblant and Ruka. Everywhere else the peaks are made up.

- `tools/ranges/ranges.json` says where the viewer stands and how high trees grow there.
- `python3 tools/ranges/make.py` fetches the heights and writes `public/ranges/<id>.webp`: the way the land leans east, the way it leans south, and three greys for nearness, bare rock and forest. It needs `numpy`, `scipy` and `Pillow`.
- `python3 tools/ranges/ways.py` writes `public/vista.js`: which way each trail runs, so the range stands on the right side of you.
- The game lights that shape itself (`surveyed` in `public/mountain.js`), so it follows the sun, the evening and the night.
- The view is the one from the middle of the resort. It does not shift as you ride.
- Ruka's trails have no known bearing yet, so its hills may stand on the wrong side.

The heights are [Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/), and these credits must stay on the site (they are at the foot of `home.html` and `train.html`):

- United States 3DEP and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.
- Canada terrain data contains information licensed under the Open Government Licence – Canada.
- Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers.
- ETOPO1: U.S. National Oceanic and Atmospheric Administration.

## Grass, bushes and bare trees

- `tools/scans/wild.py` grows them in Blender. No scans are in them. `python3 tools/scans/make.py wild` writes `public/aspens.webp` and `public/grass.webp` in about half a minute.
- `public/wild.js` plants them. Grass and bushes grow in patches wherever the groomer does not go (`course.snow`), thinner in deep snow. What grows at a spot follows from the spot alone, so it is there again when you come back.
- `LEAFLESS` in the same file is the share of trees without leaves on each mountain. The shares are guesses, not counts.
- How far out and how many: `grass` in `STEPS` in `public/graphics.js`. The plainest picture has none.
- You can't ride into grass or bushes. A bare tree stands where a fir would have stood, and you hit it the same way.

![Before and after](real-ranges.webp)
