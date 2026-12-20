// hud.js — the pilot's overlay: compass ribbon, mission banner, score clock,
// airspeed and altitude tapes, engine bars, wind and configuration chips,
// the archipelago chart, target diamond and flight-path marker.
// Revision note: tapes gained trend chevrons, the chart shows a breadcrumb
// trail of where the courier has flown, and banners got a soft drop shadow.
"use strict";

const trailCrumbs = []; // recent positions for the chart breadcrumb trail
let lastCrumbAt = 0;

function drawHud(ctx, plane, now) {
  if (plane.state === "flying" && now - lastCrumbAt > 1.6) {
    lastCrumbAt = now;
    trailCrumbs.push({ x: plane.x, z: plane.z });
    if (trailCrumbs.length > 90) trailCrumbs.shift();
  }
  paintCompassRibbon(ctx, plane);
  paintMissionBanner(ctx, plane);
  paintScoreClock(ctx, plane);
  if (plane.camera === "chase") {
    paintTape(ctx, 26, "SPEED", plane.speed * 1.94, "kt", 10, "#7ad0ff", plane.speed > stallSpeedOf(plane) + 6 ? 1 : -1);
    paintTape(ctx, VIEW.w - 118, "ALT", plane.y * 3.28, "ft", 100, "#ffd76a", Math.sign(plane.verticalSpeed));
    paintEngineBars(ctx, plane);
    paintChart(ctx, plane);
  }
  paintTargetDiamond(ctx, plane, now);
  paintFlightPathMarker(ctx, plane);
  if (plane.warning) paintWarningBanner(ctx, plane.warning, now);
  if (plane.message && now < plane.messageUntil) paintCentreMessage(ctx, plane.message);
  if (plane.paused) paintCentreMessage(ctx, "PAUSED — P TO RESUME");
}

function glassPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = "rgba(10,6,26,0.45)";
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "rgba(16,14,38,0.62)";
  roundRectPath(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(255,205,120,0.55)"; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
}

function paintCompassRibbon(ctx, plane) {
  const cx = VIEW.cx, top = 16, width = 470;
  glassPanel(ctx, cx - width / 2, top, width, 52);
  const hdg = headingDegrees(plane);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - width / 2 + 6, top + 4, width - 12, 44); ctx.clip();
  ctx.textAlign = "center";
  const cardinals = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  for (let offset = -60; offset <= 60; offset += 5) {
    const snapped = Math.round((hdg + offset) / 5) * 5;
    const shown = ((snapped % 360) + 360) % 360;
    const sx = cx + (snapped - hdg) * 3.6;
    if (shown % 45 === 0) {
      ctx.fillStyle = shown === 0 ? "#ffd76a" : "#f6ead2";
      ctx.font = "800 19px 'Segoe UI', sans-serif";
      ctx.fillText(cardinals[shown], sx, top + 30);
    } else if (shown % 10 === 0) {
      ctx.fillStyle = "rgba(246,234,210,0.85)";
      ctx.font = "700 12px 'Segoe UI', sans-serif";
      ctx.fillText(String(shown / 10).padStart(2, "0"), sx, top + 28);
    }
    ctx.strokeStyle = "rgba(246,234,210,0.7)"; ctx.lineWidth = shown % 45 === 0 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(sx, top + 38);
    ctx.lineTo(sx, top + (shown % 45 === 0 ? 48 : 44));
    ctx.stroke();
  }
  ctx.restore();
  // Centre caret and digital heading readout.
  ctx.fillStyle = "#ffd76a";
  ctx.beginPath();
  ctx.moveTo(cx - 9, top + 2); ctx.lineTo(cx + 9, top + 2); ctx.lineTo(cx, top + 14);
  ctx.closePath(); ctx.fill();
  ctx.font = "800 15px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText(String(Math.round(hdg)).padStart(3, "0") + "°", cx, top + 66);
}

