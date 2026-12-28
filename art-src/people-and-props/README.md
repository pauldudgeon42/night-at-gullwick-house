# People and props

The guests, Tess's things and every clue are small 3D models, photographed in Blender like handmade miniatures on a film set. There is no ink and no cel shading.

## People

Each head, hand and coat is a clay-like shape described in numbers, turned into a surface, painted, and dressed with yarn hair, felt, tweed, stitches and buttons.

| File | What it holds |
| --- | --- |
| `human.py` | How a puppet is made: clay, cloth, yarn, face, lids, hands, sleeves, hair |
| `wardrobe.py` | What the redesigned guests share: posture, trousers, rolled sleeves, eyelashes, sculpted locks of hair, fur, ribbons, moths, the staff's green key cord |
| `people.py` | Tess, Captain Brine, Odette, Quill, Mrs Pottle, and the tailoring everyone shares |
| `people2.py` | Crane, Sable, Rory, Thrupp, Lady Gullwick, and the admiral in the painting |
| `moods.py` | The six faces everyone can pull (neutral, talking, thoughtful, amused, irritated, surprised) and how each guest does them their own way |
| `shoot.py` | The studio photographs: whole figure, small portrait, and the faces for conversations |
| `inroom.py` | Stands a guest inside a real room set, so the room's lamps light them and their shadow falls on its floor |

- A quick look: `python shoot.py brine`. Full quality: `python shoot.py brine k=.7 s=64`
- The conversation faces: `python shoot.py brine k=1 s=48 faces=all`, or some of them with `faces=amused,irritated`. Only the face and the tilt of the head change, and each one is taken again with the eyes shut for blinking (`blinks=only` takes just those). Then `python export.py path/to/game talk brine`, which also writes where the eyes are into `js/cast.js`
- In a room: `python inroom.py boathouse brine s=48`. Needs the finished rooms from `../rooms`. `python inroom.py boathouse each odette quill s=48` takes one picture of each guest and only builds the room once
- A guest who has been photographed in all eight rooms goes on the `INROOM` list in `js/art.js`

Three rules for changing a guest: hair colour and height must match `js/data.js`, because they are clues. The order of heights must stay the same. And nobody may look guilty. Which face goes with which line is set in `js/cast.js`, by the words alone. That file must never know who did it.

Costumes can give false clues too. Nobody wears anything that looks like one of the tools (a hatpin, for example), one of the treasures (a tiara) or a magpie feather. The green key cord belongs to the staff only: Mrs Pottle, Rory and Mr Thrupp all wear it, and no guest does.

## Props and Tess's things

| File | What it holds |
| --- | --- |
| `evidence.py` | The things you can pick up and turn in the game: the same models, photographed large and from seven sides, into `img/evidence` |
| `props.py`, `props1.py` to `props4.py`, `dog.py` | Tools, treasures, marks, letters, timers, secrets, reasons and Biscuit |
| `pk.py`, `mats.py`, `ptex.py`, `pfurn.py`, `prooms.py` | Shapes, materials, textures and furniture the props share |
| `finish.py` | Turns a prop render into the finished picture |
| `book.py` | Things kept in Tess's notebook: push pins, paper clip, feather, pressed flowers, pencil |
| `things.py`, `paper.py` | The interface: frame, plaque, watch, map, notebook, bell, letter, desk, note paper, luggage tag, cork |

- One prop at full size: `python props.py lantern --big`

## Into the game

`python export.py path/to/night-at-gullwick-house` copies everything finished. Add `people`, `talk`, `inroom`, `props` or `ui`, and any names, to copy only those: `python export.py path/to/game people inroom brine`

You need Python with `bpy`, `numpy`, `scipy`, `scikit-image`, `opencv-python`, `OpenEXR` and `pillow`. Set `GULLWICK_ART` to a working folder; pictures land in its `out` folder.

Palette: midnight `#192B36`, petrol `#28535C`, oxblood `#692F3A`, brass `#BE995B`, walnut `#49372C`, parchment `#E7D7B5`, storm `#698C9C`, Tess's ochre `#C69B38`.
