# Laps (working name)

A phone-first web app for skiers and snowboarders. Live at https://ski-din-calculator.elombe.workers.dev

- **Mountain**: a 3D run you ride, with robot skiers and snowboarders. Push the steering pad up to start, then let go and the hill keeps you rolling. Up tucks, down brakes, sideways carves. Hold the other pad to load and release to pop. In the air the steering pad turns the body (sideways spins, up and down flip, diagonals go off axis) and the pop pad becomes the grab hand: push toward the nose, tail or either edge, slide to change grabs, and tap the same way twice for the bigger version. The menu switches sports, equips poles, mirrors the pads and restarts at a jump, rail or box.
- **Tricks**: 141 tricks and techniques with loopable chapters, progress, clips and related references.
- **Gear**: ski DIN calculator, boot and ski library, ski fit and binding setup.
- **Me**: your rider, attributes, bag of tricks and clips.

The app works without an account. Signing in with an emailed link or code saves the profile and gear (including height, weight and age if entered) to a Cloudflare D1 database. Profiles start private. Clips stay in the browser unless someone turns on backup or shows one on their profile. Hidden location details are removed on the phone before upload.

## Code

Plain HTML, CSS and JavaScript, no build step.

| File | What it does |
| --- | --- |
| `public/tricks.js` | Trick library, attributes and levels. One line per trick. |
| `public/rider.js` | The jointed rider, the motion for every trick, and the grab table: one line per grab, plus the dial that maps thumb directions to grabs |
| `public/freeride.js` | Player movement, feature contact, rotation and scoring. |
| `public/world.js` | Mountain, camera, park features, robots |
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
