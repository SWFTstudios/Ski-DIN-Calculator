# Riders from the studies board

Eight outfits and eight moments, matched to a private board of ski and snowboard photos. The photos are for study only: they are not in this repo, and every graphic here is our own drawing with no brand on it.

| Moment | In the game | Outfit |
| --- | --- | --- |
| Tips up | Over a knuckle on skis, hold a drag with the stick back and to one side (`tips` in `huck.js`) | `tipsup` |
| Pull the board in | Any tail or nose grab | `snowcam` |
| Hand on the lip | Snowboard, halfpipe: ride up slowly and keep the pop held over the lip (`plant` in `pipe.js`) | `lipred` |
| Glove to lens | Film editor, the camera angle "Glove to lens" (`palm` in `angles.js`, `forLens` in `freeride.js`) | `sunburst` |
| Walk back up | On foot, board carried low (`handling.js`), eyes back down the hill (`moves.js`) | `bonehood` |
| Last chair | On foot, board stood on the snow with a glove on its nose | `lastlift` |
| Over the fence | Run at a handrail with gear in one hand (`onfoot.js`) | `fence` |
| Red in powder | Skis, a deep turn in deep snow: the outside arm trails wide and high | `flame` |

## The hand on the lip

It starts only on a board, with the pop held, rising at 3.1 to 6.4 m/s and moving along the pipe at less than 3.6 m/s. Slower never gets there and faster is out of reach. The palm is fixed in the world and the body is placed from it, so the hand can't slide. `test/pipe.test.mjs` checks that it stays within 8 cm, that you land back in the pipe, and that nobody falls.

## Checking a pose

Look from the side at a quarter of the speed before you look at full speed, once in slim and once in baggy clothes. `test/handling.test.mjs` and `test/onfoot.test.mjs` fail when a joint jumps, and `node tools/solid/measure.mjs b-handplant tips-up` lists what passes through what.
