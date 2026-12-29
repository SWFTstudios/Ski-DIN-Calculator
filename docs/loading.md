# The loading screen

Until there is a mountain to ride, pictures from the game fade in and out over the whole screen, with a bar that shows how far along it is. The code is `public/loading.js` and `loading.css`, its markup is at the top of `index.html`.

- **The bar is real.** The first 70% counts the files that arrived against how many it took last time on this device. The rest are the steps of `start3d()` in `hub.js`. The screen goes once the first 3D picture has been drawn (`drawn` in `world.js`).
- **A lost file is asked for again.** Everything the start can't do without is named in `PARTS` in `hub.js` and tried three times. A script the start waits for must be in that list, `test/loading.test.mjs` checks it.
- **If that doesn't help the page starts over by itself**, twice at most, and only on the ride. After that it says what went wrong in plain words, with **Try again**. The small print under the buttons is the real error, ask for it when somebody reports a problem.
- **When a phone takes the 3D away** in the middle of a ride and doesn't give it back within 4 seconds, the same screen comes up with **Try again**.

Before this, any error at all while starting ended in "3D isn't available in this browser", which was hardly ever true.

## Pictures

Square, 1280 pixels, in `public/art/load-<name>.webp`. Names are in `PICTURES` in `loading.js`, and every file is also in `src/worker.js`. Each launch starts with the next one. Keep the bottom fifth calm, the words stand there. `node tools/doorshots.mjs loading` takes them again.
