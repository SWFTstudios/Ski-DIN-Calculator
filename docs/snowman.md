# Turning into a snowman

Stand still while it snows hard and snow piles up on you until you are a snowman. Any real movement breaks you out in a burst of snow.

- `public/snowman.js`. `icing()` counts how far along you are in `p.iced`, 0 to 1. `WHOLE` is the seconds it takes in the hardest snow (80). A storm takes about 80 seconds, ordinary snow about 4 minutes, and mist never does it.
- `makeSnowman()` builds the three balls around the real rider. They start at the size of the body and swell, so the clothes disappear under them bit by bit. Twigs, coal and the carrot come last.
- `snowIn()` in `world.js` runs it for you, split screen, and the computer riders. Friends and replays get `p.iced` through `net.js` and only show it.
- A roof stops it. So does moving, hopping, sitting down, standing up, throwing or any gesture. Small idle movements stop by themselves once the snow holds you (`habits.js`, `handling.js`).
- People at the base (`basefolk.js`) do not turn into snowmen.
