// Boot and game loop for Ember & Tide — Lantern Duel.
// Owns the canvas, the 60fps fixed loop, the menu state machine and the
// wiring between engine events and sound/particles. The fighting itself
// lives in engine.js; the drawing in render.js; the staging for
// screenshots in shots.js (?shot=cover|special|ko|title).

import { createMatch, startMatch, stepMatch, ROUNDS_TO_WIN } from './engine.js';
import { Input } from './input.js';
import { Particles } from './particles.js';
import { Sound } from './audio.js';
import { render } from './render.js';
import { cpuInput } from './cpu.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input();
const particles = new Particles();
const sound = new Sound();

let match = createMatch('versus');
let frame = 0;
let staged = false;
let frozen = false; // screenshot mode: freeze after a few frames settle

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') {
      particles.spark(e.x, e.y, e.big);
      sound.play(e.big ? 'heavy' : 'hit');
    } else if (e.type === 'block') {
      particles.blockSpark(e.x, e.y);
      sound.play('block');
    } else if (e.type === 'special') {
      sound.play('special');
    } else if (e.type === 'ko') {
      particles.burst(e.x, e.y, '#ffd94a');
      sound.play('ko');
    } else if (e.type === 'fight') {
      sound.play('round');
    }
  }
}

function loop() {
  frame++;
  const params = new URLSearchParams(location.search);
  const isShot = params.has('shot');
  if (!staged) {
    staged = true;
    if (applyShot(match, params) && params.get('shot') === 'cover') {
      // A burst at the impact point so the cover shows the hit landing.
      particles.spark(627, 620 - 115, true);
    }
  }
  // In screenshot mode the scene settles for a few frames, then freezes:
  // the pose, the sparks and the banner stay put however late the
  // capture comes. The cover gets a fresh burst at the freeze so the
  // hit reads at full strength.
  if (isShot && frame > 14 && !frozen) {
    frozen = true;
    if (params.get('shot') === 'cover') particles.spark(627, 505, true);
  }
  if (!frozen) {
    stepFrame(params);
  }
  render(ctx, match, particles, frozen ? 14 : frame);
  input.endFrame();
  // A read-only handle for automated play-tests (and nothing else): the
// test drives the real keyboard path and reads the real match state.
window.__emberTide = { get match() { return match; } };

requestAnimationFrame(loop);
}

function stepFrame(params) {
  const menu = input.menuKey();
  if (menu === 'mute') {
    sound.toggleMute();
  } else if (match.phase === 'title') {
    if (menu === 'cpu' || menu === 'versus' || menu === 'start') {
      sound.ensure();
      sound.play('select');
      startMatch(match, menu === 'cpu' ? 'cpu' : 'versus');
    }
  } else if (match.phase === 'matchEnd') {
    if (menu === 'rematch') {
      sound.play('select');
      startMatch(match, match.mode);
    } else if (menu === 'start') {
      match = createMatch(match.mode);
    }
  } else if (menu === 'rematch' && (match.phase === 'fight' || match.phase === 'roundEnd')) {
    startMatch(match, match.mode);
  }

  let events = [];
  if (match.phase === 'fight' || match.phase === 'intro' || match.phase === 'roundEnd') {
    // Whoosh on attack starts: detect a fresh attack state.
    const before = [match.p1.state, match.p2.state];
    events = stepMatch(match, input.p1(), input.p2(), cpuInput);
    for (let i = 0; i < 2; i++) {
      const f = i === 0 ? match.p1 : match.p2;
      if (f.state === 'attack' && before[i] !== 'attack' && f.move) sound.play('whoosh');
      if (f.state === 'jump' && before[i] !== 'jump') sound.play('jump');
    }
  }
  handleEvents(events);
  particles.step();
}

// Keep the tab title honest about the score.
setInterval(() => {
  if (match.phase === 'fight' || match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    document.title = `Ember & Tide — PIP ${match.p1.roundsWon} : ${match.p2.roundsWon} BRINE (round ${match.round}/${ROUNDS_TO_WIN * 2 - 1})`;
  }
}, 1000);

requestAnimationFrame(loop);
