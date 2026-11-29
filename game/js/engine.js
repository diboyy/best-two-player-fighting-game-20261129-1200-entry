// Combat engine: the rules of a round. Fixed 60fps steps, no randomness
// in the outcome (only cosmetic particles roll dice). A fighter is a
// state machine: idle / walk / jump / crouch / block / attack / hit /
// blockstun / ko / win. Attacks read their numbers from fighters.js, so
// tuning a move never touches this file. The engine owns: movement and
// facing, hit detection (range + height + block), hit-stop freeze frames,
// meter, projectiles, the 60-second timer, rounds (best of 3) and the KO.

import { FIGHTERS, makeFighter, moveData } from './fighters.js';

export const GROUND_Y = 620; // canvas y of the pier floor
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

export function createMatch(mode) {
  return {
    mode, // 'versus' | 'cpu'
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseFrame: 0,
    round: 1,
    timer: ROUND_TIME * 60,
    timerSeconds: ROUND_TIME,
    p1: makeFighter(FIGHTERS.pip, 380, 1),
    p2: makeFighter(FIGHTERS.brine, 900, -1),
    projectiles: [],
    hitStop: 0,
    shake: 0,
    banner: '',
    bannerSub: '',
    winner: null,
    slowmo: 0,
    muted: false,
  };
}

export function resetRound(match) {
  match.p1 = makeFighter(FIGHTERS.pip, 380, 1);
  match.p2 = makeFighter(FIGHTERS.brine, 900, -1);
  match.p1.roundsWon = match._p1Rounds || 0;
  match.p2.roundsWon = match._p2Rounds || 0;
  match.projectiles = [];
  match.timer = ROUND_TIME * 60;
  match.timerSeconds = ROUND_TIME;
  match.hitStop = 0;
  match.shake = 0;
  match.slowmo = 0;
  match.winner = null;
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.banner = `ROUND ${match.round}`;
  match.bannerSub = 'Pip the Ember Imp  vs  Brine the Tide Golem';
}

export function startMatch(match, mode) {
  match.mode = mode;
  match.round = 1;
  match._p1Rounds = 0;
  match._p2Rounds = 0;
  resetRound(match);
}

function other(match, f) { return f === match.p1 ? match.p2 : match.p1; }

function setState(f, state) {
  f.state = state;
  f.stateFrame = 0;
  if (state !== 'attack') { f.move = null; f.moveHitDone = false; }
}

// Begin an attack if the fighter is free to act and can afford it.
export function tryAttack(match, f, moveName) {
  if (match.phase !== 'fight' || f.ko) return false;
  if (!['idle', 'walk', 'crouch', 'jump'].includes(f.state)) return false;
  const data = moveData(f, moveName);
  if (moveName === 'special' && f.meter < 50) return false;
  if (moveName === 'special') f.meter -= 50;
  f.move = moveName;
  f.moveHitDone = false;
  setState(f, 'attack');
  f.move = moveName;
  return true;
}

// Does an active attack reach the opponent right now?
function attackConnects(match, atk, def) {
  const data = moveData(atk, atk.move);
  const gap = Math.abs(def.x - atk.x) - (atk.def.width / 2 + def.def.width / 2);
  if (gap > data.range) return false;
  // Sweep is low: it beats a standing block but whiffs a jumping foe.
  if (atk.move === 'sweep' && def.airborne) return false;
  if (atk.move === 'sweep' && def.state === 'jump') return false;
  // Uppercut launches: it only catches a grounded foe.
  if (atk.move === 'upper' && def.airborne) return false;
  // Air jab needs the attacker above the ground.
  if (atk.move === 'airJab' && !atk.airborne) return false;
  return true;
}

function applyHit(match, atk, def, data, events) {
  const blocking = def.blocking && !def.airborne && def.state !== 'hit'
    && (atk.move !== 'sweep' || def.crouching);
  // A standing block stops mid attacks; a low sweep must be blocked low.
  const blocked = blocking && !(atk.move === 'sweep' && !def.crouching);
  if (blocked) {
    def.health = Math.max(1, def.health - 1); // chip damage, never a KO
    def.meter = Math.min(100, def.meter + 6);
    setState(def, 'blockstun');
    def.blockstun = 10;
    events.push({ type: 'block', x: def.x - atk.facing * (def.def.width / 2), y: GROUND_Y - def.def.height * 0.6 });
    match.hitStop = 3;
  } else {
    def.health = Math.max(0, def.health - data.damage);
    atk.meter = Math.min(100, atk.meter + data.meter);
    def.meter = Math.min(100, def.meter + 4);
    setState(def, 'hit');
    def.hitstun = 10 + data.damage;
    def.vx = atk.facing * data.knockback;
    if (data.launch) def.vy = -data.launch;
    events.push({ type: 'hit', x: def.x - atk.facing * (def.def.width / 2), y: GROUND_Y - def.def.height * 0.65, big: data.damage >= 11 });
    match.hitStop = data.damage >= 11 ? 6 : 4;
    match.shake = data.damage >= 11 ? 7 : 3;
    if (def.health <= 0) endRound(match, atk, events);
  }
}

