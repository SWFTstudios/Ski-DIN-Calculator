# Edits cut to music

The ♪ cards in the replay editor make a finished video for TikTok, Reels, Shorts, YouTube or a TV in one tap. `public/procut.js` writes the edit and `public/soundtrack.js` makes the music.

## What an edit does

1. It opens on the best trick and cuts away before the landing, with a line such as "Wait for it".
2. It builds up with riding and smaller tricks. The shots get shorter.
3. The best trick leaves the lip exactly when the music drops, then plays again slowly from other sides.
4. The other tricks follow, and it ends on a wide shot.

Every cut is on a beat: clips are made as whole numbers of beats, and speeds are bent a little to fit. Falls are left out. **Another version** changes the order and the cameras (`seed`). Lengths are 15, 30 and 60 seconds, as far as the ride has enough to show.

The five styles are in `STYLES`: shot lengths, slow motion, cameras, transitions, look, lettering and track. To add one, copy a line there.

## Music

- The five tracks are composed in the browser from plain waves (`compose`). There are no samples and nothing to license or download. Each takes about a third of a second to make.
- A player can add a song of their own. `listen` finds the beat and the drop, and the song stays on that device (IndexedDB `laps-songs`). It is never uploaded. They are told to post only music they are allowed to use.
- `plan` lays the track so its drop meets the drop of the edit. In the preview the picture follows the music, because a skipped picture is not seen but a skipped beat is heard.
- **Without music** saves the same cuts with ride sound only, for adding a sound in the app.

## In the edit itself

`music {id, level, ride, bpm, name}`, `pro {style, secs, seed}`, `type` (lettering), `bars`, `pulse`, `tune {light, contrast, warm, color}`. On a clip: `drop` (the moment the music goes off), `into` (transition), `texts [{t, text, secs, place}]` and `quiet` (a repeat, so the trick isn't named twice). `PROCUT.tidy` cleans all of it. An older edit has none of these and looks as it did.

On tall films, words and the watermark stay clear of the parts TikTok, Reels and Shorts cover with their own buttons (`SAFE`). **Shape, Where the apps put their buttons** shows those parts.

## Filming one from the command line

    node tools/landing/film.js out '{"run":"laps","pro":"hype","proSecs":15,"w":1080,"h":1920,"fps":60,"sound":1,"clean":1}'

The cards use `data-reel`, not `data-pro`: that one opens the paid plan.
