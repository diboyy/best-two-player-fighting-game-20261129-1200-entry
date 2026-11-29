// Fighter definitions and the move table for Ember & Tide.
// Each fighter is an original character with its own reach, speed and
// special: Pip the Ember Imp is fast and short-ranged; Brine the Tide
// Golem is slow, tall and long-ranged. Moves are data, not code: the
// engine reads startup / active / recovery / range / damage from here,
// so a move's feel (fast jab vs slow heavy) comes from its numbers.

// One move: frames at 60fps, range in pixels from the fighter's front,
// damage in health points, knockback in pixels per frame.
export const MOVES = {
  jab:     { startup: 5,  active: 3,  recovery: 8,  range: 64,  damage: 5,  knockback: 2,  height: 'mid',  meter: 8 },
  heavy:   { startup: 12, active: 4,  recovery: 16, range: 92,  damage: 11, knockback: 6,  height: 'mid',  meter: 12 },
  sweep:   { startup: 9,  active: 4,  recovery: 18, range: 78,  damage: 8,  knockback: 4,  height: 'low',  meter: 10 },
  upper:   { startup: 14, active: 5,  recovery: 22, range: 70,  damage: 13, knockback: 9,  height: 'mid',  meter: 14, launch: 11 },
  special: { startup: 16, active: 2,  recovery: 24, range: 0,   damage: 9,  knockback: 5,  height: 'mid',  meter: -50, projectile: true },
  airJab:  { startup: 4,  active: 6,  recovery: 6,  range: 60,  damage: 6,  knockback: 3,  height: 'mid',  meter: 8 },
};

export const FIGHTERS = {
  pip: {
    id: 'pip',
    name: 'PIP',
    title: 'the Ember Imp',
    color: '#ff7a2a',
    dark: '#c33d12',
    glow: '#ffb347',
    height: 132,
    width: 52,
    walkSpeed: 4.6,
    jumpVel: -13.5,
    health: 100,
    // Pip is quick: shorter recovery on every move, shorter reach.
    recoveryScale: 0.8,
    rangeScale: 0.85,
    specialName: 'Emberbolt',
    specialColor: '#ff9a3d',
    blurb: 'A spark that learned to fight. Fast feet, faster fists.',
  },
  brine: {
    id: 'brine',
    name: 'BRINE',
    title: 'the Tide Golem',
    color: '#2fb7c9',
    dark: '#146a7d',
    glow: '#7fe3f0',
    height: 178,
    width: 66,
    walkSpeed: 3.1,
    jumpVel: -12.0,
    health: 100,
    // Brine is slow and heavy: longer reach, harder hits, longer recovery.
    recoveryScale: 1.15,
    rangeScale: 1.25,
    specialName: 'Tidal Wave',
    specialColor: '#4fd8e8',
    blurb: 'A wave that refused to break. Slow, huge, unstoppable.',
  },
};

// Build a fighter's runtime state from its definition.
export function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0, // height above the ground line, 0 = standing on it
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    health: def.health,
    meter: 0,
    state: 'idle',
    stateFrame: 0,
    move: null,
    moveHitDone: false,
    roundsWon: 0,
    blocking: false,
    crouching: false,
    airborne: false,
    hitstun: 0,
    blockstun: 0,
    ko: false,
    winPose: false,
  };
}

// Move data for a fighter, with its personal recovery/range scaling applied.
export function moveData(fighter, moveName) {
  const base = MOVES[moveName];
  const d = fighter.def;
  return {
    ...base,
    recovery: Math.round(base.recovery * d.recoveryScale),
    range: Math.round(base.range * d.rangeScale),
  };
}
