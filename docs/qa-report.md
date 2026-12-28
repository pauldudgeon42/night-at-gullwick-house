# Night at Gullwick House: final QA report

Seven AI testers played the version before these fixes (commit `0c6b990`). A beginner, an expert and a phone player saw only the screen. The others checked the rooms, keyboard and reading aids, saving and puzzles, and tried to break things. Every fault below was confirmed, fixed on its own, and given a test that fails on the old version where that was possible.

**Severity.** *High*: hides part of the game, blocks a player or loses progress. *Medium*: misleads or annoys. *Low*: polish.

**Tests.** `regress X` means `node tests/regress-test.js X`. Results of the last full run are at the end.

## Fixed: High

| # | Issue | Steps to reproduce | Expected | Actual | What was done | Verified by |
|---|---|---|---|---|---|---|
| 1 | The question that catches a liar was invisible | Prove a guest lied, then talk to them | A bright "That wasn't true, was it?" | An empty gap; pressing it worked. A style name was used twice | Renamed the clashing styles (`8c1c225`) | `regress styles` |
| 2 | Guest statement pages were covered by a stretched photo and tape | Notebook, press any statement | A readable card | A giant strip over the words | Same cause, same fix (`8c1c225`) | `regress styles` |
| 3 | Clue dots opened something else | Kitchen, press the middle of the "Kitchen slate" dot | The slate | The kitchen range | Small things now lie above big ones; all 147 dots checked (`cd7ba3d`) | `regress reach` |
| 4 | A double-click chose things unseen | Double-click "Go on" after a win | The reward page | A gadget was taken and the next night began | The second half of a double press is ignored on anything new (`4dae0b6`) | `regress twice` |
| 5 | Tab reached buttons behind an open page | Lose a run, press Tab, then Enter | Nothing behind the page works | A lost run could be won, or a case counted twice | What's behind is switched off (`19726ef`) | `regress behind` |
| 6 | The end of the night swept things away | Make a wrong accusation that uses up the clock | Time to read the answer | It vanished after 1.6 seconds, and could open over the title | The late page waits, and the notebook stays open (`1cc128f`) | `regress whistle` |
| 7 | One press replaced a week in progress | Title, "New run" during a run | A question first | The old week was gone | A warning first, and a new run page (`ab6b5a5`) | `regress start` |
| 8 | The first night taught nothing about the notebook | New run, skip "How to play" | Help with one deduction | The beginner won with 31 clues and no connections | Tess's notes lead to one clue, one comparison and one name crossed off, then stop (`271724e`). They now mention the fuse box (`ccc1077`) | `guide-test`, 600 first nights |
| 9 | "Connect these two" was off the page | Small window or phone, choose two clues | The button in sight | Below the edge, no sign of more | It sits in the bar under the book (`876aa10`) | `regress join` |
| 10 | The accusation button was off the page | Night 2 or later | The button in sight | Below the edge | A bar that stays in sight (`3bc471e`) | `regress accuse` |
| 11 | Lights-out nights couldn't be played by touch | Phone, lights-out night, drag a finger | The torch follows | The page scrolled instead | The torch follows a finger (`c853a86`) | `regress torch` |
| 12 | Puzzles were too small on small screens | Phone on its side, torn letter | Everything reachable | Buttons lay over the pieces | New layout for short and narrow screens (`2ff51f0`) | `regress tight`, 8 screens |

## Fixed: Medium

