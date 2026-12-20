// terrain.js — painter for the Emberwing sunset: a tiny software camera,
// gradient sky, glittering sea, islands with fields and towns, the volcano,
// lighthouses, lantern boats, clouds, courier rings and Runway 09.
// Revision note: dusk palette now drifts with altitude, islands get a warm
// rim-light on their sunward shore, and boats trail a faint phosphor wake.
"use strict";

// Canvas geometry shared by every renderer module.
const VIEW = { w: 1280, h: 720, cx: 640, cy: 360, f: 640, horizonY: 360 };
const SUN_AZIMUTH = -0.55; // sun hangs west-northwest of a northbound nose

// Camera basis, refreshed each frame by updateCamera().
let cam = { x: 0, y: 0, z: 0, fwd: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0] };

// --- small vector helpers (arrays of three numbers) -------------------------
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function wrapAngle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function mixColour(c1, c2, t) {
  const p = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  const ch = (i) => Math.round(p(c1, i) + (p(c2, i) - p(c1, i)) * clamp(t, 0, 1));
  return "rgb(" + ch(1) + "," + ch(3) + "," + ch(5) + ")";
}

// Position the eye behind (chase) or inside (cockpit) the mail plane and
// build an orthonormal basis tilted by a softened copy of its attitude, so
// the world rolls gently instead of snapping with every wing waggle.
function updateCamera(plane) {
  const chasing = plane.camera === "chase";
  const trail = chasing ? 54 : 2;
  const perch = chasing ? 16 : 4;
  cam.x = plane.x - Math.sin(plane.heading) * trail;
  cam.z = plane.z - Math.cos(plane.heading) * trail;
  cam.y = plane.y + perch;
  const gazePitch = plane.pitch * (chasing ? 0.5 : 0.92) - (chasing ? 0.045 : 0);
  const cp = Math.cos(gazePitch), sp = Math.sin(gazePitch);
  const sh = Math.sin(plane.heading), ch = Math.cos(plane.heading);
  cam.fwd = [sh * cp, sp, ch * cp];
  const flatRight = [ch, 0, -sh];
  const flatUp = cross(cam.fwd, flatRight);
  const bankTilt = plane.roll * (chasing ? 0.42 : 0.85);
  const cb = Math.cos(bankTilt), sb = Math.sin(bankTilt);
  cam.right = add(scale(flatRight, cb), scale(flatUp, sb));
  cam.up = add(scale(flatUp, cb), scale(flatRight, -sb));
  VIEW.horizonY = VIEW.cy + Math.tan(gazePitch) * VIEW.f;
}

// Project a world point; null when it sits behind the eye.
function project(x, y, z) {
  const rel = [x - cam.x, y - cam.y, z - cam.z];
  const ahead = dot(rel, cam.fwd);
  if (ahead < 9) return null;
  const k = VIEW.f / ahead;
  return { x: VIEW.cx + dot(rel, cam.right) * k, y: VIEW.cy - dot(rel, cam.up) * k, s: k, depth: ahead };
}

function sunScreenX(plane) {
  const bearingGap = wrapAngle(SUN_AZIMUTH - plane.heading);
  return VIEW.cx + Math.tan(bearingGap) * VIEW.f;
}

// Sky dome, sea sheet, sun, early stars, far peaks, glitter and gulls.
// The higher the plane climbs, the deeper the zenith blue becomes.
function drawSkyAndSea(ctx, plane, now) {
  const horizon = clamp(VIEW.horizonY, -200, VIEW.h + 200);
  const altitudeMix = clamp(plane.y / 1400, 0, 1);
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  sky.addColorStop(0, mixColour("#2b2a63", "#1c1f4e", altitudeMix));
  sky.addColorStop(0.42, "#7a3d7d");
  sky.addColorStop(0.72, "#e2603f");
  sky.addColorStop(1, "#ffb84d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, Math.max(horizon, 0));
  drawSunDisc(ctx, plane, horizon);
  drawFarPeaks(ctx, plane, horizon);
  const sea = ctx.createLinearGradient(0, horizon, 0, VIEW.h);
  sea.addColorStop(0, "#e8794a");
  sea.addColorStop(0.16, "#8e4a72");
  sea.addColorStop(0.5, "#274b7a");
  sea.addColorStop(1, "#12294f");
  ctx.fillStyle = sea;
  ctx.fillRect(0, Math.max(horizon, 0), VIEW.w, VIEW.h - Math.max(horizon, 0));
  drawEarlyStars(ctx, plane, horizon);
  drawSeaGlitter(ctx, plane, horizon, now);
  drawGullFlock(ctx, plane, now, horizon);
}

function drawSunDisc(ctx, plane, horizon) {
  const sx = sunScreenX(plane);
  if (sx < -280 || sx > VIEW.w + 280) return;
  const sy = horizon - 42;
  const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 260);
  halo.addColorStop(0, "rgba(255,214,140,0.95)");
  halo.addColorStop(0.25, "rgba(255,160,90,0.45)");
  halo.addColorStop(1, "rgba(255,140,80,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 270, sy - 270, 540, 540);
  ctx.fillStyle = "#ffe3a3";
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,240,200,0.9)";
  ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();
}

