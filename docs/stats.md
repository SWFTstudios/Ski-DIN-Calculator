# Play counts

Two kinds, in `public/stats.js` and `src/stats.js`.

| | Who is counted | What it leaves on the device |
|---|---|---|
| Cloudflare Web Analytics | Everybody | Nothing |
| PostHog and Google Analytics | Only someone of 16 or older who said yes | `steez-stats` (a random number), Google's `_ga` cookies |

## Switching on

The ids are in `vars` in `wrangler.jsonc`: `CF_BEACON`, `POSTHOG_KEY` (starts with `phc_`), `POSTHOG_REGION` (`us` or `eu`) and `GA_ID` (starts with `G-`). All are public. An empty one is off, and while PostHog and Google are both empty nobody is asked anything. Branch previews don't get them, so testing never lands in the real numbers.

In PostHog, switch on "Discard client IP data". In Google Analytics, leave Google signals off and turn off enhanced measurement, which would count page changes by their full address.

## The question

Asked once, on a later visit, when the ride is ready and nothing else is on screen: month and year of birth first, without a reason, then a yes and a no of the same size. A browser that sends Global Privacy Control isn't asked. Under 16 counts as no and isn't asked again. The switch is in the menu under Settings, Privacy.

## What is sent

Only the events and fields in `EVENTS` in `src/stats.js`: page, loaded, load_failed, menu, run, lesson, welcome. To add one, name it there and call `STATS.hit('name', { field })`. Values are numbers or short plain words. Never send anything a player typed.

The part of an address after the # can hold a sign-in code, a friend's name or a whole built world. So pages are counted by a fixed list of names, a mountain a player built is only "built", and Cloudflare's script isn't loaded at all when the address holds more than a plain page name.

PostHog's counts go through `/api/stats` on our own Worker, so PostHog gets no address of the player.
