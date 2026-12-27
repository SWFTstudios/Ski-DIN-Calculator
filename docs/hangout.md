# Hanging out at the base

A run doesn't have to end at the finish. Step out of your skis and the village is there to walk around in. The result panel has a button for it.

- `public/lounge.js`: the poses (sitting, warming hands, dancing, holding and sipping, waving, high five) as plain numbers on the rider, so recordings and friends show them too. `hang`, `item` and `gest` are names, not amounts: change them only while `hangK`, `itemIn` or `gestT` is 0, and never blend between two.
- `public/hangout.js`: what is in reach and doing it. A button only appears next to something. Pushing the stick always gets you up.
- `public/smalltalk.js`: the people, everything they say, friendships and the ready-made lines. Add a topic to `TOPICS`: a line and three answers, each with a kind (`warm`, `chill`, `send`, `joke`, `geek`) that some characters like more. No answer ever costs you points.
- `public/hangview.js` draws the mug, food and marshmallow. `public/hangui.js` is the buttons and the talk card.

The i-th person at a base is always the same person (`whoIs`), with the same name, clothes and character. Friendships live only on the device (`steez-friends` in local storage). At Friend they wave, know you, share a trail and come and sit with you.

Friends online send a line as its number, checked by `src/room.js` (`SAYS` must equal the length of `LINES`). There is no typed chat, because children play. A move message must fit `MOVE` in `src/room.js`; `test/hangout.test.mjs` checks it.

Not there in split screen, lessons, replays and indoors. Names, characters, dances and how fast a marshmallow browns are our own choices.
