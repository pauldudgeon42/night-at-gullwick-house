# Rooms

The eight rooms and the title scene are 3D sets, photographed in Blender like miniature film sets: warm lamps against blue moonlight, dust in the corners and a shallow lens. These scripts build them. `splice.py` lays a freshly photographed window into a finished room, for example after a painting changes.

| File | What it holds |
| --- | --- |
| `rooms.py` | The list of rooms, and the title scene |
| `hall.py`, `music.py`, `kitchen.py`, `library.py`, `study.py`, `attic.py`, `conservatory.py`, `boathouse.py` | One room each: its walls, its light and how it is dressed |
| `things.py` | Things that stand in the rooms, including everything a clue depends on |
| `dress.py` | Set dressing the rooms share: worn edges, old books, armchairs, panelling, stained glass, flames |
| `kit.py`, `furn.py`, `mats.py`, `tex.py` | Shapes, furniture, materials, wallpapers and signs |
| `age.py` | Dust, grime, cobwebs, puddles, peeling paper and fallen plaster |
| `stage.py`, `roomshot.py`, `crop.py` | Camera and test pictures |
| `closeups.py` | Corners of the same rooms through a long lens, for looking at evidence. Writes `img/evidence` and `js/evidence.js`. |
| `develop.py`, `oidn.py` | Turns a render into the painted look, one picture for each set of lamps |
| `house.py` | The house map: the whole building as an open dollhouse, wide and tall. `python house.py export ../..` writes the pictures and the room positions in `js/house.js`. |
| `finals.py` | The finished pictures, the cut-outs for each variation, and `js/rooms.js` |

They also need the finished faces of the lady and the admiral from `../people-and-props`, and Python with `bpy`, `numpy`, `opencv-python`, `OpenEXR` and `pillow`. Set `GULLWICK_ART` to a working folder with room for about 5 GB.

1. `python finals.py render library` makes the main picture.
2. `python finals.py variants library` makes the variations. Each one only photographs the part of the room that changes.
3. `python finals.py save library` writes the small files the game loads into `img/rooms`.
4. `python finals.py manifest` rewrites `js/rooms.js`.

Every set of lamps is rendered apart from the others, so the game can dim, flicker or switch off one set and its shadows go with it. `js/lights.js` does that part.

## Evidence close-ups

`python closeups.py library` photographs every close-up in the library, `python closeups.py poker-gone s=9 w=750` takes a quick one, and `python closeups.py export ../..` puts them in the game. Each one uses the same set and camera as the room, so it can't disagree with it. Keep what matters in the left two thirds: Tess's page covers the rest. If something moves, change its ring in `NOTES` in `js/examine.js`.

## Dressing a room

- Give each room one place the eye goes first, something close to the camera, something in the middle and something beyond.
- Keep a room's own materials to itself: cream and black lacquer in the library, oak and stained glass in the hall, plum silk in the music room, green tile and limewash in the kitchen, tobacco paper and brass in the study, bare boards and stage scenery in the attic, limestone and green bronze in the conservatory, silvered planks in the boathouse.
- Never add anything that looks like what the room's drawer puzzle counts: chandelier candles, pickle jars, painted gulls, ledgers, hat boxes, orchids or lobster pots.
- Never put a guest's belongings about the place, or anything else that could be taken for a clue.
- When something you can click moves, copy its new position from the room's `.json` file into `D.SPOTS` or `D.POKES` in `js/data.js`. Check that nothing in front of it hides it.
