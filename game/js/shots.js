// Screenshot staging: deterministic scenes for the entry's screenshots.
// ?shot=cover | special | ko | title (with &seed=N) puts the real game
// into a staged mid-fight state — real engine, real render, fixed
// positions and health — so a headless browser can capture the same
// frame every time. Nothing here edits the game: it only sets the
// match state before the first frame, exactly as a player could by
// playing. The starter kit's shots.js does the same thing.

import { createMatch, startMatch, resetRound } from './engine.js';
import { moveData } from './fighters.js';

export function applyShot(match, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || '1');
  let s = seed * 2654435761;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  if (shot === 'title') {
    match.phase = 'title';
    match.phaseFrame = 0;
    return true;
  }

  startMatch(match, 'versus');
  // Skip the intro so the frame is the fight itself.
  match.phase = 'fight';
  match.phaseFrame = 30;
  match.banner = '';

  if (shot === 'cover') {
    // Mid-fight clash: Pip's heavy lands on Brine, sparks flying, both
    // health bars dented, meters half full.
    match.p1.x = 560;
    match.p2.x = 660;
    match.p1.health = 82;
    match.p2.health = 64;
    match.p1.meter = 55;
    match.p2.meter = 40;
    match.timer = 52 * 60;
    match.timerSeconds = 52;
    match.p1.state = 'attack';
    match.p1.move = 'heavy';
    match.p1.stateFrame = 13;
    match.p2.state = 'hit';
    match.p2.stateFrame = 4;
    match.p2.hitstun = 20;
    match.hitStop = 0;
    match.shake = 4;
    return true;
  }

  if (shot === 'special') {
    // Pip's Emberbolt in flight, Brine blocking low with a guard shimmer.
    match.p1.x = 420;
    match.p2.x = 780;
    match.p1.health = 90;
    match.p2.health = 71;
    match.p1.meter = 20;
    match.p2.meter = 65;
    match.p1.state = 'attack';
    match.p1.move = 'special';
    match.p1.stateFrame = 20;
    match.p2.state = 'crouch';
    match.p2.crouching = true;
    match.p2.blocking = true;
    match.projectiles.push({
      x: 560, y: 620 - 132 * 0.62, vx: 9,
      owner: match.p1, damage: 9, color: '#ff9a3d', life: 90,
    });
    return true;
  }

  if (shot === 'ko') {
    // Round over: Brine is down, Pip in a win pose, K.O. banner up.
    match.p1.x = 560;
    match.p2.x = 700;
    match.p1.health = 58;
    match.p2.health = 0;
    match.p1.meter = 80;
    match.p2.meter = 30;
    match.p1.roundsWon = 1;
    match.p2.roundsWon = 0;
    match._p1Rounds = 1;
    match._p2Rounds = 0;
    match.p1.winPose = true;
    match.p2.ko = true;
    match.p2.state = 'ko';
    match.phase = 'roundEnd';
    match.phaseFrame = 40;
    match.banner = 'PIP WINS THE ROUND';
    match.bannerSub = 'K.O.!';
    match.slowmo = 0;
    return true;
  }

  if (shot === 'play') {
    // A neutral mid-round exchange, both fighters walking in.
    match.p1.x = 480 + rnd() * 40;
    match.p2.x = 800 - rnd() * 40;
    match.p1.health = 94;
    match.p2.health = 88;
    match.p1.state = 'walk';
    match.p2.state = 'walk';
    return true;
  }
  return false;
}

// Pose helpers the main loop uses for the win pose (arm raised).
export function winPoseFrame(f) {
  return f.winPose;
}
export { moveData };