// One fighter's step: movement, jumping, blocking, attacks, stun decay.
function stepFighter(match, f, foe, input, events) {
  f.stateFrame++;
  const dir = f.x < foe.x ? 1 : -1;
  f.facing = dir;

  if (f.ko) { f.vx *= 0.9; f.x += f.vx; return; }

  if (f.state === 'hit' || f.state === 'blockstun') {
    const stun = f.state === 'hit' ? f.hitstun : f.blockstun;
    if (f.stateFrame >= stun) setState(f, 'idle');
    f.vx *= 0.86;
    f.x += f.vx;
    return;
  }

  if (f.state === 'attack') {
    const data = moveData(f, f.move);
    const total = data.startup + data.active + data.recovery;
    // Active frames: check the hit once.
    if (!f.moveHitDone && f.stateFrame > data.startup && f.stateFrame <= data.startup + data.active) {
      if (attackConnects(match, f, foe)) {
        f.moveHitDone = true;
        applyHit(match, f, foe, data, events);
      }
    }
    // Special: spawn the projectile at the active frame.
    if (f.move === 'special' && !f.moveHitDone && f.stateFrame === data.startup + 1) {
      f.moveHitDone = true;
      match.projectiles.push({
        x: f.x + f.facing * (f.def.width / 2 + 14),
        y: GROUND_Y - f.def.height * 0.62,
        vx: f.facing * 9,
        owner: f, damage: data.damage, color: f.def.specialColor, life: 90,
      });
      events.push({ type: 'special', x: f.x + f.facing * 40, y: GROUND_Y - f.def.height * 0.6 });
    }
    if (f.stateFrame >= total) setState(f, 'idle');
    return;
  }

  // Grounded / airborne movement.
  f.blocking = false;
  f.crouching = false;
  if (f.airborne) {
    f.vy += 0.7; // gravity
    f.y += f.vy;
    f.x += f.vx;
    if (input.left) f.x -= 1.2;
    if (input.right) f.x += 1.2;
    if (input.jab) tryAttack(match, f, 'airJab');
    if (f.y >= 0) { f.y = 0; f.vy = 0; f.airborne = false; setState(f, 'idle'); }
  } else if (input.down) {
    f.crouching = true;
    f.blocking = true; // holding down blocks low
    setState(f, 'crouch');
    if (input.sweep) tryAttack(match, f, 'sweep');
  } else {
    if (input.up) {
      f.airborne = true;
      f.vy = f.def.jumpVel;
      f.vx = 0;
      setState(f, 'jump');
    } else if (input.left || input.right) {
      const step = f.def.walkSpeed * (input.left ? -1 : 1);
      // Never walk through the opponent: stop at body distance.
      const nextX = f.x + step;
      const gap = Math.abs(foe.x - nextX) - (f.def.width / 2 + foe.def.width / 2);
      if (gap > 4 || (foe.x - f.x) * step < 0) f.x = nextX;
      setState(f, 'walk');
    } else {
      setState(f, 'idle');
    }
    if (input.jab) tryAttack(match, f, 'jab');
    else if (input.heavy) tryAttack(match, f, 'heavy');
    else if (input.upper) tryAttack(match, f, 'upper');
    else if (input.special) tryAttack(match, f, 'special');
    // Hold away from the foe to block standing attacks (you still drift back).
    const away = f.facing === 1 ? input.left : input.right;
    if (away) f.blocking = true;
  }

  f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
}

