# Laps (working name)

A phone-first web app for skiers and snowboarders. Live at https://ski-din-calculator.elombe.workers.dev

- **Mountain**: one run of about a kilometre and 190 m of drop, from the start to the lodge, with jumps in three sizes, rollers, a side hit, a step-down and nine rails and boxes. Push the steering pad up to start, then gravity takes over. Up tucks, down brakes, sideways carves. Tap the other pad to pop. Its grab names show faintly on the snow and light up in the air, where that thumb is the grab hand and the steering thumb turns the body. On rails a balance bar appears: keep the dot in the middle. Robot riders use the same physics, come and go, and leave you room. The menu switches sports, equips poles, mirrors the pads and drops you in above any feature.
- **Keyboard**: on a computer, WASD moves the body (carve and tuck, then spin and flip in the air), Space pops, and one press of an arrow pops and grabs (before a jump it waits for the lip). Standing still or walking, the arrows look around. 1 to 4 or C change the camera, B does your boots, F steps out of the skis so you can walk, H lists every key. Phones have the camera, boots and skis in the ride menu.
- **Tricks**: 233 tricks and techniques, filtered by trick type, obstacle, grab, spin size and more, with loopable chapters, progress, clips and related references. **Body position** gives a cue for head, shoulders, arms, core, hips, knees and ankles at each moment of a trick, freezes the 3D rider there, lights up the part you tap and shows its joint angles.
- **Gear**: ski DIN calculator, boot and ski library, ski fit and binding setup.
- **Me**: your rider, attributes, bag of tricks and clips.

The app works without an account. Signing in with an emailed link or code saves the profile and gear (including height, weight and age if entered) to a Cloudflare D1 database. Profiles start private. Clips stay in the browser unless someone turns on backup or shows one on their profile. Hidden location details are removed on the phone before upload.

## Code

Plain HTML, CSS and JavaScript, no build step.

| File | What it does |
| --- | --- |
| `public/tricks.js` | Trick library, attributes and levels. One line per trick. |
| `public/find.js` | Search, filters and sort orders. Works out each trick's type and obstacle from its line in `tricks.js`, so new tricks file themselves |
| `public/rider.js` | The jointed rider, the motion for every trick, and the grab table: one line per grab, plus the dial that maps thumb directions to grabs |
| `public/stills.js` | The still under each body-position tip: which side it is taken from and what is drawn on it. `snapshot()` in `world.js` takes it |
| `public/pov.js`, `headcam.js` | The helmet view: what the rider looks for, and how the head, neck and eyes move to find it |
| `public/body.js` | The rider's smooth body, sculpted once per size and bent by the joints in `rider.js` |
| `public/kit.js` | Helmet, goggles, mitts, boots, bindings, skis and board. |
| `public/wear.js` | Hats and extras: beanies, caps, bags, chain, scarf, fox tail and the rest |
| `public/wardrobe.js` | The list of every skin and piece. Add one here, then run `node tools/thumbs.mjs` to redraw its picture |
| `public/coach.js` | Body position cues for each phase, for skis and snowboard |
| `public/freeride.js` | The ride physics in metres, seconds and kilograms: gravity, drag, friction, pops, landings, rail balance, scoring, and the robots' decisions |
| `public/keys.js`, `keys.css` | Keyboard riding: turns held keys into the same signals as the two pads, plus the shortcuts, hint bar and key list |
| `public/views.js` | Free Ride cameras: first person, near, middle and far |
| `public/course.js` | The shape of the mountain: slope, bends, every jump and rail. Add a feature with one line in `MOUNTAIN`. |
| `public/mountain.js` | How the mountain looks: snow, trees, peaks, lift, lodge. Everything is drawn in code, no image downloads. |
| `public/world.js` | The 3D stage: camera, demos, snow spray, robots |
| `public/hub.js`, `hub.css`, `clips.js` | App screens and on-device clips |
| `public/gear.html`, `app.js`, `styles.css` | Gear page |
| `src/api.js` | Accounts: sign-in, saved data, public profiles |
| `public/account.js`, `sync.js` | Sign-in screens, and joining changes from two devices |
| `src/safety.js` | Reports, blocks and takedowns. Three signed-in people reporting a clip hides it until the owner decides. |
| `public/safety.js`, `review.html` | The report and block screens, and the owner's reports page |
| `src/clips.js` | Clip uploads, limits and who may watch. Files are in the private `laps-clips` R2 bucket. |
| `public/cloud.js`, `strip.js` | Resumable backup, and removing location details from videos |
| `public/din.js` | DIN chart and maths |
| `public/gear.js` | Ski and boot library. One line per brand. |
| `public/sw.js` | Offline support. Add new files to its list and to `src/worker.js`. |

Test with `node --test`. Deploy with `npx wrangler deploy`. After adding a file to `migrations/`, first run `npx wrangler d1 migrations apply laps --remote`.

To try sign-in locally, run `npx wrangler d1 migrations apply laps --local`, then `npx wrangler dev`. Emails are printed, not sent.

Sign-in emails come from `MAIL_FROM` in `wrangler.jsonc`. That domain must be onboarded in Cloudflare under Email Service, Email Sending.

The gear library mixes current retail listings with past seasons and is not complete. DIN results are a guide: have a shop test the bindings.

## Becoming the owner

The reports page is at `/review.html`. Whoever enters the one-time owner code becomes an owner. To make a new code, pick a long random one, then store its SHA-256 (never the code itself):

```sh
npx wrangler d1 execute laps --remote --command "INSERT OR REPLACE INTO settings VALUES ('owner_code', '<sha256 of the code>')"
```
