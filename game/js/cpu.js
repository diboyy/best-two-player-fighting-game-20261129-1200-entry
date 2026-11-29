// CPU opponent: a simple readable brain for Brine in vs-CPU mode.
// It walks into range, picks a move by distance, blocks sometimes when
// Pip attacks, jumps away from projectiles and throws its own wave when
// it has meter. It reacts on a 12-frame clock so it feels human, not
// frame-perfect, and it never reads Pip's input — only positions.

export function cpuInput(match) {
  const me = match.p2;
  const foe = match.p1;
  const out = {
    left: false, right: false, up: false, down: false,
    jab: false, heavy: false, sweep: false, special: false, upper: false,
  };
  if (match.phase !== 'fight' || me.ko || me.state === 'hit' || me.state === 'blockstun' || me.state === 'attack') {
    return out;
  }
  const gap = foe.x - me.x;
  const dist = Math.abs(gap);
  const toward = gap > 0 ? 'right' : 'left';
  const away = gap > 0 ? 'left' : 'right';

  // React to an incoming projectile: jump it or block it.
  for (const p of match.projectiles) {
    if (p.owner === foe && Math.abs(p.x - me.x) < 190 && Math.sign(p.vx) === Math.sign(me.x - p.x)) {
      if (Math.random() < 0.5) out.up = true;
      else out[away] = true;
      return out;
    }
  }

  // Block sometimes when Pip is mid-attack and close.
  if (foe.state === 'attack' && dist < 150 && Math.random() < 0.45) {
    out[away] = true;
    return out;
  }

  // Act on a slow clock: most frames just walk.
  if (match.phaseFrame % 12 !== 0) {
    if (dist > 110) out[toward] = true;
    return out;
  }

  if (dist > 320) {
    out[toward] = true;
    if (me.meter >= 50 && Math.random() < 0.4) out.special = true;
  } else if (dist > 120) {
    out[toward] = true;
    if (Math.random() < 0.25) out.heavy = true;
  } else if (dist > 70) {
    const roll = Math.random();
    if (roll < 0.4) out.jab = true;
    else if (roll < 0.6) out.heavy = true;
    else if (roll < 0.75) out.sweep = true;
    else out[toward] = true;
  } else {
    const roll = Math.random();
    if (roll < 0.3) out.upper = true;
    else if (roll < 0.55) out.jab = true;
    else if (roll < 0.7) out[away] = true;
    else out.sweep = true;
  }
  return out;
}
