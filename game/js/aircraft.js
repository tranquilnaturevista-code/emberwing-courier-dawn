// aircraft.js — the Emberwing mail plane herself: a chunky orange courier
// seen from behind in chase view, plus her lamp-lit six-gauge cockpit.
// Revision note: rivet rows and a mail satchel emblem joined the paintwork,
// exhaust puffs trail at high throttle, and the panel gained a clock.
"use strict";

// Chase portrait: low in frame so the next ring stays in sight, rolling a
// softened copy of the bank while the engine note would rise and fall.
function drawChaseAircraft(ctx, plane, now) {
  const anchorX = VIEW.cx;
  const anchorY = VIEW.h * 0.70 - plane.pitch * 120;
  ctx.save();
  ctx.translate(anchorX, anchorY);
  ctx.rotate(plane.roll * 0.58);
  ctx.scale(0.84, 0.84);
  ctx.translate(0, Math.sin(now * 2.1) * 3);
  paintExhaustPuffs(ctx, plane, now);
  paintPropellerDisc(ctx, plane, now);
  paintMainWing(ctx, plane);
  paintTailFeathers(ctx);
  paintFuselage(ctx);
  paintCanopy(ctx);
  paintUndercarriage(ctx, plane);
  paintNavLights(ctx, now);
  ctx.restore();
}

function paintExhaustPuffs(ctx, plane, now) {
  if (plane.throttle < 0.55) return;
  for (let i = 0; i < 6; i++) {
    const phase = (now * 2.6 + i / 6) % 1;
    const px = (i % 2 === 0 ? -34 : 34) + Math.sin(i * 4.2) * 6;
    const py = 96 + phase * 130;
    const pr = 7 + phase * 26;
    ctx.fillStyle = "rgba(226,214,226," + (0.20 * (1 - phase) * plane.throttle) + ")";
    ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  }
}

