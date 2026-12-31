# A busy resort that runs smoothly

What makes the game run without stopping, and how a base full of people is drawn on a phone.

## No more pauses (`public/ready.js`)

The graphics card needs a small program for every kind of surface. It used to get each one in the moment the thing first came into the picture, and
the whole game stood still for that: when you set off, when the picture settings changed, and just before the base.

- `makeReady(gl).look(scene, cam, calm)` runs right before the scene is drawn (`makeLens` in `views.js` calls it). Whatever has no program yet is left
  out of the picture while the card prepares it on the side. While you stand still (`calm`) the picture waits instead, so nothing pops in.
- Standing still is no reason to do it all at once. A picture spends about 9 ms on it (`SLICE`), 25 ms under the loading pictures. Doing all of it in
  one go froze the game when you opened it.
- The old picture stays for a new place only, and for 1.5 s at most (`HOLD` in `world.js`). After that you see what is there.
- No pictures are drawn while the game is still being set up. `begin()` in `world.js` lets them start.
- The ring of far mountains is painted in 16 strips, two a picture on a ride (`far.easy`, `creep` in `mountain.js`). Films and photos still paint it at once.
- Fabric pictures are unpacked in strips (`tailor.js`), and long sounds are made by a worker (`made` in `sound.js`).
- Anything that draws the scene by itself (photos, films, split screen, action cameras) calls `flush()` first, which draws everything at once.
- A change of graphics step (`pace()` in `world.js`) gets the new programs ready first (`ahead`) and only then switches.
- While you ride the picture always goes through the same render target (`lens.steady`). Before, the first movement switched it and every program was made twice.
- Snow further down the hill is made a few rows at a time (`bits` in `mountain.js`), at most 3 ms a picture. Only what is right under you is made at once.
- The bodies of the other riders are built when needed, six at most on a phone.
- A phone with a 120 Hz screen draws 60 pictures a second. That halves the work and the heat.

## People, plainer with distance (`people.js`, `blocks.js`, `closeup.js`)

| How far | What they are | Phone | Computer |
|---|---|---|---|
| right next to you | a full body with a face and clothes that move | nearest 1 or 2 | nearest 2 to 4 |
| near | about twenty moving pieces | to 11 m, at most 22 people | to 22 m, at most 56 |
| further | a smooth simple figure | to 30 m | to 55 m |
| far | a dozen blocks | beyond | beyond |

`REACH` holds the distances. The last two are drawn with one order each, however many people there are: every person is a row in a small picture
(`blocks.js`) that says where their parts are and in what colours. They get a new pose every second or third picture. People behind you are not drawn.

## The crowd (`basefolk.js`)

- `room` in `atTown` (`world.js`) is how many people a device gets: 140 on a phone, 265 on a computer, fewer on the lighter graphics steps.
- `fill` in `village.js` puts snowball fights, photo groups, a snowman, chatting groups and places to stroll to in the gaps of a village. The middle
  stays open for riders coming in.
- `aware` is what people notice about you. On foot: they shift aside when you walk at them, give way and look round when you brush against them, whoever
  stands behind shuffles up too (`pack`), and they go back afterwards. On skis: most step out of your line. Nobody moves you.
- New things to do need a `do` in the village test, a pose in `POSES`, how long in `STAY` and how popular in `WISH`.

## Fires (`firesAt` and `flameMat` in `villageview.js`)

Tongues of flame that turn to you, sparks, thin smoke and light that flickers on the snow, all in one draw for the whole village. The flame covers a
little of what is behind it, so it also shows in front of bright snow by day.

Tests: `test/busy.test.mjs`.