| # | Issue | Steps to reproduce | Expected | Actual | What was done | Verified by |
|---|---|---|---|---|---|---|
| 13 | The room went dark or showed old guests for a moment | Walk to a room not yet loaded | No blank screens | An empty or stale picture | The doors stay shut until the picture is ready (`f537d73`) | `scene-test` |
| 14 | Night 2 was a cliff for slower players | Play night 2 without hurrying | A gentle rise | The hardest clock of the first three nights | Twenty more minutes; the cases are the same (`4a4e2ce`) | `case-test` |
| 15 | No way to ease the difficulty | Run short of time | A choice | Timed or no clock at all | A gentler clock with five candles, and "Give me more time" in the menu (`ab6b5a5`) | `regress start` |
| 16 | The same wrong accusation could be paid for twice | Accuse, get it wrong, press again | A warning | Another candle gone | Repeats are blocked, and "None of it is right" crosses all of it off (`3bc471e`) | `regress accuse` |
| 17 | The red hair looked golden | Find the hair clue | Copper red, as described | Straw yellow | Recoloured in four pictures and at the source (`f58316d`) | `picture-test`, by eye |
| 18 | A footprint when nobody had crossed the floor | Kitchen on certain nights | A clean floor | A faint print by the table | Painted out (`b41a7a5`) | By eye |
| 19 | Boathouse guests stood on a patch of their own | Visit a guest in the boathouse | The real floor | A visible edge round their feet | Eight pictures redone (`1919025`) | By eye |
| 20 | Pressing a guest's hat or skirt did nothing | Press away from the middle | A conversation | Nothing, or the thing behind | Every guest has an outline (`1beb8c3`) | `regress people`, 28,621 places |
| 21 | Things to count were hidden by their own dot | Hall chandelier, "Show spots" on | A clear view | Dot and label on top of the candles | A closer look, and the dot lies beside them (`cf3bb45`) | `regress count` |
| 22 | "Nothing there" with no reason | Connect two sensible clues that don't fit | Some help | Nothing | It says why, and what would fit (`876aa10`) | `regress join`, 180 kinds of pair |
| 23 | Correct deductions were refused | Connect two stories that put one guest in two rooms | Somebody is lying | "Nothing there" | Accepted, as is a confession with the room that proves it. A guest proved truthful is no longer called suspicious (`ccc1077`) | `case-test` |
| 24 | Solved puzzles never got a tick | Open the drawer, look at the map | A tick | None | Fixed (`4052152`) | `regress truth` |
| 25 | "Still missing" after you'd found it | Find the treasure, close the game, come back | "Safe" | "Still missing", and more searches offered | Fixed everywhere it's mentioned (`4052152`) | `regress truth` |
| 26 | Lamps shone on lights-out nights, and stayed off for good once switched off | Lights-out night; or switch a lamp off and start a new week | Dark lamps; lamps on again | The opposite | Fixed (`4052152`) | `regress truth`, `lights-test` |
| 27 | Closing the game on a "solved" page lost it | Win, close, come back | The same page | The explanation, or the thief's story, was gone | You return to it, and it counts once (`4052152`) | `regress pages` |
| 28 | The way on was below the edge | Phone, opening letter or solved page | A button in sight | Hidden, no sign of more | It stays in sight (`4052152`) | `regress pages`, 4 screens |
| 29 | A damaged save did nothing at all | Damage the save, press Continue | An explanation | A dead button | It says so, keeps the casebook and offers a new run (`4052152`) | `regress pages`, 10 kinds |
| 30 | Two windows undid each other | Same week in two windows | A warning | The older one put the week back | The one that's behind stops (`4052152`) | `regress pages` |
| 31 | Biscuit could waste his one go | Send him with nothing left to find | He isn't offered | He was spent, or led to the room you were in | He names what he smells, and isn't offered for nothing (`4052152`) | `regress truth` |
| 32 | The sealed envelope took the first press | Press a name | A question first | Sealed for good | It asks, and says when it's your last chance (`4052152`) | `regress truth` |
| 33 | Forcing a lock cost more than it said | Force a lock | 20 minutes | 23 | Fixed (`4052152`) | `puzzle-test force` |
| 34 | A long search ran past the ferry unannounced | Search with four minutes left | A warning | The night ended, with the clock past the ferry | It warns you, and the clock stops at the ferry (`4052152`) | `regress truth` |
| 35 | Pictures that disagreed with the words, or with each other: the hatpin’s head, the attic trunk’s labels, music on the piano before its page is found, the cushion and nameplate still in the music room, an oily glove with loose blobs, no candle wax in the attic, a candle by the library irons that wasn’t in the room, a hidden seventh orchid, and glasshouse bars that stopped in mid-air | Compare rooms, close-ups and descriptions | They agree | They didn’t | Sets corrected and photographed again. Words changed for the clock, chandelier and mirror | `picture-test`, `examine-test`, `regress count`, by eye |

## Known and not fixed

None of these stops anybody finishing or solving a night.

| Severity | Issue | Proposed solution |
|---|---|---|
| Medium | Lines repeat. By night 3 some gossip, clue words and reasons come back word for word | A second wording for each, and never the same reason two nights running |
| Medium | A Magpie clue sometimes rules nobody out on nights 2 to 4 | Choose a fact that removes somebody still in the running |
| Medium | Nothing shows which spots cost three minutes | Make the jokes free, or put the price on the label |
| Medium | Screen readers: pages have no names, and arriving in a room isn't announced | Name every page and announce rooms |
| Medium | The notebook is cramped on a phone held sideways, and some talk questions start below the fold | A layout for short screens |
| Low | Night 5 is easier than night 4 | Tune once the other changes have settled |
| Low | Small buttons on upright phones, some faint text, sound that carries on in a hidden tab | A polish pass |

## What was tested

- **Whole weeks, seen only from the screen:** the expert solved two timed weeks (cases 5X3QWU and BSWP3M), all ten nights, at least 60 minutes to spare. The beginner solved one (ASJMUW) with 17 to 50 minutes to spare, then lost another on purpose. A third tester finished a relaxed week by touch on an imitated phone, and every case could be solved from its clues.
- **Whole weeks with known answers:** five, timed and relaxed, right and wrong finales, one on a phone. These show that the game holds together, not that it can be solved.
- **Difficulty, simulated** (120 weeks for each kind of player): a sharp player solves every night and a steady one 95%. An inexperienced one solves 18% on the normal clock and 57 to 67% with the gentler one.
- **Real presses** by mouse, touch and keyboard, on up to nine screen sizes. All five puzzles, wrong accusations, spent candles, time running out, locked rooms, gadgets, saving and coming back, and the finale.

## What wasn't tested

- Real phones or tablets, Safari and Firefox. Everything ran in Chromium, with phones imitated.
- A real screen reader, and the sound by ear.
- A second blind round on the fixed version. The fixes are checked by the tests above, not by fresh players.
- Loading time on a slow connection, beyond the check that a slow picture never shows a blank room.

## Last full run

All on 28 December 2026, in Chromium on Linux, on the version this report was committed with or the one just before it.

- **Case test:** 500 weeks, passed.
- **Every other suite,** split into 77 parts: 71 passed first time. The six that didn't:
  - `map sizes`, `map states`, `map shelf`: a real fault, made by the last fix. Tess's fuse box note was too long, so it covered a room on small screens, and its glow hid the keyboard focus. Fixed; all three pass.
  - `spell`: took a page name in the code for a word. The checker was corrected; passes.
  - `regress pages`, `scene nights`: faults in the tests, not the game (one didn't wait for the page to settle, the other overwrote its own save). Corrected; both pass.
- After those corrections, the map, spelling, guide, scene, `regress truth` and `regress pages` tests were run again and passed. The other suites weren't repeated, as the only game changes were one line of Tess's words and one colour rule.
- **Generated cases:** 750 nights compared with the version before the QA. All the same, except night 2's twenty extra minutes and some extra replies when a guest is asked twice.
- **Desktop app:** the self-check passed on Linux. The Mac app itself is built by GitHub and hasn't been opened on a Mac here.