function paintPropellerDisc(ctx, plane, now) {
  const vigour = 0.25 + plane.throttle * 0.75;
  ctx.save();
  ctx.translate(0, -118);
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 30, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(240,240,255," + (0.10 + vigour * 0.10) + ")"; ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.rotate(Math.sin(now * 40) * 0.06);
  ctx.fillStyle = "rgba(60,44,40,0.55)";
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(side * 58, 0, 58, 7, side * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,214,120,0.75)"; // painted blade tips
    ctx.beginPath(); ctx.ellipse(side * 108, side * 4, 10, 6, side * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(60,44,40,0.55)";
  }
  ctx.fillStyle = "#7a3a22";
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function paintMainWing(ctx, plane) {
  const flex = Math.sin(plane.roll) * 10;
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, -30, side * 300, 30);
    grad.addColorStop(0, "#e8641f"); grad.addColorStop(0.75, "#c94a17"); grad.addColorStop(1, "#8f2f10");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 26, -34);
    ctx.lineTo(side * 292, 6 + flex * side);
    ctx.lineTo(side * 306, 30 + flex * side);
    ctx.lineTo(side * 300, 52 + flex * side);
    ctx.lineTo(side * 30, 34);
    ctx.closePath(); ctx.fill();
    // Cream tip cap and a cream cheatline stripe.
    ctx.fillStyle = "#f6ead2";
    ctx.beginPath();
    ctx.moveTo(side * 262, 2 + flex * side);
    ctx.lineTo(side * 292, 6 + flex * side);
    ctx.lineTo(side * 306, 30 + flex * side);
    ctx.lineTo(side * 300, 52 + flex * side);
    ctx.lineTo(side * 268, 46 + flex * side);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(246,234,210,0.8)"; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 40, -16);
    ctx.lineTo(side * 256, 12 + flex * side);
    ctx.stroke();
    // Aileron hinge line, plus a drooped flap when flaps are down.
    ctx.strokeStyle = "rgba(90,30,10,0.55)"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(side * 150, 30 + flex * side * 0.6);
    ctx.lineTo(side * 296, 46 + flex * side);
    ctx.stroke();
    if (plane.flapsDown) {
      ctx.fillStyle = "#a83e14";
      ctx.beginPath();
      ctx.moveTo(side * 44, 34);
      ctx.lineTo(side * 148, 38 + flex * side * 0.6);
      ctx.lineTo(side * 146, 58 + flex * side * 0.6);
      ctx.lineTo(side * 46, 54);
      ctx.closePath(); ctx.fill();
    }
    // Courier roundel: cream ring, ember core, tiny envelope bar.
    const rx = side * 205, ry = 22 + flex * side;
    ctx.fillStyle = "#f6ead2";
    ctx.beginPath(); ctx.arc(rx, ry, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c94a17";
    ctx.beginPath(); ctx.arc(rx, ry, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd76a";
    ctx.fillRect(rx - 8, ry - 3, 16, 6);
    // Rivet row along the spar.
    ctx.fillStyle = "rgba(255,230,200,0.65)";
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      ctx.beginPath();
      ctx.arc(side * (52 + t * 210), -4 + t * (22 + flex * side), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintTailFeathers(ctx) {
  for (const side of [-1, 1]) {
    const grad = ctx.createLinearGradient(0, 90, side * 130, 130);
    grad.addColorStop(0, "#d95a1e"); grad.addColorStop(1, "#93320f");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(side * 14, 92);
    ctx.lineTo(side * 128, 112);
    ctx.lineTo(side * 134, 130);
    ctx.lineTo(side * 16, 122);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f6ead2";
    ctx.beginPath();
    ctx.moveTo(side * 108, 108); ctx.lineTo(side * 128, 112);
    ctx.lineTo(side * 134, 130); ctx.lineTo(side * 112, 126);
    ctx.closePath(); ctx.fill();
  }
  // Fin rising behind the canopy, cream flash and registration ticks.
  const fin = ctx.createLinearGradient(0, 30, 0, 125);
  fin.addColorStop(0, "#e8641f"); fin.addColorStop(1, "#a83e14");
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-9, 126);
  ctx.lineTo(-7, 44);
  ctx.quadraticCurveTo(0, 30, 9, 44);
  ctx.lineTo(11, 126);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f6ead2";
  ctx.beginPath();
  ctx.moveTo(-7, 66); ctx.lineTo(9, 60); ctx.lineTo(10, 84); ctx.lineTo(-8, 90);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7a2c10";
  ctx.font = "800 13px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("09", 1, 80);
}

function paintFuselage(ctx) {
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, "#8f2f10");
  body.addColorStop(0.32, "#e8641f");
  body.addColorStop(0.52, "#f07c30");
  body.addColorStop(0.78, "#c94a17");
  body.addColorStop(1, "#7e2a0e");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -128);
  ctx.bezierCurveTo(34, -122, 46, -70, 44, -10);
  ctx.bezierCurveTo(42, 60, 30, 118, 12, 138);
  ctx.lineTo(-12, 138);
  ctx.bezierCurveTo(-30, 118, -42, 60, -44, -10);
  ctx.bezierCurveTo(-46, -70, -34, -122, 0, -128);
  ctx.closePath(); ctx.fill();
  // Cream cheatline sweeping along both flanks.
  ctx.strokeStyle = "rgba(246,234,210,0.9)"; ctx.lineWidth = 6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 40, -52);
    ctx.bezierCurveTo(side * 44, 10, side * 34, 80, side * 16, 128);
    ctx.stroke();
  }
  // Mail satchel emblem on the spine, behind the canopy.
  ctx.save();
  ctx.translate(0, 74);
  ctx.fillStyle = "#f6ead2";
  roundRectPath(ctx, -19, -13, 38, 26, 4); ctx.fill();
  ctx.strokeStyle = "#a83e14"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-19, -13); ctx.lineTo(0, 3); ctx.lineTo(19, -13);
  ctx.stroke();
  ctx.fillStyle = "#c94a17";
  ctx.beginPath(); ctx.arc(0, 5, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Panel seams and cooling slots near the cowling.
  ctx.strokeStyle = "rgba(90,30,10,0.5)"; ctx.lineWidth = 2;
  for (const seamY of [-88, -30, 34, 104]) {
    ctx.beginPath();
    ctx.moveTo(-40 + Math.abs(seamY) * 0.08, seamY);
    ctx.quadraticCurveTo(0, seamY + 9, 40 - Math.abs(seamY) * 0.08, seamY);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(60,22,8,0.7)";
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) ctx.fillRect(side * 30 - 2, -104 + i * 9, 4, 5);
  }
}

