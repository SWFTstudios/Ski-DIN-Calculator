# Inside the lodges

Elombe asked on 2026-12-27 to walk inside the buildings: open a door by hand and find things and people doing stuff in there. Every lodge at the bottom of a mountain has one room, in four sizes (34, 28 and 20 m wide, and the 12 m hut). Other buildings are still closed.

- `public/inside.js` is the room without any drawing: its measures (`shell`), what stands in it (`furnish`, `KIT`), the walls and places people use, the floor height (`deckAt`), the door (`makeDoor`) and the camera limit (`clip`).
- `public/insideview.js` draws it. A room is made a little at a time when you come within 60 m, shown within 38 m and thrown away when you leave. Its light is baked into the corners of the shapes, so a room costs no lamps. Its walls face inwards, so the windows show the real mountain. The false window pictures outside are hidden while the real room shows.
- `public/villageview.js` leaves the hole for the door in the lodge front.

How it behaves:

- A button says "Pull the door open" from outside and "Push the door open" from inside. Walking up against the door opens it too. Skis and boards in your hands are put down first. The door falls shut after about three seconds and never on anyone.
- People have their own crowd inside, 5 to 30 of them by lodge size and fewer on phones. They walk through the same door between the two crowds (`gate` and `join` in basefolk.js).
- You sit, warm your hands, eat, talk and dance with the same buttons as outside (hangout.js). The gear shop is Sal's counter inside.
- With your back to a wall the camera goes up instead of into your face. At the door it looks in through the glass.
- With friends online you see each other inside, but the computer people in the room are each player's own.
- One bed in every lodge is yours. Resting in it is in [time.md](time.md).
- There is no room in split screen, lessons, replays or the indoor park.

To add a piece of furniture: give it a size and places in `KIT`, put it somewhere in `furnish`, and draw it in the same name in insideview.js. `test/inside.test.mjs` fails if a place is inside something or cannot be walked to.

The measures of the rooms, the number of people and the names on the signs are our own choices. The bar serves cocoa only, because children play.

![The door, walking in, the fire and the big room](inside.webp)

Second Chair, the shop in a building of its own, is in [shop.md](shop.md).
