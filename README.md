# Laps (working name)

A phone-first web app for skiers and snowboarders. Live at https://ski-din-calculator.elombe.workers.dev

- **Mountain**: a 3D run you ride, with robot skiers and snowboarders. Use the joystick to steer and change speed. Toggle Auto steer for free riding. Pop on open snow or choose a trick for a matching feature.
- **Tricks**: 81 tricks and techniques with loopable chapters, progress, clips and related references.
- **Gear**: ski DIN calculator, boot and ski library, ski fit and binding setup.
- **Me**: your rider, attributes, bag of tricks and clips.

Everything a person enters, clips included, stays in their own browser. There are no accounts and nothing is uploaded.

## Code

Plain HTML, CSS and JavaScript, no build step.

| File | What it does |
| --- | --- |
| `public/tricks.js` | Trick library, attributes and levels. One line per trick. |
| `public/rider.js` | The jointed rider and the motion for every trick |
| `public/world.js` | Mountain, camera, park features, robots |
| `public/hub.js`, `hub.css`, `clips.js` | App screens and on-device clips |
| `public/gear.html`, `app.js`, `styles.css` | Gear page |
| `public/din.js` | DIN chart and maths |
| `public/gear.js` | Ski and boot library. One line per brand. |
| `public/sw.js` | Offline support. Add new files to its list and to `src/worker.js`. |

Test with `node --test`. Deploy with `npx wrangler deploy`.

The gear library mixes current retail listings with past seasons and is not complete. DIN results are a guide: have a shop test the bindings.

