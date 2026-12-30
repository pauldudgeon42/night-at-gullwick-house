# Night at Gullwick House

A point-and-click mystery for the Mac. Lady Gullwick is selling her treasures on Saturday, and until then one vanishes every night at nine o'clock, when the lights go out. You are Tess Arkwright, and you have until the ferry leaves to work out **who** took it, **what tool** they used, **where** it's hidden and **why**. The answer is different every time.

## Playing it

- **Mac app:** on GitHub, open **Actions → Gullwick House**, pick the newest run and download **Night-at-Gullwick-House-mac** under Artifacts. Unzip it, open the `.dmg` and drag the game into Applications. The first time, macOS says it can't check the app. Click **Done**, then **System Settings → Privacy & Security → Open Anyway**.
- **In a browser:** open `index.html`. Nothing to install, and no internet needed.
- **From the code:** `npm install`, then `npm start`.

## How a week works

Behind the five thefts is one person: **the Magpie**. For four nights they slip a letter into somebody's coat, wire a clockwork timer to the fuse box and let that guest do the stealing. On the fifth night nobody will fall for it, so the Magpie has to steal the last treasure alone.

1. Search the eight rooms. Nothing marks what's worth a look, so use your eyes. Looking, asking and walking use up minutes. Plenty of what you can tap is only there to be poked at: that's free, and some of the lamps have switches.
2. Question the guests. Everyone tells the truth about what they saw and heard. The thief lies about where they were, and from night 2 somebody else does too, to hide something silly. You can also show anybody the clues you've found, or just talk. What they say depends on the clue, on who they are, on what it has to do with them and on which night it is, and nobody says the same thing twice in a week until they've run out of things to say.
3. In the notebook, pin two clues together. If one proves or disproves the other, names cross themselves off. A connection is also what lets you **put something to a guest**: catch them in a lie, tell them they're in the clear, or ask how they come to fit the evidence. Somebody you've proved right usually has something for you.
4. Make your accusation. A wrong answer costs one of three candles, but you hear how many parts were right.
5. Keep the **Magpie's page** up to date. Each timer gives away one thing about them (hair, height, hand, scent or where they come from), and gossip helps too: the Magpie never points at the real thief.

Solve a night and you either take a gadget for the rest of the week, or let the thief go home in exchange for what they know. From night 3 you can seal a name in an envelope and see on Saturday whether you were right all along. Later nights add a twist: lights out, a planted clue, an early ferry, a locked room or restless guests. **Relaxed run** has no clock and no penalty for wrong guesses.

Every run has a **case number** (in the menu). Give it to a friend and they get exactly the same week.

There are three ways to play: against the clock, with a **gentler clock** (more minutes and five candles), or **relaxed**, with no clock at all. If a timed week gets too tight, the menu has *Give me more time*. On a first night, Tess's notes point the way until you've got the hang of it.

## For whoever changes the code

Plain HTML, CSS and JavaScript, with no frameworks and nothing to build.

| File | What it does |
|---|---|
| `js/data.js` | The guests and everything they say, the rooms, tools, hiding places, treasures, gadgets and twists. Start here to change the words. |
| `js/case.js` | Plans a whole week from a case number, and works out what a set of clues proves. No page code, so tests can run it. |
| `js/art.js` | Finds the picture for each guest, clue and object, and draws the button icons |
| `js/scenes.js` | Puts a room together from its light layers and tonight's variations |
| `js/lights.js` | Flickering candles, faulty lamps, the fire, rain, lightning, dust and drips |
| `js/rooms.js` | Which room pictures exist. Written by `art-src/rooms/finals.py`. |
| `js/examine.js` | Evidence seen close to: which picture belongs to which clue, Tess's pencil notes, leaning in, turning things over |
| `js/evidence.js` | Which corner of a room each close-up shows. Written by `art-src/rooms/closeups.py`. |
| `js/talk.js` | Conversations as you see them: the guest standing in the room, their changing face and blinking, the panel, the pause in a confrontation |
| `js/cast.js` | Which face goes with which line for each guest, and how quickly they move. It never knows who did it. |
| `js/guide.js` | Tess's notes: a line of help at a time for a new player. Each one stops for good once the player has done the thing it's about. |
| `js/lines.js` | Everything the guests can say about a clue, each other, themselves and your connections. Only words, with the face that goes with them |
| `js/dialogue.js` | Which of those lines comes next: what can be asked, what a connection lets you challenge, and what isn't said twice. It never looks at who did it |
| `js/outline.js` | The outline of every guest in every room, so pressing any part of them starts a talk. Made by `art-src/people-and-props/outline.py`. |
| `js/house.js` | The house map: the cutaway picture, where each room sits on it, and the doors that open when you walk somewhere. The room positions are written by `art-src/rooms/house.py`. |
| `js/closeup.js` | The close-up view the puzzles and the evidence are built on. It stops everything it started as soon as you step away. |
| `js/puzzles.js` | The drawer lock, torn letter, cipher wheel, piano and fuse box |
| `js/music-title.js`, `js/music-house.js` | The music as recordings, fetched only when wanted. Written and played by `art-src/music/music.py` with the MuseScore General sound font (MIT licence) |
| `js/audio.js` | Rain, thunder and effects, made in code apart from a few recordings, and the player for the music |
| `js/rain.js` | Those recordings, all public domain (CC0): real rain on a window, for the glasshouse and the boathouse, and real waves for the boathouse |
| `js/game.js` | Screens, clock, notebook, accusations, saving |
| `img/` | The finished pictures |
| `art-src/` | The scripts that made them, using Blender. Not needed to play or change the game. |
| `desktop/main.js` | The Mac app window |

