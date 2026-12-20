// terrain.js — sunset sky, sea, islands with patchwork fields, volcano,
// coastal towns, lighthouses, fishing boats, runway and rings, all drawn
// with a small hand-rolled 3D projection onto the 2D canvas.
"use strict";

const VIEW = { w: 1280, h: 720, cx: 640, cy: 360, f: 640, horizonY: 360 };
const SUN_AZIMUTH = -0.55; // west-northwest: the sun sits left of a northbound nose

let cam = { x: 0, y: 0, z: 0, fwd: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0] };

// Position the camera behind (chase) or inside (cockpit) the aircraft.
function updateCamera(plane) {
  const chase = plane.camera === "chase";
  const back = chase ? 52 : 0;
  const lift = chase ? 15 : 3;
  cam.x = plane.x - Math.sin(plane.heading) * back;
  cam.z = plane.z - Math.cos(plane.heading) * back;
  cam.y = plane.y + lift;
  const pitch = plane.pitch * (chase ? 0.5 : 0.92) - (chase ? 0.045 : 0);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const sh = Math.sin(plane.heading), ch = Math.cos(plane.heading);
  cam.fwd = [sh * cp, sp, ch * cp];
  let right = [ch, 0, -sh];
  let up = cross(cam.fwd, right);
  const bank = plane.roll * (chase ? 0.42 : 0.85);
  const cb = Math.cos(bank), sb = Math.sin(bank);
  cam.right = add(scale(right, cb), scale(up, sb));
  cam.up = add(scale(up, cb), scale(right, -sb));
  VIEW.horizonY = VIEW.cy + Math.tan(pitch) * VIEW.f;
}
function cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function add(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
function scale(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
function dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }

// Project a world point to screen space; null when behind the camera.
function project(x, y, z) {
  const d = [x - cam.x, y - cam.y, z - cam.z];
  const cz = dot(d, cam.fwd);
  if (cz < 9) return null;
  const s = VIEW.f / cz;
  return { x: VIEW.cx + dot(d, cam.right) * s, y: VIEW.cy - dot(d, cam.up) * s, s, depth: cz };
}
function wrapAngle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

// ---- sky, sun, sea ---------------------------------------------------------

function drawSkyAndSea(ctx, plane, now) {
  const { w, h } = VIEW;
  const horizon = clamp(VIEW.horizonY, -200, h + 200);
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  sky.addColorStop(0, "#2b2a63"); sky.addColorStop(0.42, "#7a3d7d");
  sky.addColorStop(0.72, "#e2603f"); sky.addColorStop(1, "#ffb84d");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, Math.max(horizon, 0));
  drawSun(ctx, plane, horizon);
  drawDistantPeaks(ctx, plane, horizon);
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, "#e8794a"); sea.addColorStop(0.16, "#8e4a72");
  sea.addColorStop(0.5, "#274b7a"); sea.addColorStop(1, "#12294f");
  ctx.fillStyle = sea; ctx.fillRect(0, horizon, w, h - horizon);
  drawSunGlitter(ctx, plane, horizon, now);
  drawStars(ctx, plane, horizon);
  drawBirdFlock(ctx, plane, now, horizon);
}

function sunScreenX(plane) {
  const rel = wrapAngle(SUN_AZIMUTH - plane.heading);
  if (Math.abs(rel) > 1.25) return null;
  return VIEW.cx + Math.tan(rel) * VIEW.f;
}

function drawSun(ctx, plane, horizon) {
  const x = sunScreenX(plane);
  if (x === null) return;
  const y = horizon - 74;
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 260);
  glow.addColorStop(0, "rgba(255,236,170,0.95)");
  glow.addColorStop(0.25, "rgba(255,170,80,0.55)");
  glow.addColorStop(1, "rgba(255,120,60,0)");
  ctx.fillStyle = glow; ctx.fillRect(x - 270, y - 270, 540, 540);
  ctx.beginPath(); ctx.arc(x, y, 46, 0, Math.PI * 2);
  ctx.fillStyle = "#fff3c4"; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 38, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe08a"; ctx.fill();
}

