# Hanging out at the base

A run doesn't have to end at the finish. Step out of your skis and the village is there to walk around in. You ride on past the finish, and a small bar (`#endBar`, `drawEnd` in hub.js) offers a new run, the clip, hanging out and the full result card. Hanging out brakes you to a stop first. Contests, lessons, split screen, indoor parks and the city still stop you and show the card.

- `public/lounge.js`: the poses (sitting, warming hands, dancing, holding and sipping, waving, high five) as plain numbers on the rider, so recordings and friends show them too. `hang`, `item` and `gest` are names, not amounts: change them only while `hangK`, `itemIn` or `gestT` is 0, and never blend between two.
- `public/hangout.js`: what is in reach and doing it. A button only appears next to something. Pushing the stick always gets you up.
- `public/smalltalk.js`: the people, everything they bring up, friendships and the ready-made lines. Add a topic to `TOPICS`: a line and three answers, each with a mood (`warm`, `chill`, `send`, `joke`, `geek`). Two more answers go in `EXTRA` in `talks.js`, so that every topic has one of every mood. No answer ever costs you points.
- `public/talks.js`: what you can bring up yourself, by subject (`SUBJECTS`): what you say, its mood, and what each of the five characters says back. "You and them" (`usList`) depends on what really happened between you (`social.js`). Everybody is in a mood of their own each day (`moodOf`), shown on the card, and that mood of answer lands better. Only the first three of your own questions in a chat bring you closer.
- `public/hangview.js` draws the mug, food and marshmallow. `public/hangui.js` is the buttons and the talk card.

What you can do goes to one big button (`footpad.js`), the next two to smaller ones. `reach.js` sorts them by `rank`: 5 and up beats clicking in or picking up your gear. Anything new on the mountain can join in with `W.doable.add(p => ({id, label, icon, rank, run}))` or `null` when it is out of reach. A second tap within 0.42 seconds never lands on a button that changed under the thumb.

Food is gone in two bites, a meal in three (`BITES`). A cup is one sip a tap, and two quick taps drink it all. A can is one tap. Root beer is the only beer, and nobody smokes.

The i-th person at a base is always the same person (`whoIs`), with the same name, clothes and character. Friendships live only on the device (`steez-friends` in local storage). At Friend they wave, know you, share a trail and come and sit with you.

Tap or click on somebody (`tapOn` in world.js) to talk to them: they come over, or wave from their seat until you get there (`call` in hangout.js). It works on skis once you have stopped. A rider on the hill says hello instead, and your next snowball goes to them.

While you talk the picture moves to the side, so both of you are in it (`talkShot` in world.js), and the words are in bubbles over your heads (`sayAbove`). The card only holds what you can say. Where the view is blocked the camera stays and the words are on the card. In first person you stay behind your own eyes: `meetEyes` turns you to them until you look around yourself, and your own words are just above the card. A camera away from your eyes shows your head again, and nobody in front of you is hidden (`inTheWay` in closeup.js). Somebody close by gets a detailed body, and stays a simple figure until the graphics card has all of it (`missing` in ready.js), so nobody is gone or without a head for a moment.

Friends online send a line as its number, checked by `src/room.js` (`SAYS` must equal the length of `LINES`). There is no typed chat, because children play. A move message must fit `MOVE` in `src/room.js`; `test/hangout.test.mjs` checks it.

Not there in split screen, lessons, replays and indoors. Names, characters, dances and how fast a marshmallow browns are our own choices.

## Food, the shop and closer friends

- `public/wallet.js`: game cash, energy and what you own, on the device only (`steez-wallet`). Never real money. The story shares it. Finishing a run pays 5 to 20 dollars and costs 12 energy (`payRun` in hub.js). The first three in a contest against the computer win 10 to 150 dollars instead (`prize` in contest.js). Energy changes nothing about how you ride: people notice when you are tired, and food fills it up again. Hot chocolate is always free.
- `public/lodge.js`: what Second Chair, Sal's shop in the lodge, sells. You try things on anywhere but buy at Sal's counter inside the lodge (docs/inside.md), or at the lodge door where there is no room. Add a piece there, then run `node tools/thumbs.mjs --lodge`. The jacket prints are in body.js and the ski graphics in kit.js.
- After a chat it is your turn: give them what you hold, or ask them to the fire or to dance (`asksFor`, `askThem`). They keep a place for you and remember it the next time.
- A sweetheart is one person at a time, from Crew up. Some kindly say no, are asked only once and stay friends. It is a heart next to the name and warm words, nothing more, because children play. Keep it that way.
- Sweet talk (`SWEETS` in talks.js) is for somebody you have met: kind words and time together, never looks, bodies or touching. Some kindly say no and are not asked again. With a sweetheart it is only for them.
- Everything people say is written by hand. Elombe chose picked replies for everyone: no typing and no AI answers.
- A topic can be kept for people who know you well (`level`), a sweetheart (`heart`) or one person by name (`who`).

Prices, energy numbers, prints and who says yes are our own choices.