function paintMissionBanner(ctx, plane) {
  const x = 22, y = 16, w = 252, h = 74;
  glassPanel(ctx, x, y, w, h);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd76a";
  ctx.font = "800 15px 'Segoe UI', sans-serif";
  const headline = plane.ringsDone >= WORLD.rings.length
    ? "✉ LAND ON RUNWAY 09"
    : "✉ RING " + (plane.ringsDone + 1) + " OF 5";
  ctx.fillText(headline, x + 16, y + 28);
  // Five pips: filled gold once threaded, hollow while still ahead.
  for (let i = 0; i < WORLD.rings.length; i++) {
    const px = x + 24 + i * 34, py = y + 52;
    ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2);
    if (i < plane.ringsDone) { ctx.fillStyle = "#ffd76a"; ctx.fill(); }
    else {
      ctx.strokeStyle = i === plane.ringsDone ? "#ffe9a8" : "rgba(246,234,210,0.5)";
      ctx.lineWidth = i === plane.ringsDone ? 3 : 2; ctx.stroke();
    }
    ctx.fillStyle = i < plane.ringsDone ? "#5a3a10" : "#f6ead2";
    ctx.font = "800 11px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
    ctx.fillText(i < plane.ringsDone ? "✓" : String(i + 1), px, py + 4);
    ctx.textAlign = "left";
  }
  if (plane.ringsDone < WORLD.rings.length) {
    const ring = WORLD.rings[plane.ringsDone];
    const metres = Math.round(distanceTo(plane, ring));
    ctx.fillStyle = "#cbbfa4";
    ctx.font = "700 13px 'Segoe UI', sans-serif";
    ctx.fillText(metres >= 1000 ? (metres / 1000).toFixed(1) + " km" : metres + " m", x + 196, y + 56);
  }
}

function paintScoreClock(ctx, plane) {
  const w = 196, x = VIEW.w - w - 22, y = 16, h = 74;
  glassPanel(ctx, x, y, w, h);
  ctx.textAlign = "right";
  ctx.fillStyle = "#9a8fae";
  ctx.font = "700 11px 'Segoe UI', sans-serif";
  ctx.fillText("SCORE", x + w - 16, y + 22);
  ctx.fillStyle = "#fff3c4";
  ctx.font = "800 27px 'Segoe UI', sans-serif";
  ctx.fillText(String(plane.score), x + w - 16, y + 50);
  const t = Math.floor(plane.elapsed);
  ctx.fillStyle = "#cbbfa4";
  ctx.font = "700 14px 'Segoe UI', sans-serif";
  ctx.fillText("⏱ " + Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"), x + w - 16, y + 68);
  ctx.textAlign = "left";
  ctx.fillStyle = "#9a8fae";
  ctx.font = "700 11px 'Segoe UI', sans-serif";
  ctx.fillText(plane.camera === "chase" ? "CHASE CAM" : "COCKPIT", x + 16, y + 22);
}

function paintTape(ctx, x, label, value, unit, step, colour, trend) {
  const y = 196, w = 92, h = 300;
  glassPanel(ctx, x, y, w, h);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 4, y + 30, w - 8, h - 60); ctx.clip();
  ctx.textAlign = "center";
  const centreValue = Math.round(value / step) * step;
  for (let i = -6; i <= 6; i++) {
    const tickValue = centreValue + i * step;
    if (tickValue < 0) continue;
    const ty = y + h / 2 - (tickValue - value) / step * 34;
    ctx.strokeStyle = "rgba(246,234,210,0.65)"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 12, ty); ctx.lineTo(x + 30, ty);
    ctx.moveTo(x + w - 30, ty); ctx.lineTo(x + w - 12, ty);
    ctx.stroke();
    ctx.fillStyle = "rgba(246,234,210,0.9)";
    ctx.font = "700 13px 'Segoe UI', sans-serif";
    ctx.fillText(String(tickValue), x + w / 2, ty + 4.5);
  }
  ctx.restore();
  // Current-value window with a trend chevron.
  ctx.fillStyle = "rgba(10,10,30,0.88)";
  roundRectPath(ctx, x + 6, y + h / 2 - 25, w - 12, 50, 8); ctx.fill();
  ctx.strokeStyle = colour; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 24px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText(String(Math.round(value)), x + w / 2, y + h / 2 + 2);
  ctx.fillStyle = colour;
  ctx.font = "700 11px 'Segoe UI', sans-serif";
  ctx.fillText(unit, x + w / 2, y + h / 2 + 18);
  if (trend) {
    ctx.fillStyle = trend > 0 ? "#3ddc74" : "#ff7a5c";
    const cy = y + h / 2 - 38;
    ctx.beginPath();
    if (trend > 0) { ctx.moveTo(x + w / 2 - 8, cy + 6); ctx.lineTo(x + w / 2 + 8, cy + 6); ctx.lineTo(x + w / 2, cy - 5); }
    else { ctx.moveTo(x + w / 2 - 8, cy - 5); ctx.lineTo(x + w / 2 + 8, cy - 5); ctx.lineTo(x + w / 2, cy + 6); }
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = "#cbbfa4";
  ctx.font = "800 13px 'Segoe UI', sans-serif";
  ctx.fillText(label, x + w / 2, y + 22);
}

