# Puppets and Tess's things

The guests are sculpted here from scratch: each head, hand and coat is a clay-like shape described in numbers, turned into a surface, painted, and dressed with yarn hair, felt, tweed, stitches and buttons. Blender lights and photographs them like small figures on a film set. There is no ink and no cel shading.

| File | What it holds |
| --- | --- |
| `sculpt.py` | Clay shapes, cloth, yarn, brass and wood |
| `puppet.py` | How a puppet goes together: face, lids, hands, sleeves, hair |
| `cast.py` | The ten people, and the admiral who only appears in a painting |
| `shoot.py`, `export.py` | Photographs, and the small files the game loads |
| `things.py`, `things_export.py` | The interface: frame, plaque, watch, map, notebook, bell, sealed letter, desk |
| `paper.py` | Note paper, luggage tag and cork |

You need Python with `bpy`, `numpy`, `scipy`, `scikit-image`, `opencv-python`, `OpenEXR` and `pillow`. Put this folder inside a working folder (pictures land in `out` beside it), and for the notebook label put `fell.ttf` in `ttf`.

- A quick look at one guest: `python shoot.py brine`
- Full quality: `python shoot.py brine k=.7 s=64`, then `python export.py path/to/night-at-gullwick-house brine`
- The interface: `python things.py`, `python things_export.py path/to/game`, `python paper.py path/to/game/img/ui`

Palette: midnight `#192B36`, petrol `#28535C`, oxblood `#692F3A`, brass `#BE995B`, walnut `#49372C`, parchment `#E7D7B5`, storm `#698C9C`, Tess's ochre `#C69B38`.
