# The Courtyard — a painting you can walk through

A 3D rebuild of a 2D illustration (Majorelle-blue Moroccan courtyard with a
peacock whose tail dissolves into the mosaic floor), built with Three.js.

## Run

```bash
npm install
npm run dev        # http://localhost:5199
```

## Controls

- **Orbit mode** (default): drag to rotate, scroll to zoom
- **Walk mode**: click `Enter walk mode` (or press `V`), then click the scene
  to lock the mouse — WASD/arrows to move, mouse to look, Shift to hurry,
  Esc to release
- You can walk under the pavilion arches and through the pink wall's arch

## Structure

- `src/palette.js` — colors sampled from the artwork
- `src/floor.js` — canvas-generated zellige mosaic carpet with frayed edges
- `src/architecture.js` — pavilion, horseshoe arches, interior, pink wall
- `src/tree.js` — trunk/branch tubes with swaying flat leaves
- `src/peacock.js` — bird + draped ribbon tail with feather texture
- `src/controls.js` — orbit/walk modes, collisions, bounds
- `public/art/` — drop the clean source artwork here to re-sample colors
  and cut floor/tail textures from the original

## Build

```bash
npm run build && npm run preview
```
