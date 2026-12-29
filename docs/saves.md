# Saved games

The game you are in is always kept as you play. A **save** is a copy of it that you can go back to. The page is Menu, Saved games (`savesui.js`), the keeping is in `saves.js`.

- **Yours**: up to 20, with a name if you like. The game never deletes them.
- **Auto saves**: one on each new day and after each step of the story, the newest four.
- **Before you went back**: going back to a save first keeps the game you were in, the last two.
- **New game**: keeps the old game among your saves, then starts day one with no story, cash, skills, bought gear or friends.

## What is in a save

Your progress: `FIELDS` of the rider (`S` in `hub.js`) and `KEYS` in the browser's storage. If you add something that is progress in the story or the pocket, add it there, or going back will not undo it. Settings, controls, your body, your own skis or board, ticked off tricks and films are not in it and never change.

## How going back works

The save is put aside in `steez-load` and the page loads again. `SAVES.start` is the first thing `hub.js` runs, so nothing of the old game can write over it. The account is brought up to date before that, so it sees the change as yours and takes it over. Saves themselves stay on the device, like cash does.
