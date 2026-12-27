# Time going by

Elombe asked on 2026-12-27 for time to pass while you play alone, morning to evening to night and back, "kind of like how GTA is", with a place to stay where you can rest to make it go faster and save.

- `public/clock.js` is the clock, only numbers. A day lasts 48 minutes of play. The time is one number, `S.clock`, the game minutes since midnight before day one, and it only goes up.
- `public/clockui.js` moves it (`tick`, from `hud` in hub.js), keeps it on the device every 15 seconds and in the account every 5 minutes, and is the bed you rest in.
- `gameTime()` in hub.js is what everything else asks: `{day, hour, now, part}`, or null where time stands still: lessons, contests, races, split screen, groups and the builders. `part` is morning, day, evening or night.

**Light.** `S.time` unset means 'go', the light follows the clock. Any time picked under Mountain, Weather and light holds the light, and the clock runs on. `airAtHour` in weather.js mixes the light of two times of day, and the sun travels. Places with a light of their own (Ruka by night, halls, the city, made-up worlds) keep it. So do groups and lessons, which stay at midday.

**Night.** Lamps and lit windows are built into the mountain, so night needs a rebuild of about a fifth of a second. It happens when you stand still for two seconds, at the top of a run, or while you rest, never while you ride. Until then it stays dusk (`litHour`). The far mountains and the long shadows are painted again a little at a time.

**Resting.** Every lodge has a bunk that is yours (`KIT.bunk` in inside.js). Stand by it and choose Rest: morning, midday, evening or night. The screen goes dark while the clock runs on, you wake with full energy, and the game is saved. Computer people leave the bed alone.

A recording keeps the hour it was made at, so a replay has the same light.
