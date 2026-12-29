# Languages

The game is written in English. `public/lang.js` swaps finished English words on the page for the player's language, with the English itself as the key. Where there is no translation, the English stays. The other languages are French, German, Spanish and Japanese, in `public/lang-fr.js`, `lang-de.js`, `lang-es.js` and `lang-ja.js`. Claude wrote all four, and no native-speaking rider has read them yet.

Players pick a language on the welcome, under Me, or in the pause menu under Settings, Language. Until they pick, the game follows their device if it speaks that language.

## If you are adding or changing words

Keep writing English, as before. There is nothing to import or wrap. A new or changed line shows in English everywhere until someone translates it. A few habits keep it translatable:

- Put a whole sentence in one string. `Land ${n} spins` is fine. `'Land ' + what + ' to ' + why`, glued from pieces of a sentence, is not.
- Don't reveal a line letter by letter or word by word as separate text. Put the whole line on the page and reveal it with CSS.
- Put `translate="no"` on anything a person typed, such as names.
- Words drawn on a canvas or into a video aren't on the page, so draw `LANG.t('Your words')`.
- Leave room. French, German and Spanish run about a third longer.
- Give an `<option>` a `value`.

Code that asks a label for its `textContent` gets the English back, so comparisons such as `if (el.textContent !== text)` keep working. `innerText` and `innerHTML` give what is on screen.

`LANG.id` is the language in use, and a `steez-lang` event says when it changed.

## The lines in the pause menu

Every page and tile in the pause menu has one line in `SAY` in `public/pausedeck.js`. Keep it under 55 characters, in words riders use, and clear to someone who has never skied: say what you do there, with at most one slang word. Translate it the way riders in that language talk, not word for word: "peuf" in French, "polvo" in Spanish, "メイク" for landing a trick in Japanese. `test/pause.test.mjs` fails if a page has no line or a line has no translation.

## Adding translations

    node tools/words.mjs fr                 what the main screens still show in English
    node tools/words.mjs fr --shots /tmp/s  and pictures of each, phone and desktop

Copy the lines it lists into `public/lang-fr.js`, English on the left, and do the same for the other languages. The script lists what the main screens show; on foot, in a contest and other moments of a ride need a look of their own.

- `#` is any number: `'# trails': '# pistes'`.
- `{0}`, `{1}` are any words: `'Press {0} to start': 'Appuie sur {0} pour partir'`. What they stand for is translated too, if it can be.
- `<1>…</1>` is the first bold word, key or link inside a sentence: `'No controller? <1>Use your phone</1>'`.
- `Back@stick` is the word Back inside the element whose id is `stick`, for a word with two meanings.

`test/lang.test.mjs` checks that no number, name or link gets lost.

## Adding a language

1. Its own name in `LIST` in `public/lang.js`.
2. `public/lang-<id>.js`, starting from a copy of the French one.
3. Its import and its line in `src/worker.js`.
4. If its letters need other sizes or line breaks, `export const css` next to the words, as in `public/lang-ja.js`.

A player only downloads the language they use, and it is kept for riding without a signal.

## What stays in English

- Trick names and trick callouts, because riders say them in English everywhere. Names of places, trails and outfits too.
- The privacy, terms, shared mountain rules and parent pages, and the sheets that ask for age and a parent’s permission. They don't load `lang.js`, or have no translation on purpose. Don't machine translate them: they are with a lawyer.
- The DIN and ski setup page. A wrong word about bindings could hurt someone, so it needs a person who knows both the language and bindings.
- For now: the story, texts and calls (being rewritten), the steps of the lessons and tricks, the film editor and the park builder.