function stepProjectiles(match, events) {
  for (const p of match.projectiles) {
    p.x += p.vx;
    p.life--;
    const foe = p.owner === match.p1 ? match.p2 : match.p1;
    if (!foe.ko && Math.abs(foe.x - p.x) < foe.def.width / 2 + 12
      && p.y > GROUND_Y - foe.def.height - 20 && p.y < GROUND_Y + 10) {
      const blocking = foe.blocking && !foe.airborne;
      if (blocking) {
        foe.health = Math.max(1, foe.health - 1);
        setState(foe, 'blockstun');
        foe.blockstun = 8;
        events.push({ type: 'block', x: p.x, y: p.y });
      } else {
        foe.health = Math.max(0, foe.health - p.damage);
        setState(foe, 'hit');
        foe.hitstun = 16;
        foe.vx = Math.sign(p.vx) * 5;
        events.push({ type: 'hit', x: p.x, y: p.y, big: false });
        match.hitStop = 4;
        match.shake = 4;
        if (foe.health <= 0) endRound(match, p.owner, events);
      }
      p.life = 0;
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > 0 && p.x < 1280);
}

function endRound(match, winner, events) {
  if (match.phase !== 'fight') return;
  match.winner = winner;
  winner.winPose = true;
  const loser = other(match, winner);
  loser.ko = true;
  setState(loser, 'ko');
  match.phase = 'roundEnd';
  match.phaseFrame = 0;
  match.slowmo = 45;
  match.banner = winner === match.p1 ? 'PIP WINS THE ROUND' : 'BRINE WINS THE ROUND';
  match.bannerSub = 'K.O.!';
  events.push({ type: 'ko', x: loser.x, y: GROUND_Y - 80 });
  if (winner === match.p1) match._p1Rounds = (match._p1Rounds || 0) + 1;
  else match._p2Rounds = (match._p2Rounds || 0) + 1;
  match.p1.roundsWon = match._p1Rounds;
  match.p2.roundsWon = match._p2Rounds;
}

function endByTimeout(match, events) {
  if (match.phase !== 'fight') return;
  const { p1, p2 } = match;
  let winner = null;
  if (p1.health > p2.health) winner = p1;
  else if (p2.health > p1.health) winner = p2;
  match.phase = 'roundEnd';
  match.phaseFrame = 0;
  if (!winner) {
    match.banner = 'DRAW — TIME UP';
    match.bannerSub = 'No one takes the round';
    match.winner = null;
    return;
  }
  match.winner = winner;
  winner.winPose = true;
  const loser = other(match, winner);
  loser.ko = true;
  setState(loser, 'ko');
  match.banner = winner === p1 ? 'PIP WINS ON TIME' : 'BRINE WINS ON TIME';
  match.bannerSub = 'The lanterns dim — time!';
  if (winner === p1) match._p1Rounds = (match._p1Rounds || 0) + 1;
  else match._p2Rounds = (match._p2Rounds || 0) + 1;
  match.p1.roundsWon = match._p1Rounds;
  match.p2.roundsWon = match._p2Rounds;
  events.push({ type: 'ko', x: loser.x, y: GROUND_Y - 80 });
}

// Advance one 60fps step. Returns the frame's events (hits, blocks, KOs)
// for the sound and particle systems to play.
export function stepMatch(match, inputP1, inputP2, cpuInput) {
  const events = [];
  match.phaseFrame++;

  if (match.phase === 'intro') {
    if (match.phaseFrame > 100) {
      match.phase = 'fight';
      match.phaseFrame = 0;
      match.banner = 'FIGHT!';
      match.bannerSub = '';
      events.push({ type: 'fight' });
    }
    return events;
  }

  if (match.phase === 'roundEnd') {
    if (match.phaseFrame > 150) {
      if (match.p1.roundsWon >= ROUNDS_TO_WIN || match.p2.roundsWon >= ROUNDS_TO_WIN) {
        match.phase = 'matchEnd';
        match.phaseFrame = 0;
        const w = match.p1.roundsWon >= ROUNDS_TO_WIN ? match.p1 : match.p2;
        match.banner = w === match.p1 ? 'PIP TAKES THE DUEL!' : 'BRINE TAKES THE DUEL!';
        match.bannerSub = `${match.p1.roundsWon} — ${match.p2.roundsWon} · press R to rematch`;
      } else {
        match.round++;
        resetRound(match);
      }
    }
    return events;
  }

  if (match.phase !== 'fight') return events;

  // Hit-stop freezes the fighters but not the particles.
  if (match.hitStop > 0) { match.hitStop--; return events; }
  if (match.slowmo > 0) { match.slowmo--; if (match.slowmo % 2 === 0) return events; }

  // Timer.
  match.timer--;
  match.timerSeconds = Math.max(0, Math.ceil(match.timer / 60));
  if (match.timer <= 0) { endByTimeout(match, events); return events; }

  const p2Input = match.mode === 'cpu' ? cpuInput(match) : inputP2;
  stepFighter(match, match.p1, match.p2, inputP1, events);
  stepFighter(match, match.p2, match.p1, p2Input, events);
  stepProjectiles(match, events);

  // Keep the fighters inside the arena and apart.
  for (const f of [match.p1, match.p2]) {
    f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
  }
  return events;
}