function drawEarlyStars(ctx, plane, horizon) {
  const dice = seededRandom(777);
  ctx.fillStyle = "rgba(255,244,214,0.85)";
  for (let i = 0; i < 90; i++) {
    const rawX = dice() * 1600 - plane.heading * 260;
    const sx = ((rawX % 1400) + 1400) % 1400 - 60;
    const sy = dice() * Math.max(horizon - 130, 40);
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(i * 1.7));
    ctx.globalAlpha = twinkle * clamp(1 - sy / Math.max(horizon, 1), 0.1, 1);
    const sz = i % 7 === 0 ? 2.4 : 1.4;
    ctx.fillRect(sx, sy, sz, sz);
  }
  ctx.globalAlpha = 1;
}

function drawFarPeaks(ctx, plane, horizon) {
  const layers = [
    { seed: 31, par: 150, lift: 88, tone: "rgba(84,58,104,0.5)" },
    { seed: 47, par: 260, lift: 56, tone: "rgba(62,44,88,0.65)" },
  ];
  for (const layer of layers) {
    const dice = seededRandom(layer.seed);
    const shift = ((plane.heading * layer.par) % 96 + 96) % 96;
    ctx.fillStyle = layer.tone;
    ctx.beginPath();
    ctx.moveTo(-140, horizon + 2);
    for (let x = -140; x <= VIEW.w + 140; x += 48) {
      ctx.lineTo(x - shift + 24, horizon - 8 - dice() * layer.lift);
      ctx.lineTo(x - shift + 48, horizon - 4 - dice() * layer.lift * 0.35);
    }
    ctx.lineTo(VIEW.w + 140, horizon + 2);
    ctx.closePath(); ctx.fill();
  }
}

