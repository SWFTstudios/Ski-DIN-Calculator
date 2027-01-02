# The photo and video editor

"Photo editor" in the menu. It opens photos and videos from the game or from your device, and everything stays changeable: an edit is a small document next to the untouched original.

## Where it opens from

- Menu, More, **Photo editor**, and the Film section.
- Pause, **Look around**, **Take a photo**: the photo opens in it at once.
- A replay: take a photo, then **Edit photo**. A saved video has **Edit colors and more**.
- The Me tab, on the clips page and on each of your clips, and the friends page.

## The files

| File | What it does |
| --- | --- |
| `public/darkroom.js` | The screen: tools, panels, layouts, history, sharing. Loads only when opened. |
| `public/develop.js` | Light, color, looks and lens blur, on the graphics card. |
| `public/retouch.js` | What an edit holds (`clean`), selections, repairs, layers. |
| `world.js`, `expose` and `moment` | Takes the photo. |

Places in an edit are shares of the whole photo and sizes are shares of its longer side, so a crop or a bigger export never moves anything.

## Why the photos look more real

- A photo is drawn up to 16 times, each moved by less than a dot, and averaged. That smooths edges and branches. A slow device stops after about four seconds with fewer. Computers also turn on the best shadows for the photo.
- Photos from the game carry a map: how far away everything is, and where the rider is. That gives a blur like a real lens, and one-tap selections for Rider, Sky, Background and Distance. It also lets words sit behind the rider. Other photos have no map, so those tools are left out.
- The looks copy what cameras do: gentler blue, softer highlights, grain, a little glow, darker corners. "Real camera" is on when a game photo opens.

## Phone, computer, and your own layout

Phones get the picture on top, sliders below and tools at the thumb. Wider screens get the tools on one side and the panel on the other. Big ones also get looks and history in a column. Under More you choose Easy or Everything, which tools show and in what order, the side of the panel, and big sliders.

## Sharing and keeping

Sharing makes the file at full size, then sends it to another app, downloads it, adds it to your clips, or shows it to your friends through the feed that was already there (`docs/friends.md`). Nothing is uploaded until you choose that. The newest 30 photos and 4 videos stay on the device (`laps-darkroom` in IndexedDB).

Words can be written on a photo. Friends could already share any picture, so this opens nothing new, and a shown clip can still be reported.

## Good to know

- The game's stylesheet gives every dialog a layout, so `#darkroom` has to hide itself when closed.
- The editor keeps its clicks and keys from reaching the game's own listeners.
- Words inside the editor are in English only so far, like the film editor. The menu and its doors are translated.
- Not tried: a real iPhone or Android phone, Safari, a real graphics card at full size.