function paintEngineBars(ctx, plane) {
  const x = 26, y = VIEW.h - 168, w = 252, h = 146;
  glassPanel(ctx, x, y, w, h);
  paintBar(ctx, x + 16, y + 12, w - 32, "THROTTLE", plane.throttle, "#ffb84d", Math.round(plane.throttle * 100) + "%");
  paintBar(ctx, x + 16, y + 50, w - 32, "FUEL", plane.fuel / 100, plane.fuel < 18 ? "#ff5a4a" : "#7ad0ff", Math.round(plane.fuel) + "%");
  paintBar(ctx, x + 16, y + 88, w - 32, "HULL", plane.hull / 100, plane.hull < 35 ? "#ff5a4a" : "#3ddc74", Math.round(plane.hull) + "%");
  paintWindAndChips(ctx, plane, x + 16, y + 122);
}

function paintBar(ctx, x, y, w, label, frac, colour, readout) {
  ctx.textAlign = "left";
  ctx.fillStyle = "#cbbfa4";
  ctx.font = "800 11px 'Segoe UI', sans-serif";
  ctx.fillText(label, x, y + 9);
  ctx.textAlign = "right";
  ctx.fillStyle = "#fff3c4";
  ctx.fillText(readout, x + w, y + 9);
  ctx.fillStyle = "rgba(246,234,210,0.16)";
  roundRectPath(ctx, x, y + 13, w, 11, 5.5); ctx.fill();
  const filled = clamp(frac, 0, 1);
  if (filled > 0.01) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, colour); grad.addColorStop(1, "#ffe9a8");
    ctx.fillStyle = grad;
    roundRectPath(ctx, x, y + 13, Math.max(11, w * filled), 11, 5.5); ctx.fill();
  }
  // Quarter ticks over the track.
  ctx.strokeStyle = "rgba(16,14,38,0.5)"; ctx.lineWidth = 1.4;
  for (const q of [0.25, 0.5, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(x + w * q, y + 13); ctx.lineTo(x + w * q, y + 24);
    ctx.stroke();
  }
}

