# Night at Gullwick House: final QA report

Seven AI testers played the version before these fixes (commit `0c6b990`). A beginner, an expert and a phone player saw only the screen. The others checked the rooms, keyboard and reading aids, saving and puzzles, and tried to break things. Every fault below was confirmed, fixed on its own, and given a test that fails on the old version where that was possible.

**Severity.** *High*: hides part of the game, blocks a player or loses progress. *Medium*: misleads or annoys. *Low*: polish.

**Tests.** `regress X` means `node tests/regress-test.js X`. Results of the last full run are at the end.

## Conversations, connections and the second blind playtest

Three fresh testers played two sessions each without being told anything. This is what changed afterwards.

**New.** Guests can be asked about every clue you've found, about each other and about themselves (1,032 lines, none used twice in a week until a guest runs out). A challenge, a clearing or a question about motive needs two connected clues first, and the notebook takes you straight to the guest it concerns. "Show spots" is gone.

| Severity | Issue | What was done | Verified by |
|---|---|---|---|
| High | Finished goals in the notebook, and "Here" and the minutes on the map, turned invisible | The rule that hides a solved puzzle's buttons now stays inside puzzles | `regress styles` |
| Medium | The Magpie's page said tonight's treasure was still missing after it had been found | It says you've found it | By eye |
| Medium | The poker close-up lay behind its own note | The note goes to the left when what matters is on the right | By eye |
| Medium | What a connection proved was below the edge on small screens | The page moves to it | By eye |
| Medium | Long answers were cut off on phones | The answer comes first, and the list of questions scrolls | `talk long`, 6 screens |
| Medium | On phones, pinned clues shrank to "A…" | Two lines each | By eye |
| Medium | The piano's hint couldn't be read, and didn't say what to do | Above the buttons, and it says to look for the page | By eye |
| Low | Pencil labels overlapped or ran off the edge | They make room for each other | By eye |
| Low | A thin line above every scented clue | Painted out in 12 pictures | By eye |
| Low | "Lied to you as well" about somebody you never asked; "night 1" on the title after winning it; "Debts called in" beside "Debts paid off"; new gadgets never announced; the early ferry with a gentler clock; Tess's strip never leaving | Reworded, corrected, or added | By eye |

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
| 36 | Lines came back word for word by night 3 | Play three nights and compare | Fresh wording | The same clue words, statements and gossip, and in 31% of weeks the same reason two nights running | Two to four wordings for each clue and statement, new greetings, and never the same words or the same reason two nights running | `regress words`, `case-test` |
| 37 | A Magpie clue ruled nobody out | Open the fuse box on nights 2 to 4 | Somebody comes off the page | Nobody new did on 51%, 99% and 60% of them | Weeks are planned so that every timer rules out somebody still in the running. The first timer now runs for two days, so being away on night 1 no longer clears anybody. A given case number makes a different week than it did. Weeks already in progress keep the old rules | `case-test`, `regress saved` |
| 38 | Screen readers heard only "dialog", and nothing on walking into a room | Listen while moving about | A name for the page; the room and who's in it | Neither | Every page has a name, and each arrival is announced with the guest and how much is left to look at. Checked in the page itself, not with a real screen reader | `regress names` |
| 39 | The notebook was cramped on a phone held sideways, and some questions started below the edge | 568×320 to 932×430 | Room to read; every question in sight | The page had 57 to 64% of the height | Tabs and tray stand at the sides, so the page has at least 90%. A long answer scrolls and the questions stay put | `regress sideways`, 5 screens |
| 40 | The photograph with writing on the back trapped you | Turn it over, then press "Back to the notebook" | The notebook | Nothing (Esc still worked) | Two styles shared a name, so an invisible sheet lay over the button. Renamed | `examine-test papers` |
| 41 | The recap told people who found the treasure that they never found proof of it (two blind testers) | Search the right hiding place, then solve the night | The search counts | "You never found proof of this" | The recap only looked at clues. A successful search now counts, with a picture of the treasure | `regress recap` |
| 42 | After solving the fuse box, testers didn't know how to get the clue | Solve any puzzle | It's clear what was won | About three silent seconds with nothing to press, and Esc left without the clue | All five puzzles say what has happened and offer one button. Every key or press leads to the clue, and a new clue closes with "Got it" | `regress hatch`, `puzzle once` |
| 43 | A screen reader's count of things left, and the guest's name, went out of date | Look at something, or talk while the guests move | What's there now | What was there on walking in | Changes are announced as they happen, and nothing old is left behind a page or a conversation | `regress count` |

