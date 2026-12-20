[![bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/tranquilnaturevista-code/emberwing-courier-dawn/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/tranquilnaturevista-code/emberwing-courier-dawn/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

# Emberwing Courier — Sunset Ring Run

Thread five golden rings over a sunset archipelago in a little orange mail
plane, crab against the evening crosswind, then bring her home to Runway 09
with gear and flaps down. A complete flight game in plain canvas: chase and
cockpit cameras, a lit six-gauge dashboard, throttle, fuel and hull
management, stall behaviour, patchwork fields, coastal towns, lighthouses,
fishing boats, a smoking volcano, and a chart to navigate by. No libraries,
no network, no build.

**Entry for the [make.fun bounty "Make the best flight game"](https://make.fun/bounty/best-flight-game-20261220-1200).**

## How to play

Open `game/index.html` in a desktop browser (or serve the folder, e.g.
`python3 -m http.server`, and open the page). Click **TAKE OFF**.

- **Pitch:** W / S or ↑ / ↓ — climb and descend.
- **Bank:** A / D or ← / → — a banked plane turns.
- **Throttle:** Shift up, Ctrl down; mouse wheel works too.
- **Boost:** hold Space (burns fuel fast).
- **Mouse:** move to steer gently.
- **Gear:** G toggles the landing gear (drag when down; a belly landing
  scrapes the hull). **Flaps:** F toggles flaps (lower stall speed, more
  drag and lift for a slow final approach).
- **Camera:** C toggles chase / cockpit. **Pause:** P. **Mute:** M.
  **Restart:** R.

## The sortie

- **Mission:** thread the five golden rings in order (+250 each, plus a
  speed bonus for beating each ring's par time; the HUD diamond and chart
  point at the next one), then land on Runway 09 (+600, plus fuel and hull
  bonuses).
- **Wind:** the evening sea breeze veers and gusts — watch the WIND arrow
  above the engine bars and crab into it on final.
- **Fuel:** burns with throttle and boost. Land gently on the strip before
  the rings are done to refuel and patch the hull, then throttle up again.
- **Stall:** below about 66 knots (52 with flaps) the nose drops — add
  power or trade altitude for speed.
- **Damage:** hard impacts, belly landings and rough field landings cost
  hull; the sea costs everything. Land slow, level, gear down, on the strip.
- **Instruments:** compass ribbon with heading, airspeed and altitude
  tapes, throttle/fuel/hull bars, wind arrow, gear/flap lamps, minimap
  chart — and in cockpit view a full panel: airspeed, attitude, altimeter,
  heading, vertical speed, fuel, throttle quadrant and warning lamps.

## Layout

- `game/index.html` + `game/style.css` — page shell and title cards.
- `game/js/world.js` — archipelago, boats, runway, rings, wind, terrain.
- `game/js/input.js` — keyboard and mouse controls.
- `game/js/physics.js` — flight model, mission rules, landing judgement.
- `game/js/terrain.js` — 3D projection, sky, sea, fields, towns, rings.
- `game/js/aircraft.js` — chase-view mail plane and lit cockpit.
- `game/js/hud.js` — compass, tapes, bars, chart, target marker.
- `game/js/main.js` — game loop, demo poses, engine sound.
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders (`?demo=1&scene=cover|cockpit|rings|landing`).

## Revision notes

The renderer was refreshed after the first hand-in: the dusk palette deepens
with altitude, islands carry a warm rim-light on their sunward shore, fishing
boats trail a faint phosphor wake, and the mail plane gained rivet rows, a
satchel emblem, exhaust puffs at high throttle and a sortie clock on the
panel. The HUD tapes now show trend chevrons and the chart draws a dashed
breadcrumb trail of the flight so far. Gameplay, controls and scoring are
unchanged.

## License

MIT — see `LICENSE`.