function paintCanopy(ctx) {
  const glass = ctx.createLinearGradient(-26, -78, 26, 6);
  glass.addColorStop(0, "#bfe3f2");
  glass.addColorStop(0.45, "#5d84a8");
  glass.addColorStop(1, "#2e4460");
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.bezierCurveTo(24, -80, 30, -44, 27, -6);
  ctx.bezierCurveTo(24, 16, 12, 26, 0, 26);
  ctx.bezierCurveTo(-12, 26, -24, 16, -27, -6);
  ctx.bezierCurveTo(-30, -44, -24, -80, 0, -84);
  ctx.closePath(); ctx.fill();
  // Sunset glint sliding across the perspex.
  ctx.fillStyle = "rgba(255,196,120,0.55)";
  ctx.beginPath();
  ctx.ellipse(-9, -52, 8, 24, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(246,234,210,0.85)"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -84); ctx.lineTo(0, 26);
  ctx.moveTo(-27, -24); ctx.quadraticCurveTo(0, -14, 27, -24);
  ctx.stroke();
  // Pilot silhouette: cap and shoulders.
  ctx.fillStyle = "rgba(38,30,44,0.85)";
  ctx.beginPath(); ctx.arc(0, -34, 11, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -8, 17, 13, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#c94a17";
  ctx.beginPath(); ctx.ellipse(0, -43, 12, 5, 0, Math.PI, Math.PI * 2); ctx.fill();
}

function paintUndercarriage(ctx, plane) {
  if (!plane.gearDown) {
    // Closed gear doors: two faint seams under the wing roots.
    ctx.strokeStyle = "rgba(90,30,10,0.6)"; ctx.lineWidth = 2.5;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 58, 40); ctx.lineTo(side * 96, 46); ctx.stroke();
    }
    return;
  }
  for (const side of [-1, 1]) {
    ctx.strokeStyle = "#d8d2c4"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(side * 62, 42); ctx.lineTo(side * 84, 104); ctx.stroke();
    ctx.strokeStyle = "#8c8578"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(side * 62, 42); ctx.lineTo(side * 84, 104); ctx.stroke();
    // Spatted wheel with cream hub.
    ctx.fillStyle = "#2c2c34";
    ctx.beginPath(); ctx.ellipse(side * 88, 118, 15, 21, side * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f6ead2";
    ctx.beginPath(); ctx.arc(side * 88, 118, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c94a17";
    ctx.beginPath(); ctx.arc(side * 88, 118, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  // Tail wheel.
  ctx.strokeStyle = "#d8d2c4"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 132); ctx.lineTo(0, 152); ctx.stroke();
  ctx.fillStyle = "#2c2c34";
  ctx.beginPath(); ctx.arc(0, 158, 8, 0, Math.PI * 2); ctx.fill();
}

function paintNavLights(ctx, now) {
  const strobe = (now % 1.4) < 0.09;
  const lamps = [
    { x: -302, y: 34, tone: "#ff4a3d" },
    { x: 302, y: 34, tone: "#3ddc74" },
    { x: 0, y: 140, tone: "#ffffff" },
  ];
  for (const lamp of lamps) {
    const glow = ctx.createRadialGradient(lamp.x, lamp.y, 0.5, lamp.x, lamp.y, strobe ? 30 : 17);
    glow.addColorStop(0, lamp.tone); glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = strobe ? 0.95 : 0.6;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, strobe ? 30 : 17, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = lamp.tone;
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 4.6, 0, Math.PI * 2); ctx.fill();
  }
  // Red anti-collision beacon pulsing on the fin.
  const beaconPulse = 0.5 + 0.5 * Math.sin(now * 4.4);
  ctx.fillStyle = "rgba(255,60,50," + (0.35 + beaconPulse * 0.65) + ")";
  ctx.beginPath(); ctx.arc(1, 38, 4 + beaconPulse * 2.5, 0, Math.PI * 2); ctx.fill();
}

// ---- cockpit: glareshield, six gauges, throttle quadrant, lamps ----------
function drawCockpit(ctx, plane, now) {
  const w = VIEW.w, h = VIEW.h;
  // Windscreen pillars and centre post framing the sunset.
  ctx.fillStyle = "#241f30";
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.lineTo(58, h * 0.62); ctx.lineTo(0, h * 0.72);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0); ctx.lineTo(w - 150, 0); ctx.lineTo(w - 58, h * 0.62); ctx.lineTo(w, h * 0.72);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(w / 2 - 7, 0, 14, h * 0.30);
  // Propeller arc ghosting at the top of the windscreen.
  ctx.strokeStyle = "rgba(240,240,255,0.20)"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.34, 210, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  // Glareshield and main panel slab.
  const panelTop = h * 0.585;
  const slab = ctx.createLinearGradient(0, panelTop, 0, h);
  slab.addColorStop(0, "#3a3348"); slab.addColorStop(0.14, "#2b2538"); slab.addColorStop(1, "#1b1726");
  ctx.fillStyle = slab;
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, panelTop + 46);
  ctx.quadraticCurveTo(w / 2, panelTop - 34, w, panelTop + 46);
  ctx.lineTo(w, h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,196,120,0.35)"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, panelTop + 46);
  ctx.quadraticCurveTo(w / 2, panelTop - 34, w, panelTop + 46);
  ctx.stroke();
  // Panel screws in the corners.
  ctx.fillStyle = "#8c8578";
  for (const [sx, sy] of [[26, panelTop + 66], [w - 26, panelTop + 66], [26, h - 24], [w - 26, h - 24]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
  }
  const gy = panelTop + 118;
  paintDial(ctx, 238, gy, 64, "AIRSPEED", "kt", plane.speed * 1.94 / 260, -2.35, 2.35, Math.round(plane.speed * 1.94));
  paintAttitudeBall(ctx, 424, gy, 64, plane);
  paintDial(ctx, 610, gy, 64, "ALTITUDE", "ft", (plane.y % 1000) / 1000, -Math.PI / 2, Math.PI * 1.5, Math.round(plane.y * 3.28));
  paintDial(ctx, 796, gy, 64, "HEADING", "deg", headingDegrees(plane) / 360, -Math.PI / 2, Math.PI * 1.5, Math.round(headingDegrees(plane)));
  paintDial(ctx, 962, gy, 56, "VERT SPD", "fpm", clamp(plane.verticalSpeed / 26, -1, 1) * 0.5 + 0.5, -2.35, 2.35, Math.round(plane.verticalSpeed * 197));
  paintDial(ctx, 1096, gy, 56, "FUEL", "%", plane.fuel / 100, -2.35, 2.35, Math.round(plane.fuel));
  paintThrottleQuadrant(ctx, 96, gy, plane);
  paintPanelClock(ctx, 1188, panelTop + 62, plane);
  paintWarningLamps(ctx, plane, now);
  // Yoke horns at the bottom centre, tilting with the bank.
  ctx.save();
  ctx.translate(w / 2, h - 6);
  ctx.rotate(plane.roll * 0.5);
  ctx.strokeStyle = "#14101e"; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-118, 6); ctx.quadraticCurveTo(-60, -44, 0, -40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(118, 6); ctx.quadraticCurveTo(60, -44, 0, -40); ctx.stroke();
  ctx.fillStyle = "#241f30";
  roundRectPath(ctx, -34, -62, 68, 34, 9); ctx.fill();
  ctx.fillStyle = "#ffd76a";
  ctx.font = "800 15px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText("✉", 0, -40);
  ctx.restore();
}

function paintDial(ctx, x, y, r, label, unit, frac, a0, a1, readout) {
  const clamped = clamp(frac, 0, 1);
  ctx.fillStyle = "#14101e";
  ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.fill();
  const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.15, x, y, r);
  face.addColorStop(0, "#2e2a3e"); face.addColorStop(1, "#171423");
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 1.5, 0, Math.PI * 2); ctx.stroke();
  // Tick ring: eleven marks, longer at the quarters.
  for (let i = 0; i <= 10; i++) {
    const ang = a0 + (a1 - a0) * i / 10 - Math.PI / 2;
    const inner = r - (i % 5 === 0 ? 15 : 10);
    ctx.strokeStyle = i >= 9 ? "#ff7a5c" : "#e8dcc4";
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * inner, y + Math.sin(ang) * inner);
    ctx.lineTo(x + Math.cos(ang) * (r - 5), y + Math.sin(ang) * (r - 5));
    ctx.stroke();
  }
  // Needle with counterweight tail.
  const needleAng = a0 + (a1 - a0) * clamped - Math.PI / 2;
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(needleAng) * r * 0.22, y - Math.sin(needleAng) * r * 0.22);
  ctx.lineTo(x + Math.cos(needleAng) * (r - 13), y + Math.sin(needleAng) * (r - 13));
  ctx.stroke();
  ctx.fillStyle = "#e8dcc4";
  ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#cbbfa4";
  ctx.font = "700 " + Math.round(r * 0.19) + "px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + r * 0.46);
  ctx.fillStyle = "#fff3c4";
  ctx.font = "800 " + Math.round(r * 0.3) + "px 'Segoe UI', sans-serif";
  ctx.fillText(String(readout), x, y + r * 0.78);
  ctx.fillStyle = "#9a8fae";
  ctx.font = "600 " + Math.round(r * 0.16) + "px 'Segoe UI', sans-serif";
  ctx.fillText(unit, x, y - r * 0.52);
}

