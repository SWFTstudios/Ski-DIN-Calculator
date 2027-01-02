# Split screen, and moving a group

`public/party.js` runs it, `public/split.js` moves and films everyone, `public/seatmenu.js` is the menu each player has, `public/votes.js` and `src/vote.js` count votes.

## A menu each
- Menu on a controller, Escape on the keyboard, or the Ⅱ button on a phone opens your own menu in your own pane. Only your rider stands still while it is open. The same happens while you calibrate, or when your phone or controller drops out.
- In it: your camera (view, how fast you look around, up and down, shake), your controls (steering, button layout, vibration, calibrating) and going somewhere (the top, next to a friend, the top of a lift or a trail).
- Kept on this device per controller, phone or keyboard, in `laps-seats`. The ride on your own keeps its own settings.
- A phone shows the same rows as big buttons. A new row in `seatmenu.js` turns up in both places by itself.

## The host
The first player who is still connected. Only they find "Pause for everyone" and "Move everyone". Online it is whoever started the group, and while they are away the one who has been there longest.

## Votes
- The host picks a mountain and everyone has 30 seconds. The rule is the host's: everyone agrees (to start with), more than half, or the host decides. Somebody who doesn't answer hasn't said yes.
- Left and right on the D-pad answer, or N and Y, or the buttons.
- Online the server counts (`src/room.js`: `move`, `ballot`, `rule`), and a yes sends the same `drop` as lining up. Lining up is a vote too when it would take someone to another mountain. Going somewhere by yourself never needs one.
- `test/votes.test.mjs` holds the two counts together.

## Free roam
Up to four riders anywhere on the mountain. `roamview.js` draws the ground and trees round each of them. Hold Pop at the bottom of a lift to ride up alone. The crowd at the base follows the first player only.
