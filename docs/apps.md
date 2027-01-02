# The Mac, Windows, iPhone and Android apps

One game, five places. `public/` stays the only copy of the game; the website serves it, and each app carries a copy made by `app/build.mjs`. Nothing about the game is written twice, so a new trick or mountain is in every app the next time they are built.

| | Where | What it is |
|---|---|---|
| Copy of the game | `app/build.mjs`, `app/shell.js` | Copies `public/`, voices and lettering into `app/www/` and puts `shell.js` first on every page |
| Mac and Windows | `app/desktop` | Electron, one window |
| Android | `app/android` | One activity with the phone's web view, Android 10 and later |
| iPhone and iPad | `app/ios` | One screen with the phone's web view, iOS 16.4 and later |
| Name, version, website | `app/app.json` | The app id (`com.swftstudios.ride`) can't change once a store has it. The name can. |

## How it works
- The game's files come from inside the app, so riding works without a signal.
- Only `/api/` (sign-in, saves, riding online, purchases) and films in the website's store go to the internet. On Mac, Windows and Android the page keeps the website's own address, so nothing there differs from a browser. An iPhone app can't do that: its page is at `steez://app`, and the app asks the website on its behalf.
- `window.STEEZ_APP` is `'mac'`, `'windows'`, `'ios'` or `'android'` before any other script runs. On the website it doesn't exist.
- Links to other sites open in the player's own browser.
- An app has the game as it was when the app was built. It doesn't show "New update"; new versions come as a new app.

## Building
`.github/workflows/apps.yml` builds all four, starts each one on a real Mac, Windows, a pretend Android phone and a pretend iPhone, and checks the mountain, sound, saves, account and riding online. It runs when `app/` changes, or by hand: Actions, Apps, Run workflow. The files are on the run's page for two weeks.

On your own computer: `cd app/desktop && npm ci && npm run game && npm start`.

## Still needed before selling
- **Mac:** an Apple Developer certificate, and Apple's check of the download (notarizing). Until then a Mac says it can't check the app, and you open it from System Settings, Privacy & Security.
- **Windows:** the Microsoft Store, or a signing service. Until then Windows shows a blue warning first: More info, Run anyway.
- **iPhone:** an Apple Developer account. Without it the app only runs on a pretend iPhone.
- **Android:** a Play Console account and a signing key that is kept safe forever. `ANDROID_KEYSTORE`, `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS` turn on signing for `gradle bundleRelease`. The test download is signed with a throwaway key, so remove an old one before installing a new one.
- **Stores:** unlocking the full game inside the phone apps has to be offered through the store's own payment, which is not built.
- The icon is 512 pixels and stretched to 1024 for the iPhone; it needs a sharp one.
