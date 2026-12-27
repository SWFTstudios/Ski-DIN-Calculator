# Faces, gestures and dances

- `public/feelings.js`: 28 moods. A mood is a mix of face movements (`PARTS`), with blinking, wandering eyes and a talking mouth on top. `faceOf(p)` gives the face of a rider for this moment.
- `public/gestures.js`: `ACTS` are gestures (a wave, a shrug, a wink), `STEPS` are dances. Hands are offsets from where they hang.
- `public/lounge.js` puts a gesture or dance on the body. `public/hangout.js` starts them in the game (`gesture(id)`), and `GESTURES` there is the card at the base.
- `public/movelist.js` shows each one at `/library`.
- `public/cloth/moods.cloth` holds the face shapes, made by `tools/face/moods.py` from MakeHuman's expression units (CC0).

## Adding one

Add a mood, gesture or dance at the END of its list. Friends send each other its number, so the order must never change. Then add a clip in `movelist.js` and run `node --test test/feelings.test.mjs test/library.test.mjs`.

Children play. Flirting stays at a smile, a wave, a wink and a shy look: no touching and no kissing.
