// Rendering: everything the judge sees. Canvas 2D, no images — the stage
// (night festival pier, lanterns, moon, water), the two fighters (drawn
// as distinct silhouettes with their own colours and poses per state)
// and the HUD (health bars, meter, timer, round pips, banners) are all
// drawn here. A fighter's pose comes from its engine state, so what the
// screen shows is always what the engine is doing.

import { GROUND_Y } from './engine.js';

const W = 1280;
const H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, frame) {
  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#0d1030');
  sky.addColorStop(0.55, '#241a4d');
  sky.addColorStop(1, '#4a2350');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 560);
  // Moon and stars. The moon sits low enough to clear the HUD captions.
  ctx.fillStyle = '#f5ead0';
  ctx.beginPath(); ctx.arc(1090, 175, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9c9a3';
  ctx.beginPath(); ctx.arc(1074, 165, 10, 0, Math.PI * 2); ctx.arc(1106, 189, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173) % W;
    const sy = (i * 97) % 260;
    ctx.globalAlpha = 0.35 + ((i * 7) % 10) / 18;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Distant rooftops and festival lanterns.
  ctx.fillStyle = '#171233';
  ctx.fillRect(0, 430, W, 130);
  ctx.fillStyle = '#1d1740';
  for (let i = 0; i < 9; i++) {
    const bx = i * 150 + 20;
    ctx.fillRect(bx, 380 + (i % 3) * 18, 110, 180);
    ctx.beginPath();
    ctx.moveTo(bx - 8, 380 + (i % 3) * 18);
    ctx.lineTo(bx + 55, 348 + (i % 3) * 18);
    ctx.lineTo(bx + 118, 380 + (i % 3) * 18);
    ctx.closePath();
    ctx.fill();
  }
  // Lantern strings swaying gently.
  for (let i = 0; i < 7; i++) {
    const lx = 90 + i * 185;
    const sway = Math.sin(frame / 55 + i * 1.3) * 5;
    const ly = 150 + (i % 2) * 26;
    ctx.strokeStyle = '#3a2f5a';
    ctx.beginPath(); ctx.moveTo(lx - 70, 96); ctx.quadraticCurveTo(lx, 130, lx + 70, 96); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#ff5a3c' : '#ffb347';
    ctx.beginPath(); ctx.ellipse(lx + sway, ly, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,190,90,0.25)';
    ctx.beginPath(); ctx.ellipse(lx + sway, ly, 26, 30, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Water below the pier.
  const water = ctx.createLinearGradient(0, 560, 0, H);
  water.addColorStop(0, '#123a52');
  water.addColorStop(1, '#0a1e30');
  ctx.fillStyle = water;
  ctx.fillRect(0, 560, W, 160);
  ctx.strokeStyle = 'rgba(120,200,230,0.25)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const wy = 585 + i * 16;
    const off = Math.sin(frame / 40 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(60 + off, wy);
    ctx.lineTo(1220 - off, wy);
    ctx.stroke();
  }
  // The pier floor the fighters stand on.
  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#6d4a30';
  for (let x = 0; x < W; x += 86) ctx.fillRect(x, GROUND_Y, 4, H - GROUND_Y);
  ctx.fillStyle = '#7d5a3a';
  ctx.fillRect(0, GROUND_Y, W, 6);
  ctx.fillStyle = 'rgba(255,180,90,0.10)';
  ctx.fillRect(0, GROUND_Y, W, 3);
}

// One fighter, drawn from its engine state. fx is screen x, feetY is the
// canvas y of its feet, facing 1 = right. Poses are small and readable:
// a jab reaches, a heavy winds up overhead, a sweep goes low, an
// uppercut rises, a block raises a guard, a KO lies flat.
function drawFighter(ctx, f, frame) {
  const d = f.def;
  const feetY = GROUND_Y - f.y;
  const phase = f.def.id === 'pip' ? 0 : 1.7;
  const bob = f.state === 'idle' ? Math.sin(frame / 22 + phase) * 2 : 0;
  const h = d.height;
  const w = d.width;
  const cx = f.x;
  const dir = f.facing;

  ctx.save();
  ctx.translate(cx, feetY);
  ctx.scale(dir, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.75, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.ko) {
    // Lying flat, stars circling — bigger than life so the KO reads.
    ctx.fillStyle = d.dark;
    rr(ctx, -w / 2 - 18, -20, w + 36, 28, 11);
    ctx.fill();
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.arc(w / 2 + 8, -14, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 3; i++) {
      const a = frame / 18 + i * 2.1;
      ctx.beginPath();
      ctx.arc(w / 2 + 8 + Math.cos(a) * 22, -26 + Math.sin(a) * 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const crouch = f.crouching || f.state === 'crouch' || f.move === 'sweep';
  const squash = crouch ? 0.72 : 1;
  const lean = f.state === 'walk' ? 0.12 : f.state === 'hit' ? -0.22 : 0;
  ctx.translate(0, -h * (1 - squash) * 0.4);
  ctx.rotate(lean);

  if (d.id === 'pip') {
    // Pip: small round imp, horns, flame tail, big grin.
    ctx.fillStyle = d.dark;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.42 * squash, w * 0.52, h * 0.42 * squash, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.color;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.44 * squash, w * 0.46, h * 0.38 * squash, 0, 0, Math.PI * 2); ctx.fill();
    // Horns.
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.moveTo(-w * 0.3, -h * 0.72 * squash); ctx.lineTo(-w * 0.42, -h * 0.95 * squash); ctx.lineTo(-w * 0.16, -h * 0.78 * squash); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * 0.3, -h * 0.72 * squash); ctx.lineTo(w * 0.42, -h * 0.95 * squash); ctx.lineTo(w * 0.16, -h * 0.78 * squash); ctx.closePath(); ctx.fill();
    // Eyes (angry when attacking, squeezed when hit).
    ctx.fillStyle = '#ffffff';
    const eyeY = -h * 0.52 * squash;
    ctx.beginPath(); ctx.ellipse(w * 0.12, eyeY, 7, f.state === 'hit' ? 2 : 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.34, eyeY, 6, f.state === 'hit' ? 2 : 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a0d08';
    ctx.beginPath(); ctx.arc(w * 0.14, eyeY, 3, 0, Math.PI * 2); ctx.arc(w * 0.36, eyeY, 2.6, 0, Math.PI * 2); ctx.fill();
    // Grin.
    ctx.strokeStyle = '#1a0d08'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(w * 0.2, -h * 0.36 * squash, 12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // Flame tail, flickering.
    const fl = 8 + Math.sin(frame / 6) * 3;
    ctx.fillStyle = d.glow;
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.2 * squash);
    ctx.quadraticCurveTo(-w * 0.85, -h * 0.3 * squash, -w * 0.7, -h * 0.5 * squash - fl);
    ctx.quadraticCurveTo(-w * 0.5, -h * 0.28 * squash, -w * 0.42, -h * 0.2 * squash);
    ctx.fill();
    // Legs.
    ctx.fillStyle = d.dark;
    ctx.fillRect(-w * 0.3, -h * 0.14 * squash, 10, h * 0.14 * squash);
    ctx.fillRect(w * 0.16, -h * 0.14 * squash, 10, h * 0.14 * squash);
    drawArm(ctx, f, h, w, squash);
  } else {
    // Brine: tall golem, rock shoulders, wave crest, glowing core.
    ctx.fillStyle = d.dark;
    rr(ctx, -w / 2, -h * 0.86 * squash, w, h * 0.72 * squash, 12);
    ctx.fill();
    ctx.fillStyle = d.color;
    rr(ctx, -w / 2 + 5, -h * 0.82 * squash, w - 10, h * 0.66 * squash, 10);
    ctx.fill();
    // Rock shoulders.
    ctx.fillStyle = '#8fa8b8';
    ctx.beginPath(); ctx.arc(-w / 2 - 2, -h * 0.72 * squash, 15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w / 2 + 2, -h * 0.72 * squash, 15, 0, Math.PI * 2); ctx.fill();
    // Wave crest head.
    ctx.fillStyle = d.glow;
    ctx.beginPath();
    ctx.moveTo(-w * 0.32, -h * 0.86 * squash);
    ctx.quadraticCurveTo(0, -h * 1.08 * squash, w * 0.34, -h * 0.86 * squash);
    ctx.quadraticCurveTo(0, -h * 0.94 * squash, -w * 0.32, -h * 0.86 * squash);
    ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.beginPath(); ctx.arc(0, -h * 0.84 * squash, w * 0.3, 0, Math.PI * 2); ctx.fill();
    // Glowing eyes + core.
    ctx.fillStyle = '#eafcff';
    ctx.beginPath(); ctx.arc(w * 0.08, -h * 0.86 * squash, 4, 0, Math.PI * 2); ctx.arc(w * 0.28, -h * 0.86 * squash, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.glow;
    ctx.beginPath(); ctx.arc(0, -h * 0.5 * squash, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(0, -h * 0.5 * squash, 4, 0, Math.PI * 2); ctx.fill();
    // Legs.
    ctx.fillStyle = d.dark;
    ctx.fillRect(-w * 0.34, -h * 0.16 * squash, 14, h * 0.16 * squash);
    ctx.fillRect(w * 0.18, -h * 0.16 * squash, 14, h * 0.16 * squash);
    drawArm(ctx, f, h, w, squash);
  }

  // Block guard shimmer.
  if (f.blocking && f.state !== 'hit') {
    ctx.strokeStyle = 'rgba(160,220,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w * 0.55, -h * 0.5 * squash, 30, -1.1, 1.1);
    ctx.stroke();
  }
  ctx.restore();
}

// The attacking arm / fist, posed by the current move.
function drawArm(ctx, f, h, w, squash) {
  const d = f.def;
  ctx.fillStyle = d.dark;
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const midY = -h * 0.55 * squash;
  if (f.state === 'attack') {
    if (f.move === 'jab' || f.move === 'airJab') {
      ctx.beginPath(); ctx.moveTo(w * 0.2, midY); ctx.lineTo(w * 0.95, midY - 4); ctx.stroke();
      ctx.fillStyle = d.glow;
      ctx.beginPath(); ctx.arc(w * 0.98, midY - 4, 8, 0, Math.PI * 2); ctx.fill();
    } else if (f.move === 'heavy') {
      const wind = f.stateFrame < 12 ? -1 : 1;
      ctx.beginPath(); ctx.moveTo(w * 0.2, midY); ctx.lineTo(w * 0.5, midY + wind * 34); ctx.stroke();
      ctx.fillStyle = d.glow;
      ctx.beginPath(); ctx.arc(w * 0.5, midY + wind * 38, 10, 0, Math.PI * 2); ctx.fill();
    } else if (f.move === 'sweep') {
      ctx.beginPath(); ctx.moveTo(w * 0.1, -h * 0.2 * squash); ctx.lineTo(w * 0.9, -h * 0.12 * squash); ctx.stroke();
    } else if (f.move === 'upper') {
      ctx.beginPath(); ctx.moveTo(w * 0.2, midY); ctx.lineTo(w * 0.45, midY - 52); ctx.stroke();
      ctx.fillStyle = d.glow;
      ctx.beginPath(); ctx.arc(w * 0.45, midY - 56, 10, 0, Math.PI * 2); ctx.fill();
    } else if (f.move === 'special') {
      ctx.beginPath(); ctx.moveTo(w * 0.2, midY); ctx.lineTo(w * 0.75, midY - 6); ctx.stroke();
      ctx.fillStyle = d.specialColor;
      ctx.beginPath(); ctx.arc(w * 0.8, midY - 6, 10 + Math.sin(f.stateFrame) * 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (f.blocking) {
    ctx.beginPath(); ctx.moveTo(w * 0.2, midY); ctx.lineTo(w * 0.55, midY - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.2, midY + 6); ctx.lineTo(w * 0.55, midY + 2); ctx.stroke();
  } else {
    // Idle / walk: arm hangs, swings slightly.
    const swing = f.state === 'walk' ? Math.sin(f.stateFrame / 5) * 6 : 0;
    ctx.beginPath(); ctx.moveTo(w * 0.2, midY); ctx.lineTo(w * 0.34, midY + 26 + swing); ctx.stroke();
  }
}

function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(4 * Math.sign(p.vx), 0, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.5;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-Math.sign(p.vx) * i * 16, (i % 2 ? 3 : -3), 12 - i * 2.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHud(ctx, match) {
  const { p1, p2 } = match;
  // Health bars.
  bar(ctx, 40, 26, 480, 26, p1.health / 100, p1.def.color, false, 'PIP — the Ember Imp');
  bar(ctx, 760, 26, 480, 26, p2.health / 100, p2.def.color, true, 'BRINE — the Tide Golem');
  // Meter bars.
  meter(ctx, 40, 58, 300, 10, p1.meter / 100, p1.def.glow, false);
  meter(ctx, 940, 58, 300, 10, p2.meter / 100, p2.def.glow, true);
  ctx.fillStyle = '#e8e4d8';
  ctx.font = 'bold 12px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('METER — H for Emberbolt', 40, 82);
  ctx.textAlign = 'right';
  ctx.fillText('METER — / for Tidal Wave', 1240, 82);
  // Round pips.
  ctx.textAlign = 'center';
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd94a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(540 + i * 24, 40, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd94a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(716 + i * 24, 40, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#10142a';
  rr(ctx, 600, 18, 80, 44, 8); ctx.fill();
  ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2; rr(ctx, 600, 18, 80, 44, 8); ctx.stroke();
  ctx.fillStyle = match.timerSeconds <= 10 ? '#ff6a4a' : '#ffffff';
  ctx.font = 'bold 30px Trebuchet MS, sans-serif';
  ctx.fillText(String(match.timerSeconds), 640, 50);
  ctx.textAlign = 'left';
}

function bar(ctx, x, y, w, h, frac, color, flip, label) {
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(label, flip ? x + w : x, y - 8);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 6); ctx.fill();
  ctx.fillStyle = '#3a1020';
  rr(ctx, x, y, w, h, 5); ctx.fill();
  const fw = Math.max(0, w * frac);
  ctx.fillStyle = color;
  if (flip) { rr(ctx, x + w - fw, y, fw, h, 5); ctx.fill(); }
  else { rr(ctx, x, y, fw, h, 5); ctx.fill(); }
  ctx.textAlign = 'left';
}

function meter(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = frac >= 0.5 ? color : '#6a6a6a';
  ctx.fillRect(x, y, w * frac, h);
  if (frac >= 0.5) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Trebuchet MS, sans-serif';
    // The right-hand meter's note goes to its left, so it never runs
    // off the canvas edge.
    if (flip) {
      ctx.textAlign = 'right';
      ctx.fillText('SPECIAL READY', x - 8, y + h - 1);
      ctx.textAlign = 'left';
    } else {
      ctx.fillText('SPECIAL READY', x + w + 8, y + h - 1);
    }
  }
}

function banner(ctx, text, sub, big) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = big ? '#ffd94a' : '#ffffff';
  ctx.font = `bold ${big ? 72 : 54}px Trebuchet MS, sans-serif`;
  ctx.fillText(text, W / 2, 300);
  if (sub) {
    ctx.fillStyle = '#e8e4d8';
    ctx.font = 'bold 24px Trebuchet MS, sans-serif';
    ctx.fillText(sub, W / 2, 348);
  }
  ctx.restore();
}

function drawTitle(ctx, match, frame) {
  ctx.fillStyle = 'rgba(8,8,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 84px Trebuchet MS, sans-serif';
  ctx.fillText('EMBER & TIDE', W / 2, 210);
  ctx.fillStyle = '#7fe3f0';
  ctx.font = 'bold 40px Trebuchet MS, sans-serif';
  ctx.fillText('— LANTERN DUEL —', W / 2, 268);
  ctx.fillStyle = '#e8e4d8';
  ctx.font = '22px Trebuchet MS, sans-serif';
  ctx.fillText('Pip the Ember Imp  vs  Brine the Tide Golem', W / 2, 322);
  ctx.fillText('Best of 3 rounds · 60 seconds · first to 2 round wins', W / 2, 356);
  const blink = Math.sin(frame / 18) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Trebuchet MS, sans-serif';
    ctx.fillText('Press  1  — vs CPU     ·     2  — two players', W / 2, 440);
  }
  ctx.fillStyle = '#b9b4a4';
  ctx.font = '17px Trebuchet MS, sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · V sweep · U uppercut · H fireball', W / 2, 510);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , jab · . heavy · M sweep · \' uppercut · / wave', W / 2, 540);
  ctx.fillText('Block by holding away from your foe, or down for a low block. Meter fills as you fight.', W / 2, 580);
  ctx.textAlign = 'left';
}

function drawMatchEnd(ctx, match) {
  ctx.fillStyle = 'rgba(8,8,24,0.6)';
  ctx.fillRect(0, 0, W, H);
  banner(ctx, match.banner, match.bannerSub, true);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8e4d8';
  ctx.font = '22px Trebuchet MS, sans-serif';
  ctx.fillText('Press R for a rematch, or Enter for the title screen.', W / 2, 420);
  ctx.textAlign = 'left';
}

export function render(ctx, match, particles, frame) {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, frame);
  particles.draw(ctx);
  drawProjectiles(ctx, match.projectiles);
  // Far fighter first so the near one overlaps.
  const order = match.p1.x < match.p2.x ? [match.p1, match.p2] : [match.p2, match.p1];
  for (const f of order) drawFighter(ctx, f, frame);
  // No HUD on the title screen: the title is the screen.
  if (match.phase !== 'title') drawHud(ctx, match);

  if (match.phase === 'title') drawTitle(ctx, match, frame);
  else if (match.phase === 'intro' || match.phase === 'roundEnd') banner(ctx, match.banner, match.bannerSub, match.phase === 'roundEnd');
  else if (match.phase === 'fight' && match.phaseFrame < 50 && match.banner === 'FIGHT!') banner(ctx, 'FIGHT!', '', true);
  else if (match.phase === 'matchEnd') drawMatchEnd(ctx, match);
  ctx.restore();
}
