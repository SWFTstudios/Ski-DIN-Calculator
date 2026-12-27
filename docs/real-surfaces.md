# Real surfaces

The buildings, windows and firs use scans and photographs of real things. All of them come from Poly Haven under CC0: free for any use, no credit needed.

| Name in the game | Scan | One picture covers |
|---|---|---|
| `wood` | [weathered_planks](https://polyhaven.com/a/weathered_planks) | 2.8 m |
| `clap` | [exterior_wall_cladding_03](https://polyhaven.com/a/exterior_wall_cladding_03) | 2.0 m |
| `log` | [weathered_plank_siding](https://polyhaven.com/a/weathered_plank_siding) | 2.4 m |
| `stone` | [rustic_stone_wall_02](https://polyhaven.com/a/rustic_stone_wall_02) | 2.4 m |
| `roof` | [roof_slates_02](https://polyhaven.com/a/roof_slates_02) | 3.0 m |
| `deck` | [weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks) | 2.0 m |
| `trod` | [snow_01](https://polyhaven.com/a/snow_01) | 2.6 m |
| `rock` | [rock_face_03](https://polyhaven.com/a/rock_face_03) | 4.0 m |

Rooms behind the windows: [warm_bar](https://polyhaven.com/a/warm_bar), [wooden_lounge](https://polyhaven.com/a/wooden_lounge), [lythwood_room](https://polyhaven.com/a/lythwood_room), [hotel_room](https://polyhaven.com/a/hotel_room).
The firs are grown in Blender from Poly Haven's scanned fir twigs (`tools/scans/firs.py`). Kinds 3 to 5 are the narrow spruces of the north, buried in clumped snow: Ruka and The Needle have them (`decor.laden`). `spruces.bin` holds the same three trees as solid shapes with their shade baked in, for strong computers to stand beside the rider (`python3 tools/scans/make.py spruces`, 20 seconds).

## Change or add one

1. Edit `tools/scans/scans.json`. The order there is the order in the picture files and in `SURFACES` in `public/scans.js`; `test/scans.test.mjs` checks that they agree.
2. `python3 tools/scans/fetch.py` downloads the originals, which stay out of git.
3. `python3 tools/scans/make.py surfaces`, `rooms`, `firs` or `wild` makes the files in `public/`. The firs need `pip install bpy` and take about 7 minutes.

Pictures you make yourself work too, if they tile and come with a normal map.

## How it is drawn

- `public/scans.js` holds the shaders. `aged` is for boards, stone and slate, `glassy` for windows.
- The colour of a house is the colour in `village.js` times the scan, so one scan serves every colour.
- Boards are slid along one by one (`BOARDS`), so a wall never repeats.
- A window is flat. The room behind it is worked out for each dot, so it shifts as you go by.
- Lamps are baked into the corners of the walls while the village is built, and count more as it gets dark.
- Phones load pictures of half the size and use a cheaper shader (`light`).
- Until the files arrive, or without them, walls are plain and the trees are the painted ones.

![Before and after](real-surfaces.webp)