## Known and not fixed

None of these stops anybody finishing or solving a night.

| Severity | Issue | Proposed solution |
|---|---|---|
| Medium | Nothing shows which spots cost three minutes | Make the jokes free, or put the price on the label |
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

## Rain, thunder and lightning

- **Rain:** the closed rooms keep the original rain at about half its loudness or less, quietest in the library. The glasshouse and the boathouse use a real public-domain recording of rain on a window, brightened for the glass and given a tinny colour for the boathouse roof. The boathouse also has real recorded waves breaking in the distance at uneven intervals. A first attempt, built from separate drops that rang, sounded like wood blocks and was thrown away.
- **Lightning:** the flash was about a tenth of a second long and easy to miss. It now flickers twice and fades over about a second, with a bolt in the window when it is close. It still never flashes more than three times a second.
- **Thunder:** it now follows its lightning, sooner and louder when close. The old thunder went past full volume and could crackle; it no longer does.
- **With "reduce motion" on,** there is thunder but no flash.
- **Sound stops** while the window is hidden.

## Music

- **Title:** a new piece of about 75 seconds: bells and a music box, then strings, then organ, choir, horns and timpani, and back to the music box.
- **House:** a waltz in A minor in five sections of about 30 seconds each, all sharing the title's tune, taken in a different order each time.
- **Checked by measuring:** no tune note clashes with its chord on a strong beat, the tune sits above its accompaniment in the house, nothing overloads, four minutes play without stalling, and little is lost on a single speaker. An early version had a wrongly set echo that nearly cancelled itself out on one speaker; that was fixed.
- **Loading:** about 3.5 MB, fetched in the background when first wanted.

## Three blind playtests of a full week

Three testers who had only seen the screen each played all five nights on the gentler clock: one on a desktop window, one on a small laptop, one on an imitated phone. All fifteen nights were solved at the first accusation, with 38 to 130 minutes to spare. Five of the fifteen would have run out of time on the normal clock. The clock, the costs and the clues were left alone.

**Fixed, with a check for each in `tests/playtest-test.js` or `tests/talk-test.js`:**

- **Kitchen:** two slates on the table some nights, because the list of picture strips no longer matched the pictures. The soapy floor was also there on nights when it meant nothing, and now shows only when it's a clue.
- **Confrontations** moved on by themselves after a few seconds. They wait for the player now.
- **The last night:** what you had learned earlier was offered as if you had just found it, and used up the reply to the real find. The Magpie page ruled guests out while Possibilities still had them in.
- **The thief** could be listed as a witness to their own crime in the account at the end.
- **"Your story checks out"** could be said to somebody who had never been asked for one.
- **Let go or arrested:** some guests talked about a cell after you had sent the thief home.
- **The torn letter** had different words, in different handwriting, from the one that went into the notebook. It is now the same letter.
- **On phones:** the thief's face was cut off on the last page of the night, the notebook note was hidden behind the questions, and pinning a clue made the list jump.
- **Labels** on close-up pictures drifted to the left, and one was cut off by the edge.
- **Smaller:** a crossed-off choice was unreadable once chosen, the piano was both "hiding nothing" and missing its music, a "locked" drawer slid open, Tess called a photograph a letter, orders with new wording kept the old picture, wrong-code messages went too soon, and a few lines didn't fit where they came up.

**Looked at and not found:** guests standing in front of things you need to press. In all 51 pairings of guest and room that came up, on a desktop and a phone, no guest covers more than two fifths of anything.

**Left as it is:** how hard the game is, the same twist coming up on several nights of one week, and forcing a lock without being asked twice (the button says what it costs).

## Last full run

On 30 December 2026, in Chromium on Linux.

- **Every suite,** 88 parts, passed on the finished code, with the new sound and music in place, as did the sound, lamps and spelling tests.
- **Desktop app:** the self-check passed on Linux.
- **Sound** was checked by measuring recordings of the game, not by a person listening to it on a Mac.
- **Not checked by a person yet:** the fixes from the full-week playtests haven't been back to blind testers.
