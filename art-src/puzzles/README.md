# Puzzles

The five puzzles, seen from close up. Each is a small Blender set photographed once, plus separate pictures of every part that moves, so the game can turn, slide and light the real thing.

| File | What it holds |
| --- | --- |
| `closeup.py` | The camera, the light and the developing |
| `fittings.py` | Screws and engraved plates. The boathouse borrows the whole fuse box, so it's the same one in the room. |
| `drawer.py` | The study desk drawer and its three number wheels |
| `letter.py` | The library writing table and the creased sheet. The game writes on it and tears it. |
| `cipher.py` | The attic trunk's lock plate, the paper ring that turns and the wing nut that holds it |
| `piano.py` | The music room piano, with its keys up and down, six brass pins and the panel that slides |
| `fusebox.py` | The boathouse fuse box: porcelain rotaries, fuses, gauges, bulb, lever and hatch |
| `tray.py` | The blotter and the blue cloth that evidence is laid on (saved in `img/evidence`) |
| `export.py` | Cuts the photographs into the files in `img/puzzles` |

They share the shapes and materials in `../rooms`, and need the same Python and the same `GULLWICK_ART` folder.

1. `python closeup.py drawer` photographs every part of the drawer. `python closeup.py drawer:mid k=.5 s=8` takes a small, quick picture of one part.
2. `python export.py drawer` makes the files the game loads.

Positions are in scene units, measured from the middle of the picture with y going down. `js/puzzles.js` uses the same units, so if a part moves in the set, change its position there too.
