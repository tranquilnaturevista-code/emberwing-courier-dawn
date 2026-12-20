// world.js — the Emberwing archipelago: islands, volcano, towns, lighthouse,
// fishing boats, patchwork fields, runway and the five courier rings.
// World units are metres. x = east, z = north, y = altitude above the sea.
"use strict";

const WORLD = {
  seaLevel: 0,
  islands: [
    { name: "Home Isle",   x: 0,     z: 0,     r: 1500, hill: 90,  seed: 11, town: true,  fields: true },
    { name: "Palm Cay",    x: -2600, z: 3400,  r: 1050, hill: 130, seed: 23, town: false, fields: true },
    { name: "Ember Peak",  x: 3100,  z: 5200,  r: 1650, hill: 640, seed: 37, town: false, volcano: true },
    { name: "Lantern Bay", x: -900,  z: 7800,  r: 1350, hill: 210, seed: 41, town: true,  fields: true },
    { name: "Gull Rock",   x: 2400,  z: 10100, r: 800,  hill: 170, seed: 53, town: false, lighthouse: true },
    { name: "Far Shallows",x: -4200, z: 9200,  r: 1250, hill: 80,  seed: 67, town: false, fields: true },
    { name: "South Reef",  x: 3600,  z: -3300, r: 1150, hill: 150, seed: 71, town: true,  fields: true },
    { name: "West Shoal",  x: -4800, z: -600,  r: 950,  hill: 110, seed: 83, town: false, lighthouse: true },
  ],
  // Runway 09 on Home Isle, pointing north (+z). Landing strip rectangle:
  runway: { x: 0, z0: -620, z1: 620, halfWidth: 34, headingDeg: 0 },
  // Five courier rings: thread them in order, then land. Each ring also has a
  // par time: threading it faster earns a shrinking speed bonus.
  rings: [
    { x: 0,     z: 2400,  y: 330, r: 98, par: 55 },
    { x: -1500, z: 4700,  y: 430, r: 92, par: 75 },
    { x: 1300,  z: 6800,  y: 520, r: 92, par: 95 },
    { x: 300,   z: 9200,  y: 440, r: 88, par: 80 },
    { x: -1700, z: 2400,  y: 360, r: 88, par: 110 },
  ],
  // Fishing boats drifting home with lanterns lit, wakes trailing.
  boats: [
    { x: -950,  z: 1500, heading: 0.5,  speed: 4.2, seed: 5 },
    { x: 1250,  z: 2900, heading: -2.6, speed: 3.6, seed: 9 },
    { x: -2100, z: 5600, heading: 1.1,  speed: 4.8, seed: 13 },
    { x: 2050,  z: 7600, heading: -0.8, speed: 3.9, seed: 17 },
    { x: 700,   z: -2100, heading: 2.9, speed: 4.4, seed: 21 },
    { x: -3300, z: 1200, heading: 0.2,  speed: 3.4, seed: 25 },
  ],
  clouds: [],
};

// Deterministic pseudo-random from a seed, so the world is identical every run.
function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Scatter fixed clouds over the archipelago once at load.
function buildCloudField() {
  const rnd = seededRandom(20261220);
  for (let i = 0; i < 48; i++) {
    WORLD.clouds.push({
      x: -7000 + rnd() * 14000,
      z: -5000 + rnd() * 17000,
      y: 640 + rnd() * 540,
      r: 260 + rnd() * 520,
      puffs: 3 + Math.floor(rnd() * 4),
      seed: 100 + i,
    });
  }
}

// Terrain height under a point: smooth island domes, 0 over open sea.
function terrainHeightAt(x, z) {
  let h = 0;
  for (const isle of WORLD.islands) {
    const d = Math.hypot(x - isle.x, z - isle.z);
    if (d < isle.r) {
      const t = 1 - d / isle.r;
      h = Math.max(h, isle.hill * t * t * (3 - 2 * t));
    }
  }
  return h;
}

// True when (x,z) is over the runway strip itself.
function isOverRunway(x, z) {
  const rw = WORLD.runway;
  return Math.abs(x - rw.x) <= rw.halfWidth && z >= rw.z0 && z <= rw.z1;
}

// Distance from the plane to a world point.
function distanceTo(plane, p) {
  return Math.hypot(p.x - plane.x, (p.y || 0) - plane.y, p.z - plane.z);
}

// Evening sea breeze: a slowly veering crosswind the pilot must crab against.
// Returns wind velocity (m/s) in world x/z at time `now` (seconds).
function windAt(now) {
  const dir = 0.9 + Math.sin(now * 0.021) * 0.55;      // veers around ESE
  const strength = 5.5 + Math.sin(now * 0.13) * 2.2 + Math.sin(now * 0.47) * 1.1;
  return { x: Math.sin(dir) * strength, z: Math.cos(dir) * strength, dir, strength };
}