function drawStars(ctx, plane, horizon) {
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  const rnd = seededRandom(777);
  for (let i = 0; i < 90; i++) {
    const sx = ((rnd() * 1600 - plane.heading * 260) % 1400 + 1400) % 1400 - 60;
    const sy = rnd() * Math.max(40, horizon * 0.45);
    ctx.globalAlpha = 0.25 + rnd() * 0.6;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
}

// Two parallax silhouette ranges sitting on the horizon.
function drawDistantPeaks(ctx, plane, horizon) {
  const layers = [
    { colour: "rgba(84,48,96,0.7)", amp: 104, seed: 31, par: 180 },
    { colour: "rgba(52,34,78,0.92)", amp: 62, seed: 47, par: 320 },
  ];
  for (const layer of layers) {
    const rnd = seededRandom(layer.seed);
    const heights = [];
    for (let i = 0; i <= 40; i++) heights.push(0.18 + rnd() * 0.82);
    const off = ((plane.heading * layer.par) % 96 + 96) % 96;
    ctx.beginPath(); ctx.moveTo(-120, horizon + 2);
    for (let i = 0; i <= 40; i++) {
      ctx.lineTo(-120 + i * 48 - off, horizon - heights[i] * layer.amp);
    }
    ctx.lineTo(VIEW.w + 120, horizon + 2);
    ctx.closePath(); ctx.fillStyle = layer.colour; ctx.fill();
    // Snowy crest line along the far range.
    if (layer.amp > 90) {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const x = -120 + i * 48 - off, y = horizon - heights[i] * layer.amp;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = "rgba(246,236,255,0.5)"; ctx.lineWidth = 2; ctx.stroke();
    }
  }
}

// Golden sparkle path on the water under the sun.
function drawSunGlitter(ctx, plane, horizon, now) {
  const sx = sunScreenX(plane);
  if (sx === null) return;
  const rnd = seededRandom(4242);
  for (let i = 0; i < 150; i++) {
    const t = rnd();
    const y = horizon + 6 + t * t * (VIEW.h - horizon - 10);
    const spread = 26 + t * 330;
    const x = sx + (rnd() * 2 - 1) * spread + Math.sin(now * 1.7 + i) * 5;
    const len = 8 + t * 54 * rnd();
    ctx.strokeStyle = "rgba(255," + (170 + Math.floor(rnd() * 60)) + ",90," + (0.16 + rnd() * 0.4) + ")";
    ctx.lineWidth = 1 + t * 2.4;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
}

// A skein of gulls crossing the sunset, wings beating.
function drawBirdFlock(ctx, plane, now, horizon) {
  const rnd = seededRandom(909);
  ctx.strokeStyle = "rgba(40,26,54,0.85)";
  ctx.lineWidth = 2.2; ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const drift = ((now * 14 + rnd() * 900) % 1500) - 120;
    const bx = drift + (i % 5) * 34 - plane.heading * 120;
    const by = horizon - 150 - Math.floor(i / 5) * 30 + Math.sin(now * 0.9 + i) * 7 + rnd() * 16;
    const flap = Math.sin(now * 7 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

// ---- land, runway, rings, clouds ------------------------------------------

function drawWorld(ctx, plane, now) {
  const jobs = [];
  for (const isle of WORLD.islands) {
    jobs.push({ d: Math.hypot(isle.x - cam.x, isle.z - cam.z), draw: () => drawIsland(ctx, isle, now) });
  }
  const rw = WORLD.runway;
  jobs.push({ d: Math.hypot(rw.x - cam.x, (rw.z0 + rw.z1) / 2 - cam.z) - 500, draw: () => drawRunway(ctx, now) });
  WORLD.rings.forEach((ring, i) => {
    jobs.push({ d: distanceTo(plane, ring), draw: () => drawRing(ctx, ring, i, plane, now) });
  });
  for (const boat of WORLD.boats) {
    jobs.push({ d: Math.hypot(boat.x - cam.x, boat.z - cam.z), draw: () => drawFishingBoat(ctx, boat, now) });
  }
  for (const cloud of WORLD.clouds) {
    jobs.push({ d: Math.hypot(cloud.x - cam.x, cloud.z - cam.z), draw: () => drawCloud(ctx, cloud) });
  }
  jobs.sort((a, b) => b.d - a.d);
  for (const job of jobs) job.draw();
}

// Island outline radius wobble, fixed per island seed.
function shoreFactor(seed, i) {
  const rnd = seededRandom(seed * 1000 + i * 17);
  return 0.82 + rnd() * 0.3;
}

function islandPolygon(ctx, isle, shrink) {
  const lift = Math.min(170, isle.hill * Math.max(0, 1 - shrink * shrink) * 0.9);
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 30; i++) {
    const a = (i % 30) / 30 * Math.PI * 2;
    const r = isle.r * shrink * shoreFactor(isle.seed, i % 30);
    const p = project(isle.x + Math.cos(a) * r, lift, isle.z + Math.sin(a) * r);
    if (!p) { started = false; continue; }
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}

function drawIsland(ctx, isle, now) {
  const centre = project(isle.x, 0, isle.z);
  if (!centre && Math.hypot(isle.x - cam.x, isle.z - cam.z) > isle.r + 600) return;
  // Foam ring, sand beach, then two greens for the vegetated dome.
  islandPolygon(ctx, isle, 1.05);
  ctx.strokeStyle = "rgba(255,244,220,0.55)"; ctx.lineWidth = 3; ctx.stroke();
  islandPolygon(ctx, isle, 1.0);
  ctx.fillStyle = "#eac98d"; ctx.fill();
  islandPolygon(ctx, isle, 0.86);
  const top = centre ? centre.y - isle.r * 0.1 : 0;
  const grad = ctx.createLinearGradient(0, top, 0, top + 420);
  grad.addColorStop(0, "#7fae4e"); grad.addColorStop(0.55, "#3f7d46"); grad.addColorStop(1, "#26543c");
  ctx.fillStyle = grad; ctx.fill();
  islandPolygon(ctx, isle, 0.58);
  ctx.fillStyle = "rgba(38,84,52,0.85)"; ctx.fill();
  if (isle.fields) drawPatchworkFields(ctx, isle);
  drawIslandTrees(ctx, isle);
  if (isle.volcano) drawVolcano(ctx, isle);
  else if (isle.hill > 140) drawHill(ctx, isle);
  if (isle.town) drawCoastalTown(ctx, isle);
  if (isle.lighthouse) drawLighthouse(ctx, isle, now);
}

// Patchwork farm fields in wheat, clover and ploughed earth, seen from above.
function drawPatchworkFields(ctx, isle) {
  const rnd = seededRandom(isle.seed * 131);
  const colours = ["rgba(232,197,106,0.85)", "rgba(148,190,84,0.8)",
                   "rgba(146,96,58,0.8)", "rgba(96,160,92,0.85)", "rgba(214,164,84,0.85)"];
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * isle.r * 0.62;
    const cx = isle.x + Math.cos(a) * rr, cz = isle.z + Math.sin(a) * rr;
    const w = 130 + rnd() * 220, d = 90 + rnd() * 170, rot = rnd() * Math.PI;
    const corners = [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([ox, oz]) => {
      const x = cx + ox * Math.cos(rot) - oz * Math.sin(rot);
      const z = cz + ox * Math.sin(rot) + oz * Math.cos(rot);
      return project(x, terrainHeightAt(x, z) + 3, z);
    });
    if (corners.some((p) => !p)) continue;
    ctx.beginPath();
    corners.forEach((p, j) => j ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath();
    ctx.fillStyle = colours[i % colours.length]; ctx.fill();
    ctx.strokeStyle = "rgba(60,80,40,0.55)"; ctx.lineWidth = 1.4; ctx.stroke();
  }
}

function drawIslandTrees(ctx, isle) {
  const rnd = seededRandom(isle.seed * 91);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * isle.r * 0.72;
    const x = isle.x + Math.cos(a) * rr, z = isle.z + Math.sin(a) * rr;
    const p = project(x, terrainHeightAt(x, z) + 6, z);
    if (!p || p.depth > 11000) continue;
    const s = clamp(16 * p.s, 1, 13);
    ctx.fillStyle = i % 3 ? "#1f4d33" : "#2e6b3e";
    ctx.beginPath(); ctx.arc(p.x, p.y - s * 0.5, s * 0.55, 0, Math.PI * 2); ctx.fill();
  }
}

function drawHill(ctx, isle) {
  const apex = project(isle.x, isle.hill, isle.z);
  const left = project(isle.x - isle.r * 0.42, 0, isle.z);
  const right = project(isle.x + isle.r * 0.42, 0, isle.z);
  if (!apex || !left || !right) return;
  const grad = ctx.createLinearGradient(left.x, apex.y, right.x, apex.y);
  grad.addColorStop(0, "#5d8a52"); grad.addColorStop(1, "#2c5a44");
  ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(apex.x, apex.y); ctx.lineTo(right.x, right.y);
  ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
}

function drawVolcano(ctx, isle) {
  const apex = project(isle.x, isle.hill, isle.z);
  const left = project(isle.x - isle.r * 0.55, 0, isle.z);
  const right = project(isle.x + isle.r * 0.55, 0, isle.z);
  if (!apex || !left || !right) return;
  const grad = ctx.createLinearGradient(left.x, apex.y, right.x, apex.y);
  grad.addColorStop(0, "#8a5a63"); grad.addColorStop(0.5, "#5d3d5e"); grad.addColorStop(1, "#37284e");
  ctx.beginPath(); ctx.moveTo(left.x, left.y); ctx.lineTo(apex.x, apex.y); ctx.lineTo(right.x, right.y);
  ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  // Snowcap and a glowing crater with a smoke plume.
  const capW = (right.x - left.x) * 0.085, capH = (left.y - apex.y) * 0.2;
  ctx.beginPath();
  ctx.moveTo(apex.x - capW, apex.y + capH); ctx.lineTo(apex.x, apex.y - 2); ctx.lineTo(apex.x + capW, apex.y + capH);
  ctx.lineTo(apex.x + capW * 0.4, apex.y + capH * 0.72); ctx.lineTo(apex.x, apex.y + capH * 0.95);
  ctx.lineTo(apex.x - capW * 0.45, apex.y + capH * 0.7);
  ctx.closePath(); ctx.fillStyle = "#f6ecff"; ctx.fill();
  ctx.beginPath(); ctx.ellipse(apex.x, apex.y + capH * 0.55, capW * 0.42, capH * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ff7a33"; ctx.fill();
  ctx.fillStyle = "rgba(240,225,235,0.5)";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(apex.x + i * capW * 0.5, apex.y - 12 - i * capH * 0.42, capW * (0.4 + i * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }
}

// Lit-window houses clustered on the shore: the town the courier serves.
function drawCoastalTown(ctx, isle) {
  const rnd = seededRandom(isle.seed * 57);
  const baseAngle = -0.7;
  for (let i = 0; i < 30; i++) {
    const a = baseAngle + (rnd() - 0.5) * 1.15;
    const rr = isle.r * (0.55 + rnd() * 0.3);
    const x = isle.x + Math.cos(a) * rr, z = isle.z + Math.sin(a) * rr;
    const p = project(x, terrainHeightAt(x, z) + 4, z);
    if (!p || p.depth > 12000) continue;
    const w = clamp(26 * p.s, 2, 26), hgt = w * (0.7 + rnd() * 0.9);
    ctx.fillStyle = ["#f2d8b0", "#e8b48c", "#d98f6a", "#f6ead2"][i % 4];
    ctx.fillRect(p.x - w / 2, p.y - hgt, w, hgt);
    ctx.fillStyle = "#8a3b2e";
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.62, p.y - hgt); ctx.lineTo(p.x, p.y - hgt - w * 0.42); ctx.lineTo(p.x + w * 0.62, p.y - hgt);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd76a";
    if (w > 5) ctx.fillRect(p.x - w * 0.22, p.y - hgt * 0.62, w * 0.2, hgt * 0.26);
    if (w > 9) ctx.fillRect(p.x + w * 0.08, p.y - hgt * 0.4, w * 0.2, hgt * 0.26);
  }
}

// Striped lighthouse on the point, beam sweeping the dusk water.
function drawLighthouse(ctx, isle, now) {
  const x = isle.x + isle.r * 0.55, z = isle.z - isle.r * 0.35;
  const baseY = terrainHeightAt(x, z);
  const base = project(x, baseY, z);
  const top = project(x, baseY + 95, z);
  if (!base || !top) return;
  const w = clamp(17 * base.s, 3, 30);
  const hgt = base.y - top.y;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#f4f6ff" : "#c93a2e";
    const y0 = base.y - hgt * (i / 5), y1 = base.y - hgt * ((i + 1) / 5);
    const w0 = w * (1 - i * 0.09), w1 = w * (1 - (i + 1) * 0.09);
    ctx.beginPath();
    ctx.moveTo(base.x - w0 / 2, y0); ctx.lineTo(base.x + w0 / 2, y0);
    ctx.lineTo(base.x + w1 / 2, y1); ctx.lineTo(base.x - w1 / 2, y1);
    ctx.closePath(); ctx.fill();
  }
  // Lamp room and the rotating beam.
  ctx.fillStyle = "#241d33";
  ctx.fillRect(top.x - w * 0.34, top.y - hgt * 0.1, w * 0.68, hgt * 0.1);
  const sweep = Math.sin(now * 0.55 + isle.seed) * 0.9;
  const beamLen = clamp(320 * base.s, 40, 420);
  const grad = ctx.createLinearGradient(top.x, top.y, top.x + Math.cos(sweep) * beamLen, top.y + Math.sin(sweep) * beamLen * 0.24);
  grad.addColorStop(0, "rgba(255,240,180,0.55)");
  grad.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(top.x, top.y - 3);
  ctx.lineTo(top.x + Math.cos(sweep) * beamLen, top.y + Math.sin(sweep) * beamLen * 0.24 - beamLen * 0.07);
  ctx.lineTo(top.x + Math.cos(sweep) * beamLen, top.y + Math.sin(sweep) * beamLen * 0.24 + beamLen * 0.07);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.shadowColor = "#fff3c4"; ctx.shadowBlur = 22;
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(top.x, top.y - hgt * 0.05, Math.max(2.5, w * 0.2), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Fishing boat heading home: hull, mast, lantern and a foaming wake.
function drawFishingBoat(ctx, boat, now) {
  const drift = (now * boat.speed) % 900;
  const x = boat.x + Math.sin(boat.heading) * drift;
  const z = boat.z + Math.cos(boat.heading) * drift;
  const p = project(x, 2, z);
  if (!p || p.depth > 9000) return;
  const s = clamp(46 * p.s, 2, 54);
  // Wake: two fading foam lines astern.
  ctx.strokeStyle = "rgba(255,244,220,0.5)";
  ctx.lineWidth = Math.max(1, s * 0.05);
  for (const side of [-1, 1]) {
    const tail = project(x - Math.sin(boat.heading) * 150 + Math.cos(boat.heading) * side * 26, 1,
                         z - Math.cos(boat.heading) * 150 - Math.sin(boat.heading) * side * 26);
    if (!tail) continue;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(tail.x, tail.y); ctx.stroke();
  }
  // Hull with a cream stripe, cabin and mast lantern.
  ctx.beginPath();
  ctx.moveTo(p.x - s * 0.62, p.y - s * 0.12);
  ctx.lineTo(p.x + s * 0.62, p.y - s * 0.12);
  ctx.lineTo(p.x + s * 0.42, p.y + s * 0.14);
  ctx.lineTo(p.x - s * 0.42, p.y + s * 0.14);
  ctx.closePath(); ctx.fillStyle = "#7a3b2e"; ctx.fill();
  ctx.fillStyle = "#f6ead2";
  ctx.fillRect(p.x - s * 0.62, p.y - s * 0.17, s * 1.24, s * 0.07);
  ctx.fillStyle = "#f2d8b0";
  ctx.fillRect(p.x - s * 0.2, p.y - s * 0.42, s * 0.4, s * 0.26);
  ctx.strokeStyle = "#3a2a22"; ctx.lineWidth = Math.max(1, s * 0.045);
  ctx.beginPath(); ctx.moveTo(p.x + s * 0.28, p.y - s * 0.14); ctx.lineTo(p.x + s * 0.28, p.y - s * 0.95); ctx.stroke();
  ctx.save();
  ctx.shadowColor = "#ffd76a"; ctx.shadowBlur = 16;
  ctx.fillStyle = "#ffd76a";
  ctx.beginPath(); ctx.arc(p.x + s * 0.28, p.y - s * 0.95, Math.max(1.6, s * 0.07), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Runway 09: asphalt strip, threshold bars, centreline, edge + approach lights.
function drawRunway(ctx, now) {
  const rw = WORLD.runway;
  const corners = [
    project(rw.x - rw.halfWidth, 7, rw.z0), project(rw.x + rw.halfWidth, 7, rw.z0),
    project(rw.x + rw.halfWidth, 7, rw.z1), project(rw.x - rw.halfWidth, 7, rw.z1),
  ];
  if (corners.some((p) => !p)) return;
  ctx.beginPath();
  corners.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath();
  ctx.fillStyle = "#333a47"; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 2; ctx.stroke();
  // Threshold piano keys at the south end.
  for (let i = 0; i < 6; i++) {
    const x0 = rw.x - rw.halfWidth + 6 + i * ((rw.halfWidth * 2 - 12) / 6);
    quad(ctx, x0, rw.z0 + 14, x0 + 6, rw.z0 + 78, "#f4f6ff");
  }
  for (let z = rw.z0 + 130; z < rw.z1 - 60; z += 110) {
    quad(ctx, rw.x - 2.4, z, rw.x + 2.4, z + 56, "rgba(244,246,255,0.92)");
  }
  quad(ctx, rw.x - 20, rw.z0 + 150, rw.x - 11, rw.z0 + 240, "#f4f6ff");
  quad(ctx, rw.x + 11, rw.z0 + 150, rw.x + 20, rw.z0 + 240, "#f4f6ff");
  // Edge lights and the approach-light row reaching out over the water.
  const blink = 0.65 + 0.35 * Math.sin(now * 4);
  for (let z = rw.z0; z <= rw.z1; z += 92) {
    glowDot(ctx, rw.x - rw.halfWidth - 5, 9, z, "#ffc46a", blink);
    glowDot(ctx, rw.x + rw.halfWidth + 5, 9, z, "#ffc46a", blink);
  }
  for (let i = 1; i <= 7; i++) {
    glowDot(ctx, rw.x, 8, rw.z0 - i * 85, "#ffffff", blink);
    if (i === 4) { glowDot(ctx, rw.x - 26, 8, rw.z0 - i * 85, "#ffffff", blink);
                   glowDot(ctx, rw.x + 26, 8, rw.z0 - i * 85, "#ffffff", blink); }
  }
  // PAPI glidepath lights beside the touchdown zone.
  for (let i = 0; i < 4; i++) glowDot(ctx, rw.x - rw.halfWidth - 16 - i * 9, 10, rw.z0 + 190, i < 2 ? "#ff5545" : "#ffffff", 1);
}

function quad(ctx, x0, z0, x1, z1, colour) {
  const pts = [project(x0, 8, z0), project(x1, 8, z0), project(x1, 8, z1), project(x0, 8, z1)];
  if (pts.some((p) => !p)) return;
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = colour; ctx.fill();
}

function glowDot(ctx, x, y, z, colour, alpha) {
  const p = project(x, y, z);
  if (!p) return;
  const r = clamp(3.2 * p.s, 1.4, 7);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = colour; ctx.shadowBlur = r * 3.2;
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Golden courier ring: glowing hoop, chevron lamps, number, light beam.
function drawRing(ctx, ring, index, plane, now) {
  const p = project(ring.x, ring.y, ring.z);
  if (!p) return;
  const rx = ring.r * p.s;
  if (rx < 2) return;
  const ry = rx * 0.94;
  const isNext = index === plane.ringsDone;
  const isDone = index < plane.ringsDone;
  const pulse = isNext ? 1 + Math.sin(now * 3.4) * 0.035 : 1;
  ctx.save();
  if (isNext) { // beacon beam so the target reads from kilometres away
    const beam = ctx.createLinearGradient(p.x, p.y - ry * 2.6, p.x, p.y + ry);
    beam.addColorStop(0, "rgba(255,210,90,0)"); beam.addColorStop(1, "rgba(255,210,90,0.20)");
    ctx.fillStyle = beam;
    ctx.fillRect(p.x - rx * 0.16, p.y - ry * 2.6, rx * 0.32, ry * 3.6);
  }
  ctx.shadowColor = isDone ? "#57e389" : "#ffb84d";
  ctx.shadowBlur = isNext ? 34 : 14;
  ctx.strokeStyle = isDone ? "rgba(87,227,137,0.75)" : isNext ? "#ffd76a" : "rgba(255,190,90,0.55)";
  ctx.lineWidth = Math.max(2.5, rx * 0.085);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * pulse, ry * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,252,235,0.9)";
  ctx.lineWidth = Math.max(1, rx * 0.028);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.94 * pulse, ry * 0.94 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  // Chevron lamps around the hoop.
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + now * (isNext ? 0.7 : 0);
    const lx = p.x + Math.cos(a) * rx * pulse, ly = p.y + Math.sin(a) * ry * pulse;
    ctx.fillStyle = isDone ? "#57e389" : "#fff3c4";
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.6, rx * 0.045), 0, Math.PI * 2); ctx.fill();
  }
  if (rx > 26) {
    ctx.fillStyle = isDone ? "#b9ffd2" : "#ffe9a8";
    ctx.font = "800 " + Math.round(clamp(rx * 0.34, 14, 44)) + "px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(String(index + 1), p.x, p.y - ry - 12);
  }
  ctx.restore();
}

function drawCloud(ctx, cloud) {
  const p = project(cloud.x, cloud.y, cloud.z);
  if (!p) return;
  const base = cloud.r * p.s;
  if (base < 4) return;
  const rnd = seededRandom(cloud.seed);
  ctx.save();
  for (let i = 0; i < cloud.puffs; i++) {
    const ox = (rnd() - 0.5) * base * 1.5;
    const oy = (rnd() - 0.5) * base * 0.34;
    const r = base * (0.34 + rnd() * 0.3);
    const grad = ctx.createRadialGradient(p.x + ox, p.y + oy - r * 0.3, r * 0.1, p.x + ox, p.y + oy, r);
    grad.addColorStop(0, "rgba(255,226,214,0.88)");
    grad.addColorStop(0.7, "rgba(244,170,170,0.5)");
    grad.addColorStop(1, "rgba(220,140,170,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(p.x + ox, p.y + oy, r * 1.5, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
