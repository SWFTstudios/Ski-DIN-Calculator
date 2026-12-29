# First Light

![Raven on the First Park starter course in morning light](first-light-run.jpg)

In Gear → Wardrobe → Skins, choose KIOSK · Raven, Cirrus, Spruce or Cobalt. Each outfit has a chest mark and back print. A shop top replaces that print and a competition bib temporarily covers it. These skins are game cosmetics with no shop product or inventory changes.

![Four wearable looks](first-light-skins.jpg)

In Graphics, select Corvid, Daybreak or Timber. Each has a top, base and ground mask for both sports. The illustration spans the ski pair. The ground can be recolored independently.

![Ski and board details](first-light-3d.jpg)

## World materials

* Open the First Park starter under the park builder and ride it at Morning in clear weather. Player-built snow parks use firstlight.webp on existing printable boxes, barrels, skirts and flags. Other courses keep park.webp.
* The sky dome blends in dawn.webp downhill at low morning sun angles. It fades with cloud and fog. Surveyed vistas, indoor runs, streets, northern courses and fantasy skies keep their own lighting and skyline.
* Two slots of the existing fir atlas use the new snow-covered tree. The existing ripstop fabric layer includes the reinforcement grid on shells and cargo pants.
* Groomed and powder surfaces share snowgrain.webp. Two 256-pixel normal maps take over from the generated normals after the image arrives. UV scales are 96 cm and 1.8 m. The boot print texture stays separate.
* The steel specular map repeats along box edges and rail supports. The raven is a print on gear, clothing and park props.

## Browser costs

These changes reuse the existing geometry. The app caches artwork on first request. The 1024-pixel material masters and PNG artwork in tools/firstlight stay outside the Worker. The wardrobe thumbnail atlas is 530,418 bytes for 193 pictures, down from 636,182 bytes before First Light. The local Chrome render of Raven on skis in First Park at morning requested six art files totaling 445,804 bytes. This is the art subset, not a full game download.

## Rebuild

Run from the repository root with @napi-rs/canvas 1.2.1 installed. For the final command install Playwright and its Chromium browser.

```sh
node tools/firstlight/materials.cjs
node tools/firstlight/surfaces.cjs
node tools/firstlight/bake.cjs
node tools/thumbs.mjs
```

The three PNG originals were generated with OpenAI image generation. The KIOSK wordmark comes from public/kiosk.webp. The original fir and fabric sheets in tools/firstlight/source are the game's pre-collection inputs. The older prints.webp in tools/firstlight is a proof. The game uses the compressed public/art/lightprints.webp.

## Rider fit

In Gear → Wardrobe, use Tops and Pants to set fit separately. Each slider has 21 positions, with Regular at the center. Fit changes the cut and motion of the fabric without changing the rider’s reach. Old outfits marked Extra baggy start at the roomy end until you adjust them.

Open a jacket or vest to see the shirt underneath. The full model adds a lining and joins the edges at the zipper and hem. Both layers use the same moving cloth simulation. Lightweight riders keep the outer silhouette and skip the second surface.
