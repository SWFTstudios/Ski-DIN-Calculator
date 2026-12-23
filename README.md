# Ski DIN calculator

Work out a ski binding release setting from weight, height, age, how you ski and boot sole length, then check that boots, skis and bindings fit together.

Open `public/index.html` in a browser. There is no build step, and entries and photos stay on the device.

- `public/din.js`: the release chart and photo-measuring maths, with no page code
- `public/gear.js`: ski and boot brand and model names for the pickers
- `public/app.js`, `public/styles.css`: the page
- `node --test`: runs the tests
- `npx wrangler deploy`: publishes to Cloudflare Workers (`src/worker.js` serves `public/`)

The result is a target for the binding's scale. It does not replace a shop torque test, and the binding maker's manual wins if it differs.
