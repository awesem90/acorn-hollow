# Acorn Hollow 🐿️

A cozy, child-friendly pixel-art game about chipmunks collecting acorns.
**Step 1:** the player's home, a treehouse carved into an old oak.

## Play

**▶ Play online: https://awesem90.github.io/acorn-hollow/** (phone, tablet, Steam Deck, PC: any
browser). Every push to `main` updates it within a minute or two.

- **Offline:** double-click `index.html` (works offline; the pixel font needs internet, but there's a fallback font).
- **Dev server** (recommended while developing, no caching):
  ```powershell
  powershell -ExecutionPolicy Bypass -File serve.ps1
  ```
  Then open http://localhost:8080
- **On a phone or tablet** (same Wi-Fi as the PC):
  ```powershell
  powershell -ExecutionPolicy Bypass -File serve.ps1 -Lan
  ```
  It prints a `phone:` address such as `http://192.168.2.40:8080/`. Type that into the phone's
  browser. The first time, Windows asks whether PowerShell may use the network: allow
  **Private networks** only. Hold the phone sideways; on Android the game goes full screen on the
  first tap. Tip: "Add to Home screen" in the browser menu gives it an app icon.
- **Steam Deck**: open the online link in the Deck's browser (or copy the folder over and open
  `index.html`). Controllers only work from https or a file, not from the `http://192.168…` address.

| | Player using keyboard (left) | Player using keyboard (right) | Gamepad | Touch screen |
|---|---|---|---|---|
| Move | WASD | Arrow keys | Left stick / D-pad | Thumb stick: put a thumb anywhere on the left half |
| Interact | E or Space | Enter | A | Orange paw button |

On a desktop browser you can try the touch controls with `?touch` (e.g. http://localhost:8080/?touch).

The first device that presses interact becomes player 1. Friends join at any time by pressing their
interact button (up to 4 chipmunks in different fur colours). `M` toggles sound.

**Design rule: no words in the game.** Small kids can't read yet, so everything is told with
pictures and numbers: button prompts show [key] + [picture], looking at things pops up a picture
bubble, the title screen shows the controls as key pictures, and the HUD is icons + numbers.

### Quests (picture story, resets every day)
The card at the top right shows the current goal, and a bouncing yellow arrow points to where it happens:

1. 🌰 find the acorns (one faded acorn per acorn still to find)
2. 🌰 → basket: put them in the stash
3. 🌰🌰🌰 → 🧁: bake a muffin at the hearth
4. 🧁 → ❤: eat it at the table
5. bed → moon: go to sleep

Each finished step earns a ⭐ (counter in the HUD).

### What you can do in the treehouse
- Walk over **acorns** on the floor to pick them up
- **Acorn stash** (big basket): store your acorns; the pile grows. Checking it shows one big number
- **Hearth**: an open stone fireplace with a hanging cauldron. Bake a muffin from 3 stored acorns
  (if you don't have enough, a bubble shows the recipe with the missing acorns faded)
- **Table**: eat a muffin 💕. Or sit on one of the **stools** and eat sitting down (move to get up)
- **Bed**: everyone gets tucked in for a cosy night, then wakes to a new day with fresh acorns
  tumbling in through the window
- **Armchair**: snuggle up in the reading nook (move or press interact to get up); the side table
  has bedtime stories and a flickering candle
- Whatever you're about to use glows with a soft outline. There's a gentle music-box tune,
  a crackling fire, and pitter-patter footsteps with little dust puffs
- **Ladder**: leads down to the forest (coming soon), plus a window, plant and sacks to look at

Progress saves automatically in the browser (localStorage). Reset it from the browser console: `G.game.reset()`.
`G.game.step(2)` advances the game 2 seconds by hand, which helps when testing in a background tab.

## Tech choices

- **Plain JavaScript + HTML5 Canvas, zero dependencies, no build step.** Nothing to install;
  it runs anywhere a browser does. Gamepads work through the browser's Gamepad API.
- **The room art is drawn in code** (`src/art.js`, `src/room.js`): small sprites are text grids
  where each character is one pixel, and furniture is painted with tiny drawing helpers.
  The chipmunk uses real sprite art (see below), and other art can be swapped in the same way.
- Internal resolution is **384×224**, scaled up by whole numbers so pixels stay crisp.
  Text and UI are HTML on top of the canvas so they stay sharp.

## Character art pipeline

The chipmunk comes from the artist sheet `assets/source/chipmunk-sheet.png` (transparent PNG,
rows: Idle/Run, Jump/Hurt, Die/Other). `tools/slice-sprites.ps1` finds each sprite, strips the soft
shadows, labels and glow, downsamples it to true pixel art (7 source px → 1 game px), lines all
frames up on the feet, and writes:

- `assets/chipmunk.png`: clean 36×34 frame sheet (to view or hand-edit)
- `assets/chipmunk.js`: the same sheet as a data URL + frame info (what the game loads)

After changing the art, regenerate it:
```powershell
powershell -ExecutionPolicy Bypass -File tools\slice-sprites.ps1 -Source assets\source\chipmunk-sheet.png -Factor 7
```
A lower `-Factor` gives a bigger character. Player 2-4 fur colours are made at runtime by
shifting the fur hue (`G.PALETTES` in `src/player.js`). The art faces right and is mirrored for left.
The game uses idle, blink, run, hop (when joining), surprised (when looking at things) and happy
(when doing things). Hurt and die frames are in the sheet, ready for later.
In the artist's run cycle the front arm only reaches forward, so `src/player.js` repaints the arm
in run frames 2 and 3 at load time (`RUN_ARM_PATCHES`) to make it swing forward → down → back.

## Code map

| File | What it does |
|---|---|
| `src/util.js` | `G` namespace, math/canvas helpers |
| `src/art.js` | Pixel drawing toolkit + item sprites (acorn, muffin, heart) |
| `src/input.js` | Per-device input (2 keyboard layouts, 4 gamepads, touch stick + paw button), join detection |
| `src/audio.js` | Tiny synth for sound effects (no audio files) |
| `src/player.js` | Chipmunk animations from the sprite sheet (4 fur colours), movement, interaction |
| `tools/` | `slice-sprites.ps1` + `SpriteSlicer.cs`: turns artist sheets into game sprites |
| `src/room.js` | Treehouse art, furniture objects, collision, interactions, lighting |
| `src/game.js` | Game loop, shared household state, HUD, dialog, sleep/day cycle, save/load |

Furniture is a list of objects in `room.js` (`makeObjects`). Each one has a collision `solid`,
an optional `label` + `interact`, and is depth-sorted with the players so you can walk behind things.

## Roadmap ideas

1. **Outside world**: climb down the ladder to a forest map (tile-based, scrolling camera).
   Then `room.js` becomes one of several *scenes*.
2. **Couch co-op camera**: shared camera following all players, or split-screen outdoors.
3. **NPCs & quests**: a dialog system with portraits, a quest log, and friendly forest neighbours.
4. **Seasons & days**: a clock, weather, and acorn trees that drop acorns in autumn.
5. **Home upgrades**: spend acorns to decorate or expand the treehouse.
6. If the game outgrows plain JS, we can move to **Phaser** or **Godot** and keep the art and design.
