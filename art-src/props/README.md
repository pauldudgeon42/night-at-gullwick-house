# Props

Every clue, tool, treasure and hiding place in the game is a small 3D model, photographed in Blender like a handmade miniature. The guests are in `../puppets`.

| File | What it holds |
| --- | --- |
| `props.py`, `props1.py` to `props4.py`, `dog.py` | Tools, treasures, marks, letters, timers, secrets, reasons and Biscuit |
| `pk.py`, `ptex.py`, `pfurn.py`, `prooms.py` | Shapes, materials, textures and furniture the props share |
| `human.py` | Older figure code; the props still borrow its materials and tubes |
| `finish.py` | Turns a render into the finished picture: warm light, dust in the dips, a trace of brushwork |
| `sheet.py`, `export.py`, `ui.py` | Rendering, contact sheets, and the small files the game loads |

To run them, put them in a folder called `src` and give Python the `bpy`, `numpy`, `opencv-python`, `scipy` and `pillow` packages.

- One prop at full size: `python src/props.py lantern --big`
- Copy the results into the game: `python src/export.py path/to/night-at-gullwick-house`