function paintAttitudeBall(ctx, x, y, r, plane) {
  ctx.fillStyle = "#14101e";
  ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-plane.roll);
  const pitchShift = plane.pitch * r * 1.5;
  ctx.fillStyle = "#5d84a8"; ctx.fillRect(-r * 1.6, -r * 1.6 + pitchShift, r * 3.2, r * 1.6);
  ctx.fillStyle = "#8a5a38"; ctx.fillRect(-r * 1.6, pitchShift, r * 3.2, r * 1.6);
  ctx.fillStyle = "#f6ead2"; ctx.fillRect(-r * 1.6, pitchShift - 1.6, r * 3.2, 3.2);
  ctx.strokeStyle = "rgba(246,234,210,0.8)"; ctx.lineWidth = 2;
  for (const step of [-0.5, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, pitchShift + step * r);
    ctx.lineTo(r * 0.34, pitchShift + step * r);
    ctx.stroke();
  }
  ctx.restore();
  // Fixed miniature aircraft symbol.
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - r * 0.58, y); ctx.lineTo(x - r * 0.18, y);
  ctx.moveTo(x + r * 0.18, y); ctx.lineTo(x + r * 0.58, y);
  ctx.stroke();
  ctx.fillStyle = "#ffd76a";
  ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 1.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#cbbfa4";
  ctx.font = "700 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText("ATTITUDE", x, y + r * 0.72);
}