function paintWindAndChips(ctx, plane, x, y) {
  // Wind arrow: points where the breeze is pushing the plane, relative to nose.
  const wind = plane.wind || { dir: 0, strength: 0 };
  const rel = wrapAngle(wind.dir - plane.heading);
  ctx.save();
  ctx.translate(x + 13, y + 9);
  ctx.rotate(rel);
  ctx.fillStyle = "#7ad0ff";
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(6, 6); ctx.lineTo(0, 2); ctx.lineTo(-6, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.textAlign = "left";
  ctx.fillStyle = "#cbbfa4";
  ctx.font = "800 11px 'Segoe UI', sans-serif";
  ctx.fillText("WIND " + Math.round(wind.strength * 1.94) + " kt", x + 32, y + 13);
  paintChip(ctx, x + 118, y - 3, "GEAR", plane.gearDown, "#3ddc74");
  paintChip(ctx, x + 178, y - 3, "FLAP", plane.flapsDown, "#ffb84d");
}

function paintChip(ctx, x, y, label, on, colour) {
  ctx.fillStyle = on ? colour : "rgba(246,234,210,0.14)";
  roundRectPath(ctx, x, y, 54, 24, 6); ctx.fill();
  ctx.fillStyle = on ? "#1b1726" : "#9a8fae";
  ctx.font = "800 11px 'Segoe UI', sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, x + 27, y + 12.5);
  ctx.textBaseline = "alphabetic";
}

function paintChart(ctx, plane) {
  const size = 196, x = VIEW.w - size - 26, y = VIEW.h - size - 22;
  glassPanel(ctx, x, y, size, size);
  ctx.save();
  ctx.beginPath(); roundRectPath(ctx, x + 4, y + 4, size - 8, size - 8, 10); ctx.clip();
  const seaGrad = ctx.createLinearGradient(x, y, x, y + size);
  seaGrad.addColorStop(0, "#2c3a66"); seaGrad.addColorStop(1, "#1c2748");
  ctx.fillStyle = seaGrad;
  ctx.fillRect(x, y, size, size);
  // Chart covers x -6500..6500, z -4500..11500, north up.
  const toChart = (wx, wz) => [
    x + (wx + 6500) / 13000 * size,
    y + size - (wz + 4500) / 16000 * size,
  ];
  ctx.strokeStyle = "rgba(150,170,230,0.18)"; ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + size * i / 4, y); ctx.lineTo(x + size * i / 4, y + size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y + size * i / 4); ctx.lineTo(x + size, y + size * i / 4); ctx.stroke();
  }
  for (const isle of WORLD.islands) {
    const [ix, iy] = toChart(isle.x, isle.z);
    const ir = isle.r / 13000 * size;
    ctx.fillStyle = isle.volcano ? "#8a6a58" : "#4e7d46";
    ctx.beginPath(); ctx.ellipse(ix, iy, ir, ir * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(232,176,122,0.8)"; ctx.lineWidth = 1.2; ctx.stroke();
  }
  // Runway tick on Home Isle.
  const [rwx, rwy] = toChart(WORLD.runway.x, 0);
  ctx.strokeStyle = "#f6ead2"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(rwx, rwy - 8); ctx.lineTo(rwx, rwy + 8); ctx.stroke();
  // Breadcrumb trail of the flight so far.
  if (trailCrumbs.length > 1) {
    ctx.strokeStyle = "rgba(122,208,255,0.65)"; ctx.lineWidth = 1.8;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    trailCrumbs.forEach((crumb, i) => {
      const [cx2, cy2] = toChart(crumb.x, crumb.z);
      if (i === 0) ctx.moveTo(cx2, cy2); else ctx.lineTo(cx2, cy2);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Rings: numbered dots, gold for the target, ticked once threaded.
  WORLD.rings.forEach((ring, i) => {
    const [rx2, ry2] = toChart(ring.x, ring.z);
    ctx.beginPath(); ctx.arc(rx2, ry2, i === plane.ringsDone ? 8 : 6.5, 0, Math.PI * 2);
    ctx.fillStyle = i < plane.ringsDone ? "#7a9a7a" : i === plane.ringsDone ? "#ffd76a" : "rgba(232,180,92,0.75)";
    ctx.fill();
    ctx.fillStyle = "#1b1726";
    ctx.font = "800 9px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
    ctx.fillText(i < plane.ringsDone ? "✓" : String(i + 1), rx2, ry2 + 3);
  });
  // The courier herself: an orange arrowhead along the heading.
  const [px, py] = toChart(plane.x, plane.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(plane.heading);
  ctx.fillStyle = "#ff8a3d";
  ctx.strokeStyle = "#fff3c4"; ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -10); ctx.lineTo(6.5, 7); ctx.lineTo(0, 3.4); ctx.lineTo(-6.5, 7);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = "#cbbfa4";
  ctx.font = "800 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
  ctx.fillText("CHART · N ↑", x + 12, y + 18);
}

function paintTargetDiamond(ctx, plane, now) {
  let target = null, label = "";
  if (plane.ringsDone < WORLD.rings.length) {
    target = WORLD.rings[plane.ringsDone];
    label = "RING " + (plane.ringsDone + 1);
  } else if (plane.state === "flying") {
    target = { x: WORLD.runway.x, y: 60, z: 0 };
    label = "RUNWAY 09";
  }
  if (!target) return;
  const pt = project(target.x, target.y, target.z);
  const metres = Math.round(distanceTo(plane, target));
  const distText = metres >= 1000 ? (metres / 1000).toFixed(1) + " km" : metres + " m";
  let mx, my;
  if (pt && pt.x > 70 && pt.x < VIEW.w - 70 && pt.y > 90 && pt.y < VIEW.h - 90) {
    mx = pt.x; my = pt.y;
  } else {
    // Off-screen: clamp the diamond to the frame edge toward the target.
    const bearing = Math.atan2(target.x - plane.x, target.z - plane.z);
    const rel = wrapAngle(bearing - plane.heading);
    mx = clamp(VIEW.cx + Math.tan(clamp(rel, -1.25, 1.25)) * 430, 84, VIEW.w - 84);
    my = clamp(VIEW.cy - (target.y - plane.y) * 0.32, 116, VIEW.h - 130);
  }
  const s = 17 + Math.sin(now * 3.4) * 2.6;
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mx, my - s); ctx.lineTo(mx + s, my); ctx.lineTo(mx, my + s); ctx.lineTo(mx - s, my);
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(mx, my, 3.4, 0, Math.PI * 2); ctx.fill();
  const caption = label + " · " + distText;
  ctx.font = "800 14px 'Segoe UI', sans-serif";
  const tw = ctx.measureText(caption).width + 26;
  ctx.fillStyle = "rgba(16,14,38,0.72)";
  roundRectPath(ctx, mx - tw / 2, my - s - 42, tw, 30, 8); ctx.fill();
  ctx.strokeStyle = "rgba(255,205,120,0.55)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = "#fff3c4"; ctx.textAlign = "center";
  ctx.fillText(caption, mx, my - s - 22);
}

function paintFlightPathMarker(ctx, plane) {
  if (plane.state !== "flying") return;
  const mx = VIEW.cx + Math.sin(plane.roll) * 46;
  const my = VIEW.cy - plane.pitch * 190 + (plane.camera === "cockpit" ? -36 : 6);
  ctx.strokeStyle = "rgba(122,255,190,0.9)"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(mx, my, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mx - 26, my); ctx.lineTo(mx - 13, my);
  ctx.moveTo(mx + 13, my); ctx.lineTo(mx + 26, my);
  ctx.moveTo(mx, my - 11); ctx.lineTo(mx, my - 20);
  ctx.stroke();
  ctx.fillStyle = "rgba(122,255,190,0.9)";
  ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, Math.PI * 2); ctx.fill();
}

function paintWarningBanner(ctx, text, now) {
  if (Math.sin(now * 7) < -0.35) return; // hard blink so it cannot be missed
  ctx.font = "800 21px 'Segoe UI', sans-serif";
  const w = ctx.measureText(text).width + 52;
  ctx.fillStyle = "rgba(160,26,20,0.88)";
  roundRectPath(ctx, VIEW.cx - w / 2, 132, w, 48, 10); ctx.fill();
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.fillText("⚠ " + text, VIEW.cx, 164);
}

function paintCentreMessage(ctx, text) {
  ctx.font = "800 22px 'Segoe UI', sans-serif";
  const w = ctx.measureText(text).width + 56;
  ctx.save();
  ctx.shadowColor = "rgba(10,6,26,0.5)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  ctx.fillStyle = "rgba(16,14,38,0.78)";
  roundRectPath(ctx, VIEW.cx - w / 2, 112, w, 52, 12); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,205,120,0.65)"; ctx.lineWidth = 1.8;
  roundRectPath(ctx, VIEW.cx - w / 2, 112, w, 52, 12); ctx.stroke();
  ctx.fillStyle = "#fff3c4"; ctx.textAlign = "center";
  ctx.fillText(text, VIEW.cx, 146);
}