### Tests

| Command | What it checks |
|---|---|
| `node tests/case-test.js 500` | 500 random weeks: every case has exactly one answer, can be solved, and no true clue ever rules that answer out |
| `node tests/play-test.js` | Plays the game in a browser: a won week, a lost one, every puzzle, every twist and small screens |
| `node tests/notebook-test.js` | The notebook: reading is free, connections are kept and explained, your own marks stay apart from the evidence, older saves still open, and nothing is given away |
| `node tests/puzzle-test.js` | The puzzles: every moving part answers to the real puzzle, progress is kept when you step away, nothing is given twice, and they work by mouse, touch and keyboard |
| `node tests/examine-test.js` | Evidence close-ups: every clue shows its own picture and nothing that contradicts it, looking again is free, and they work by mouse, touch and keyboard |
| `node tests/talk-test.js` | Conversations: costs and answers are right, asking again is free, a guest's face never gives anyone away, and nothing is left open when somebody moves |
| `node tests/dialogue-test.js` | A thousand made-up nights of conversation without a browser: every line can come up, nobody repeats themselves, nothing depends on who did it, and nobody can be challenged without a connection |
| `node tests/scene-test.js` | Walking from room to room when the pictures are slow: the room, its name, its guest and its spots always change together, and nothing is left over from another night |
| `node tests/guide-test.js` | Tess's notes: 600 first nights followed in code, one followed with real presses, never over anything that can be pressed, and gone for good once they're not needed |
| `node tests/regress-test.js` | One check for each fault the final QA found (`docs/qa-report.md`), so none of them comes back. Name a part to run just that one, for example `node tests/regress-test.js accuse`. |
| `node tests/map-test.js` | The house map and the shelf along the top: right rooms, floors and walking times, no gadget news without the gadget, and nothing covering anything else on nine screen sizes |
| `node tests/picture-test.js` | Every clue has its own picture and none are missing |
| `node tests/sound-test.js` | Rain is a steady wash with no knocking in it, quieter in the closed rooms and stronger in the glasshouse and the boathouse. Thunder follows its lightning, stays within what speakers can play, and everything stops when sound is off or the window is hidden. |
| `node tests/lights-test.js` | Every room picture exists. Lamps flicker, always come back, never flash more than three times a second, and stay still when the Mac asks for reduced motion. |
| `node tests/playtest-test.js` | One check for each fault three blind playtesters found over a full week each: pictures, labels, suspects and letters that disagreed, and words covered up on a phone |
| `node tests/spell-test.js` | Spelling of every line, against a British dictionary (needs `hunspell` with `en_GB`) |
| `npm run smoke` | The desktop app starts |

The play, notebook, puzzle, examine, talk, map, picture and lights tests need Playwright. Changing `case.js`, or adding guests, tools or rooms, changes what existing case numbers produce. A saved week remembers which rules it was started under (`RULES` in `case.js`), so when they change, keep the old way working for weeks in progress.

## Credits

The fonts (IM FELL Double Pica, Alegreya, Gochi Hand, Courier Prime) are free under the SIL Open Font License; see `fonts/LICENSE.txt`. The guests were modelled starting from [MakeHuman](http://www.makehumancommunity.org/)'s bodies and clothes, which its makers have released under CC0. All the pictures were made for this game.
