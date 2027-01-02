# Play counts

In `public/stats.js` and `src/stats.js`, and plain sums in `src/tally.js`.

| | Who is counted | What it leaves on the device |
|---|---|---|
| Cloudflare Web Analytics | Everybody | Nothing |
| Visits to apps (`/api/tally`): totals a day of front page visits, presses on "Get the app" and "Join the beta testers", and first openings as an app. Shown on `/review.html` | Everybody, on the real site only | `steez-kept`, so an app is added once |
| Google Analytics on the front page | Everybody, unless they said no in the game or send Global Privacy Control | Google's `_ga` cookies |
| PostHog and Google Analytics in the game and on the other pages | Only someone of 16 or older who said yes | `steez-stats` (a random number), Google's `_ga` cookies |

## Switching on

The ids are in `vars` in `wrangler.jsonc`: `CF_BEACON`, `POSTHOG_KEY` (starts with `phc_`), `POSTHOG_REGION` (`us` or `eu`) and `GA_ID` (starts with `G-`). All are public. An empty one is off, and while PostHog and Google are both empty nobody is asked anything. Branch previews don't get them, so testing never lands in the real numbers.

In PostHog, switch on "Discard client IP data". In Google Analytics, leave Google signals off. Google Tag Manager's GTM-W944ZQVZ is the same Google tag as G-PT6RJ1W8XK. `public/home.html` holds its snippet, so that everyone on the front page is counted (Elombe's choice, 2027-01-02) and Google's own tag test finds it. There `STATS.hit` sends its events through that tag too. Don't add the snippet to other pages.

## The question

Asked once, on a later visit, when the ride is ready and nothing else is on screen: month and year of birth first, without a reason, then a yes and a no of the same size. A browser that sends Global Privacy Control isn't asked. Under 16 counts as no and isn't asked again. The switch is in the menu under Settings, Privacy.

## What is sent

Only the events and fields in `EVENTS` in `src/stats.js`: page, loaded, load_failed, menu, run, lesson, welcome, click, get_app, app_added. A button or link with `data-count="get-mac"` counts its own clicks, no script needed. To add one, name it there and call `STATS.hit('name', { field })`. Values are numbers or short plain words. Never send anything a player typed.

The part of an address after the # can hold a sign-in code, a friend's name or a whole built world. So pages are counted by a fixed list of names, a mountain a player built is only "built", and Cloudflare's script isn't loaded at all when the address holds more than a plain page name.

Google's script runs in an empty hidden page, `public/count.html`. With enhanced measurement on, as it is by default, it would report links, forms and full addresses by itself; in there it finds nothing. It counts one page view when it starts, which is why `startGoogle` names that page after the first one and `hit` doesn't send it again.

PostHog's counts go through `/api/stats` on our own Worker, so PostHog gets no address of the player.