function paintThrottleQuadrant(ctx, x, y, plane) {
  ctx.fillStyle = "#1b1726";
  roundRectPath(ctx, x - 36, y - 90, 72, 180, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,150,0.4)"; ctx.lineWidth = 1.8;
  roundRectPath(ctx, x - 36, y - 90, 72, 180, 12); ctx.stroke();
  // Slot with detent notches.
  ctx.strokeStyle = "#0e0b16"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y - 68); ctx.lineTo(x, y + 68); ctx.stroke();
  ctx.strokeStyle = "rgba(232,220,196,0.55)"; ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const ny = y - 68 + i * 34;
    ctx.beginPath(); ctx.moveTo(x + 12, ny); ctx.lineTo(x + 24, ny); ctx.stroke();
  }
  const leverY = y + 68 - plane.throttle * 136;
  ctx.strokeStyle = "#d8d2c4"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x, y + 78); ctx.lineTo(x, leverY); ctx.stroke();
  ctx.fillStyle = "#c8452e";
  roundRectPath(ctx, x - 21, leverY - 13, 42, 26, 8); ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.font = "800 12px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText("THR", x, leverY + 4);
  ctx.fillStyle = "#cbbfa4";
  ctx.font = "700 11px 'Segoe UI', sans-serif";
  ctx.fillText(Math.round(plane.throttle * 100) + "%", x, y + 104 > VIEW.h - 8 ? VIEW.h - 10 : y + 104);
}

function paintPanelClock(ctx, x, y, plane) {
  ctx.fillStyle = "#14101e";
  ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#221d30";
  ctx.beginPath(); ctx.arc(x, y, 29, 0, Math.PI * 2); ctx.fill();
  const elapsed = plane.elapsed;
  const minuteAng = (elapsed % 3600) / 3600 * Math.PI * 2 - Math.PI / 2;
  const secondAng = (elapsed % 60) / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = "#e8dcc4"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(minuteAng) * 17, y + Math.sin(minuteAng) * 17); ctx.stroke();
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(secondAng) * 24, y + Math.sin(secondAng) * 24); ctx.stroke();
  ctx.fillStyle = "#9a8fae";
  ctx.font = "700 9px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText("SORTIE", x, y + 20);
}

function paintWarningLamps(ctx, plane, now) {
  const lamps = [
    { label: "STALL", on: plane.speed < stallSpeedOf(plane), tone: "#ff3b30" },
    { label: "GEAR", on: plane.gearDown, tone: "#3ddc74" },
    { label: "FLAPS", on: plane.flapsDown, tone: "#ffb84d" },
    { label: "FUEL", on: plane.fuel < 18, tone: "#ff3b30" },
  ];
  lamps.forEach((lamp, i) => {
    const x = VIEW.w / 2 - 220 + i * 110;
    const y = VIEW.h * 0.585 + 56;
    const blink = lamp.label === "STALL" && lamp.on ? (Math.sin(now * 9) > 0 ? 1 : 0.35) : 1;
    ctx.fillStyle = lamp.on ? lamp.tone : "#2b2538";
    ctx.globalAlpha = lamp.on ? blink : 1;
    roundRectPath(ctx, x - 44, y - 15, 88, 30, 7); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(255,214,150,0.35)"; ctx.lineWidth = 1.5;
    roundRectPath(ctx, x - 44, y - 15, 88, 30, 7); ctx.stroke();
    ctx.fillStyle = lamp.on ? "#1b1726" : "#8c82a0";
    ctx.font = "800 14px 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(lamp.label, x, y + 1);
    ctx.textBaseline = "alphabetic";
  });
}

// Shared rounded-rectangle path (also used by hud.js).
function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}