function drawSeaGlitter(ctx, plane, horizon, now) {
  const sx = sunScreenX(plane);
  const dice = seededRandom(4242);
  for (let i = 0; i < 150; i++) {
    const t = dice();
    const gy = horizon + 6 + t * t * (VIEW.h - horizon - 12);
    if (gy > VIEW.h) continue;
    const spread = 26 + t * 330;
    const gx = sx + (dice() - 0.5) * 2 * spread + Math.sin(now * 1.4 + i) * 5;
    const len = 5 + t * 34 * (0.5 + dice());
    ctx.strokeStyle = "rgba(255," + (170 + Math.floor(dice() * 60)) + ",110," + (0.16 + t * 0.4) + ")";
    ctx.lineWidth = 1 + t * 2;
    ctx.beginPath(); ctx.moveTo(gx - len / 2, gy); ctx.lineTo(gx + len / 2, gy); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(190,200,255,0.10)";
  ctx.lineWidth = 1.4;
  for (let row = 0; row < 7; row++) {
    const wy = horizon + 26 + row * row * 11 + Math.sin(now * 0.7 + row) * 2;
    if (wy > VIEW.h - 6) break;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 64) {
      const yy = wy + Math.sin(x * 0.008 + row * 2.1 + now * 0.5) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

function drawGullFlock(ctx, plane, now, horizon) {
  ctx.strokeStyle = "rgba(40,30,60,0.75)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const drift = ((now * 14 + i * 173) % 1500) - 110;
    const bx = drift + (i % 3) * 36 - plane.heading * 110;
    const by = horizon - 150 - (i % 4) * 26 + Math.sin(now * 1.1 + i * 2.3) * 7;
    const flap = Math.sin(now * 6 + i * 1.9) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

// ---- world painter: everything sorted far-to-near --------------------------
function drawWorld(ctx, plane, now) {
  const jobs = [];
  const distFromEye = (wx, wz) => Math.hypot(wx - cam.x, wz - cam.z);
  for (const isle of WORLD.islands) {
    jobs.push({ d: distFromEye(isle.x, isle.z), paint: () => drawIsland(ctx, isle, now) });
  }
  const strip = WORLD.runway;
  jobs.push({ d: distFromEye(strip.x, (strip.z0 + strip.z1) / 2) - 500, paint: () => drawRunway(ctx, now) });
  WORLD.rings.forEach((ring, idx) => {
    jobs.push({ d: distFromEye(ring.x, ring.z), paint: () => drawCourierRing(ctx, ring, idx, plane, now) });
  });
  for (const boat of WORLD.boats) {
    jobs.push({ d: distFromEye(boat.x, boat.z), paint: () => drawLanternBoat(ctx, boat, now) });
  }
  for (const cloud of WORLD.clouds) {
    jobs.push({ d: distFromEye(cloud.x, cloud.z), paint: () => drawCloudBank(ctx, cloud, now) });
  }
  jobs.sort((a, b) => b.d - a.d);
  for (const job of jobs) job.paint();
}

// Wobbly shoreline radius factor so islands are not perfect circles.
function shoreWobble(seed, i) {
  const dice = seededRandom(seed * 1000 + i * 17);
  return 0.82 + dice() * 0.3;
}

function islandOutline(ctx, isle, shrink, lift) {
  const steps = 26;
  let started = false;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const ang = (i % steps) / steps * Math.PI * 2;
    const rad = isle.r * shrink * shoreWobble(isle.seed, i % steps);
    const pt = project(isle.x + Math.cos(ang) * rad, lift || 0, isle.z + Math.sin(ang) * rad);
    if (!pt) continue;
    if (!started) { ctx.moveTo(pt.x, pt.y); started = true; }
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();
  return started;
}

function drawIsland(ctx, isle, now) {
  const centre = project(isle.x, 0, isle.z);
  if (!centre && Math.hypot(isle.x - cam.x, isle.z - cam.z) > isle.r + 600) return;
  // Sandy apron, then grass dome, then a darker inner meadow.
  if (islandOutline(ctx, isle, 1.04, 0)) { ctx.fillStyle = "#e8b07a"; ctx.fill(); }
  if (islandOutline(ctx, isle, 0.97, 2)) {
    const g = ctx.createLinearGradient(0, centre ? centre.y - 160 : 0, 0, centre ? centre.y + 120 : VIEW.h);
    g.addColorStop(0, "#7fae56"); g.addColorStop(0.6, "#4e7d46"); g.addColorStop(1, "#33563d");
    ctx.fillStyle = g; ctx.fill();
  }
  if (islandOutline(ctx, isle, 0.62, 4)) { ctx.fillStyle = "rgba(46,92,58,0.55)"; ctx.fill(); }
  drawSunwardRim(ctx, isle);
  if (isle.volcano) drawVolcanoCone(ctx, isle, now);
  else drawIslandHill(ctx, isle);
  if (isle.fields) drawPatchwork(ctx, isle);
  drawPalmClusters(ctx, isle);
  if (isle.town) drawCoastalTown(ctx, isle, now);
  if (isle.lighthouse) drawLighthouseTower(ctx, isle, now);
}

// Warm rim-light tracing the western (sunward) shoreline.
function drawSunwardRim(ctx, isle) {
  ctx.strokeStyle = "rgba(255,190,110,0.55)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= 26; i++) {
    const ang = Math.PI * 0.55 + (i / 26) * Math.PI * 0.95;
    const rad = isle.r * 1.02 * shoreWobble(isle.seed, Math.round(ang / (Math.PI * 2) * 26) % 26);
    const pt = project(isle.x + Math.cos(ang) * rad, 3, isle.z + Math.sin(ang) * rad);
    if (!pt) continue;
    if (!started) { ctx.moveTo(pt.x, pt.y); started = true; } else ctx.lineTo(pt.x, pt.y);
  }
  if (started) ctx.stroke();
}

const FIELD_TONES = ["#c9a44e", "#8fae4e", "#b57e3e", "#6f9a52", "#d9b96a", "#7c8a3f", "#a86a44"];
function drawPatchwork(ctx, isle) {
  const dice = seededRandom(isle.seed * 131);
  for (let i = 0; i < 22; i++) {
    const ang = dice() * Math.PI * 2;
    const rad = isle.r * (0.18 + dice() * 0.62);
    const fx = isle.x + Math.cos(ang) * rad;
    const fz = isle.z + Math.sin(ang) * rad;
    const half = 90 + dice() * 170;
    const yaw = dice() * Math.PI;
    const corners = [[-1, -0.6], [1, -0.6], [1, 0.6], [-1, 0.6]].map(([u, v]) => {
      const wx = fx + (u * Math.cos(yaw) - v * Math.sin(yaw)) * half;
      const wz = fz + (u * Math.sin(yaw) + v * Math.cos(yaw)) * half;
      return project(wx, terrainHeightAt(wx, wz) + 3, wz);
    });
    if (corners.some((c) => !c)) continue;
    ctx.fillStyle = FIELD_TONES[i % FIELD_TONES.length];
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    corners.forEach((c, j) => (j === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    // Crop rows: three faint stripes across each parcel.
    ctx.strokeStyle = "rgba(60,44,20,0.25)"; ctx.lineWidth = 1;
    for (let row = 1; row <= 3; row++) {
      const t = row / 4;
      const ax = corners[0].x + (corners[3].x - corners[0].x) * t;
      const ay = corners[0].y + (corners[3].y - corners[0].y) * t;
      const bx = corners[1].x + (corners[2].x - corners[1].x) * t;
      const by = corners[1].y + (corners[2].y - corners[1].y) * t;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
  }
}

function drawPalmClusters(ctx, isle) {
  const dice = seededRandom(isle.seed * 91);
  for (let i = 0; i < 46; i++) {
    const ang = dice() * Math.PI * 2;
    const rad = isle.r * (0.25 + dice() * 0.66);
    const tx = isle.x + Math.cos(ang) * rad;
    const tz = isle.z + Math.sin(ang) * rad;
    const pt = project(tx, terrainHeightAt(tx, tz) + 6, tz);
    if (!pt) continue;
    const s = clamp(17 * pt.s, 1, 14);
    ctx.fillStyle = i % 5 === 0 ? "#2e6b3e" : "#1f5233";
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - s * 1.7);
    ctx.lineTo(pt.x - s * 0.75, pt.y);
    ctx.lineTo(pt.x + s * 0.75, pt.y);
    ctx.closePath(); ctx.fill();
    if (s > 5) { // trunk tick on near trees
      ctx.strokeStyle = "#5a4030"; ctx.lineWidth = Math.max(1, s * 0.14);
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x, pt.y + s * 0.45); ctx.stroke();
    }
  }
}

function drawIslandHill(ctx, isle) {
  const apex = project(isle.x, isle.hill, isle.z);
  const footL = project(isle.x - isle.r * 0.42, 0, isle.z);
  const footR = project(isle.x + isle.r * 0.42, 0, isle.z);
  if (!apex || !footL || !footR) return;
  const g = ctx.createLinearGradient(footL.x, apex.y, footR.x, footR.y);
  g.addColorStop(0, "#5d8a4c"); g.addColorStop(0.55, "#3f6b42"); g.addColorStop(1, "#2a4a38");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(footL.x, footL.y);
  ctx.quadraticCurveTo(apex.x - (apex.x - footL.x) * 0.25, apex.y + (footL.y - apex.y) * 0.3, apex.x, apex.y);
  ctx.quadraticCurveTo(apex.x + (footR.x - apex.x) * 0.25, apex.y + (footR.y - apex.y) * 0.3, footR.x, footR.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,205,140,0.35)";
  ctx.beginPath(); ctx.arc(apex.x, apex.y, clamp(10 * apex.s, 1.5, 9), 0, Math.PI * 2); ctx.fill();
}

function drawVolcanoCone(ctx, isle, now) {
  const apex = project(isle.x, isle.hill, isle.z);
  const footL = project(isle.x - isle.r * 0.55, 0, isle.z);
  const footR = project(isle.x + isle.r * 0.55, 0, isle.z);
  if (!apex || !footL || !footR) return;
  const g = ctx.createLinearGradient(footL.x, apex.y, footR.x, footR.y);
  g.addColorStop(0, "#7a5a52"); g.addColorStop(0.5, "#5a423e"); g.addColorStop(1, "#3c2c30");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(footL.x, footL.y); ctx.lineTo(apex.x, apex.y); ctx.lineTo(footR.x, footR.y);
  ctx.closePath(); ctx.fill();
  // Lava seams crawling down the flanks.
  ctx.strokeStyle = "rgba(255,110,50,0.75)"; ctx.lineWidth = 2;
  for (const t of [0.22, 0.5, 0.78]) {
    const baseX = footL.x + (footR.x - footL.x) * t;
    const baseY = footL.y + (footR.y - footL.y) * t;
    ctx.beginPath();
    ctx.moveTo(apex.x, apex.y + 4);
    ctx.quadraticCurveTo((apex.x + baseX) / 2 + Math.sin(t * 9) * 12, (apex.y + baseY) / 2, baseX, baseY);
    ctx.stroke();
  }
  // Crater glow plus a lazy smoke plume drifting east.
  const glowR = clamp(46 * apex.s, 3, 40);
  const glow = ctx.createRadialGradient(apex.x, apex.y, 1, apex.x, apex.y, glowR);
  glow.addColorStop(0, "rgba(255,180,80,0.95)"); glow.addColorStop(1, "rgba(255,90,40,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(apex.x, apex.y, glowR, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 7; i++) {
    const rise = ((now * 9 + i * 34) % 240);
    const px = apex.x + rise * 0.55 + Math.sin(now * 0.6 + i) * 8;
    const py = apex.y - 14 - rise;
    const pr = clamp((16 + rise * 0.22) * apex.s, 2, 64);
    ctx.fillStyle = "rgba(210,190,200," + (0.34 - rise / 240 * 0.26) + ")";
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCoastalTown(ctx, isle, now) {
  const dice = seededRandom(isle.seed * 57);
  const wallTones = ["#f2d8b8", "#e8b48c", "#f6ead2", "#d99a72", "#eac9a0"];
  for (let i = 0; i < 34; i++) {
    const ang = dice() * Math.PI * 2;
    const rad = isle.r * (0.45 + dice() * 0.42);
    const hx = isle.x + Math.cos(ang) * rad;
    const hz = isle.z + Math.sin(ang) * rad;
    const pt = project(hx, terrainHeightAt(hx, hz) + 4, hz);
    if (!pt) continue;
    const w = clamp(27 * pt.s, 2, 27);
    const hgt = w * (0.7 + dice() * 0.9);
    ctx.fillStyle = wallTones[i % wallTones.length];
    ctx.fillRect(pt.x - w / 2, pt.y - hgt, w, hgt);
    ctx.fillStyle = i % 3 === 0 ? "#a84a3a" : "#8c3d34"; // tiled roofs
    ctx.beginPath();
    ctx.moveTo(pt.x - w * 0.62, pt.y - hgt);
    ctx.lineTo(pt.x, pt.y - hgt - w * 0.42);
    ctx.lineTo(pt.x + w * 0.62, pt.y - hgt);
    ctx.closePath(); ctx.fill();
    if (w > 9) { // lit windows as dusk falls
      ctx.fillStyle = "rgba(255,214,120," + (0.65 + 0.35 * Math.sin(now * 2 + i * 3.1)) + ")";
      const win = Math.max(1.6, w * 0.16);
      ctx.fillRect(pt.x - w * 0.28, pt.y - hgt * 0.62, win, win * 1.3);
      ctx.fillRect(pt.x + w * 0.12, pt.y - hgt * 0.4, win, win * 1.3);
    }
  }
  // Harbour string-lights along the shore nearest the sea lane.
  ctx.fillStyle = "rgba(255,200,110,0.9)";
  for (let i = 0; i < 14; i++) {
    const ang = Math.PI * 0.9 + i * 0.09;
    const rad = isle.r * 0.94;
    const pt = project(isle.x + Math.cos(ang) * rad, 14 + Math.sin(i * 1.4) * 3, isle.z + Math.sin(ang) * rad);
    if (!pt) continue;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, clamp(2.4 * pt.s, 0.8, 3.2), 0, Math.PI * 2); ctx.fill();
  }
}

function drawLighthouseTower(ctx, isle, now) {
  const lx = isle.x + isle.r * 0.55;
  const lz = isle.z + isle.r * 0.3;
  const baseY = terrainHeightAt(lx, lz);
  const foot = project(lx, baseY, lz);
  const crown = project(lx, baseY + 98, lz);
  if (!foot || !crown) return;
  const w = clamp(17 * foot.s, 3, 30);
  // Rotating beam first, so the tower paints over its root.
  const sweep = now * 0.55 + isle.seed;
  const beamLen = clamp(330 * foot.s, 40, 430);
  const beam = ctx.createLinearGradient(crown.x, crown.y, crown.x + Math.cos(sweep) * beamLen, crown.y + Math.sin(sweep) * beamLen * 0.28);
  beam.addColorStop(0, "rgba(255,236,170,0.5)"); beam.addColorStop(1, "rgba(255,236,170,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(crown.x, crown.y);
  ctx.lineTo(crown.x + Math.cos(sweep) * beamLen, crown.y + Math.sin(sweep) * beamLen * 0.28 - beamLen * 0.09);
  ctx.lineTo(crown.x + Math.cos(sweep) * beamLen, crown.y + Math.sin(sweep) * beamLen * 0.28 + beamLen * 0.09);
  ctx.closePath(); ctx.fill();
  // Striped shaft: alternate cream and signal red bands.
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const t0 = i / bands, t1 = (i + 1) / bands;
    const y0 = foot.y + (crown.y - foot.y) * t0;
    const y1 = foot.y + (crown.y - foot.y) * t1;
    const w0 = w * (1 - t0 * 0.35), w1 = w * (1 - t1 * 0.35);
    ctx.fillStyle = i % 2 === 0 ? "#f4ead8" : "#c8452e";
    ctx.beginPath();
    ctx.moveTo(foot.x - w0 / 2, y0); ctx.lineTo(foot.x + w0 / 2, y0);
    ctx.lineTo(foot.x + w1 / 2, y1); ctx.lineTo(foot.x - w1 / 2, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#33304a";
  ctx.fillRect(crown.x - w * 0.42, crown.y - w * 0.5, w * 0.84, w * 0.55);
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath(); ctx.arc(crown.x, crown.y - w * 0.22, Math.max(2, w * 0.2), 0, Math.PI * 2); ctx.fill();
}

function drawLanternBoat(ctx, boat, now) {
  const driftX = boat.x + Math.sin(boat.heading) * ((now * boat.speed + boat.seed * 90) % 700 - 350);
  const driftZ = boat.z + Math.cos(boat.heading) * ((now * boat.speed + boat.seed * 90) % 700 - 350);
  const bob = Math.sin(now * 1.3 + boat.seed) * 1.6;
  const pt = project(driftX, 2 + bob, driftZ);
  if (!pt) return;
  const s = clamp(48 * pt.s, 2, 56);
  // Phosphor wake: two fading V arms behind the hull.
  ctx.strokeStyle = "rgba(150,230,210,0.35)"; ctx.lineWidth = Math.max(1, s * 0.05);
  for (const side of [-1, 1]) {
    const tail = project(
      driftX - Math.sin(boat.heading) * 165 + Math.cos(boat.heading) * side * 30, 1,
      driftZ - Math.cos(boat.heading) * 165 - Math.sin(boat.heading) * side * 30);
    if (!tail) continue;
    ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(tail.x, tail.y); ctx.stroke();
  }
  // Hull, cabin, mast and the namesake lantern.
  ctx.fillStyle = "#4a3226";
  ctx.beginPath();
  ctx.moveTo(pt.x - s * 0.85, pt.y);
  ctx.lineTo(pt.x + s * 0.85, pt.y);
  ctx.lineTo(pt.x + s * 0.55, pt.y + s * 0.3);
  ctx.lineTo(pt.x - s * 0.55, pt.y + s * 0.3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8dcc4";
  ctx.fillRect(pt.x - s * 0.28, pt.y - s * 0.34, s * 0.56, s * 0.34);
  ctx.strokeStyle = "#3a2a20"; ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath(); ctx.moveTo(pt.x + s * 0.42, pt.y); ctx.lineTo(pt.x + s * 0.42, pt.y - s * 0.95); ctx.stroke();
  const flicker = 0.8 + 0.2 * Math.sin(now * 7 + boat.seed * 4);
  const lampR = Math.max(1.6, s * 0.14) * flicker;
  const lampGlow = ctx.createRadialGradient(pt.x + s * 0.42, pt.y - s * 0.95, 0.5, pt.x + s * 0.42, pt.y - s * 0.95, lampR * 4);
  lampGlow.addColorStop(0, "rgba(255,220,140,0.9)"); lampGlow.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(pt.x + s * 0.42, pt.y - s * 0.95, lampR * 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffe6a8";
  ctx.beginPath(); ctx.arc(pt.x + s * 0.42, pt.y - s * 0.95, lampR, 0, Math.PI * 2); ctx.fill();
}

// Flat quad on the ground plane, used for runway paint.
function groundQuad(ctx, x0, z0, x1, z1, colour, lift) {
  const y = lift == null ? 8 : lift;
  const pts = [project(x0, y, z0), project(x1, y, z0), project(x1, y, z1), project(x0, y, z1)];
  if (pts.some((p) => !p)) return false;
  ctx.fillStyle = colour;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath(); ctx.fill();
  return true;
}

function glowDot(ctx, x, y, z, colour, alpha) {
  const pt = project(x, y, z);
  if (!pt) return;
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(pt.x, pt.y, clamp(3.4 * pt.s, 1.4, 7.5), 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawRunway(ctx, now) {
  const rw = WORLD.runway;
  // Apron and asphalt slab.
  groundQuad(ctx, rw.x - rw.halfWidth - 26, rw.z0 - 60, rw.x + rw.halfWidth + 26, rw.z1 + 60, "#6d7a5e", 6);
  groundQuad(ctx, rw.x - rw.halfWidth, rw.z0, rw.x + rw.halfWidth, rw.z1, "#3c4050", 7);
  // Threshold bars at both ends.
  for (const endZ of [rw.z0 + 26, rw.z1 - 26]) {
    for (let i = -2; i <= 2; i++) {
      groundQuad(ctx, rw.x + i * 13 - 4, endZ - 22, rw.x + i * 13 + 4, endZ + 22, "#e8e4d4", 8);
    }
  }
  // Centreline dashes marching down the strip.
  for (let z = rw.z0 + 90; z < rw.z1 - 80; z += 96) {
    groundQuad(ctx, rw.x - 2.4, z, rw.x + 2.4, z + 46, "#f4f0dc", 8);
  }
  // Edge lights: amber, breathing in a slow chase sequence.
  for (let z = rw.z0; z <= rw.z1; z += 92) {
    const pulse = 0.55 + 0.45 * Math.sin(now * 2.4 - z * 0.012);
    glowDot(ctx, rw.x - rw.halfWidth - 7, 10, z, "#ffb84d", pulse);
    glowDot(ctx, rw.x + rw.halfWidth + 7, 10, z, "#ffb84d", pulse);
  }
  // PAPI-style approach lights guarding the southern threshold.
  const papiTones = ["#ff5a4a", "#ff5a4a", "#ffe9a8", "#ffe9a8"];
  papiTones.forEach((tone, i) => glowDot(ctx, rw.x - rw.halfWidth - 34 - i * 16, 12, rw.z0 - 30, tone, 0.95));
  // Little tower and hangar beside the strip, windows lit.
  const tower = project(rw.x + 150, 6, -120);
  if (tower) {
    const tw = clamp(54 * tower.s, 4, 58);
    ctx.fillStyle = "#e2d4ba";
    ctx.fillRect(tower.x - tw * 0.18, tower.y - tw * 1.15, tw * 0.36, tw * 1.15);
    ctx.fillStyle = "#2e3a52";
    ctx.fillRect(tower.x - tw * 0.3, tower.y - tw * 1.42, tw * 0.6, tw * 0.3);
    ctx.fillStyle = "rgba(255,220,140,0.9)";
    ctx.fillRect(tower.x - tw * 0.24, tower.y - tw * 1.36, tw * 0.48, tw * 0.16);
    ctx.fillStyle = "#9a5a40";
    ctx.beginPath();
    ctx.moveTo(tower.x + tw * 0.5, tower.y);
    ctx.lineTo(tower.x + tw * 0.5, tower.y - tw * 0.42);
    ctx.quadraticCurveTo(tower.x + tw * 1.15, tower.y - tw * 0.78, tower.x + tw * 1.8, tower.y - tw * 0.42);
    ctx.lineTo(tower.x + tw * 1.8, tower.y);
    ctx.closePath(); ctx.fill();
  }
}

function drawCourierRing(ctx, ring, index, plane, now) {
  const centre = project(ring.x, ring.y, ring.z);
  if (!centre) return;
  const isNext = index === plane.ringsDone;
  const isDone = index < plane.ringsDone;
  const pulse = isNext ? 1 + Math.sin(now * 3.2) * 0.045 : 1;
  const rx = Math.max(4, ring.r * centre.s * pulse);
  const ry = rx * 0.92;
  if (rx < 5) { // far away: just a beacon sparkle
    glowDot(ctx, ring.x, ring.y, ring.z, isNext ? "#ffd76a" : "#c9a44e", isDone ? 0.35 : 0.9);
    return;
  }
  // Halo wash behind the active ring.
  if (isNext) {
    const halo = ctx.createRadialGradient(centre.x, centre.y, rx * 0.4, centre.x, centre.y, rx * 1.7);
    halo.addColorStop(0, "rgba(255,200,90,0.28)"); halo.addColorStop(1, "rgba(255,200,90,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(centre.x, centre.y, rx * 1.7, 0, Math.PI * 2); ctx.fill();
  }
  const tube = clamp(rx * 0.085, 2.5, 17);
  ctx.lineWidth = tube;
  ctx.strokeStyle = isDone ? "rgba(150,170,150,0.45)" : isNext ? "#ffd76a" : "rgba(232,180,92,0.8)";
  ctx.beginPath(); ctx.ellipse(centre.x, centre.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = Math.max(1.2, tube * 0.36);
  ctx.strokeStyle = isDone ? "rgba(220,230,220,0.4)" : "rgba(255,246,214,0.95)";
  ctx.beginPath(); ctx.ellipse(centre.x, centre.y, rx, ry, 0, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
  // Stud lights around the hoop; the next ring's studs chase each other.
  const studs = 12;
  for (let i = 0; i < studs; i++) {
    const ang = i / studs * Math.PI * 2;
    const lit = isNext && ((i + Math.floor(now * 6)) % studs) < 4;
    ctx.fillStyle = isDone ? "rgba(170,190,170,0.5)" : lit ? "#fff3c4" : "#e8a84e";
    ctx.beginPath();
    ctx.arc(centre.x + Math.cos(ang) * rx, centre.y + Math.sin(ang) * ry, Math.max(1.4, tube * 0.34), 0, Math.PI * 2);
    ctx.fill();
  }
  // Order numeral floating at the crown of the hoop.
  if (rx > 26) {
    ctx.font = "800 " + Math.round(clamp(rx * 0.34, 14, 44)) + "px 'Segoe UI', sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = isDone ? "rgba(220,230,220,0.65)" : "#fff3c4";
    ctx.fillText(isDone ? "✓" : String(index + 1), centre.x, centre.y - ry - tube * 1.5);
  }
  // Guide ribbon of sparks dropping from the active ring toward the sea.
  if (isNext) {
    for (let i = 1; i <= 5; i++) {
      const dropY = ring.y - i * (ring.y / 6);
      glowDot(ctx, ring.x, dropY, ring.z, "#ffd76a", 0.5 - i * 0.08);
    }
  }
}

function drawCloudBank(ctx, cloud, now) {
  const driftedX = cloud.x + Math.sin(now * 0.02 + cloud.seed) * 60;
  const centre = project(driftedX, cloud.y, cloud.z);
  if (!centre) return;
  const baseR = cloud.r * centre.s;
  if (baseR < 4) return;
  const dice = seededRandom(cloud.seed);
  // Shadow belly first, then sun-kissed puffs on top.
  for (let i = 0; i < cloud.puffs; i++) {
    const offX = (dice() - 0.5) * baseR * 1.5;
    const offY = (dice() - 0.5) * baseR * 0.34;
    const puffR = baseR * (0.34 + dice() * 0.3);
    ctx.fillStyle = "rgba(122,84,120,0.5)";
    ctx.beginPath(); ctx.ellipse(centre.x + offX, centre.y + offY + puffR * 0.3, puffR, puffR * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    const puff = ctx.createRadialGradient(centre.x + offX - puffR * 0.3, centre.y + offY - puffR * 0.3, puffR * 0.1, centre.x + offX, centre.y + offY, puffR);
    puff.addColorStop(0, "rgba(255,224,196,0.92)");
    puff.addColorStop(0.65, "rgba(244,176,150,0.78)");
    puff.addColorStop(1, "rgba(214,140,140,0.25)");
    ctx.fillStyle = puff;
    ctx.beginPath(); ctx.ellipse(centre.x + offX, centre.y + offY, puffR, puffR * 0.56, 0, 0, Math.PI * 2); ctx.fill();
  }
}
