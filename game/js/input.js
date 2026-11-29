// Keyboard input: one screen, two players, one keyboard.
// P1 (Pip): A/D move, W jump, S block/crouch, F jab, G heavy, V sweep,
// H special (Emberbolt), U uppercut.
// P2 (Brine): arrows move/jump/block, , jab, . heavy, M sweep,
// / special (Tidal Wave), ' uppercut (right-hand key next to Enter).
// Keys are read as a held set plus an edge-triggered "just pressed" set
// the engine consumes once per frame, so taps never get lost between
// frames and holding a button never repeats a move.

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', sweep: 'KeyV', special: 'KeyH', upper: 'KeyU',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', sweep: 'KeyM', special: 'Slash', upper: 'Quote',
};

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set(); // edge-triggered, cleared by endFrame()
    this.anyKey = null;
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      // Keep the page from scrolling on arrows / space.
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      this.held.add(e.code);
      this.pressed.add(e.code);
      this.anyKey = e.code;
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => { this.held.clear(); this.pressed.clear(); });
  }

  // Snapshot one player's controls for this frame.
  player(map) {
    const held = (code) => this.held.has(code);
    const tap = (code) => this.pressed.has(code);
    return {
      left: held(map.left),
      right: held(map.right),
      up: tap(map.up),
      down: held(map.down),
      jab: tap(map.jab),
      heavy: tap(map.heavy),
      sweep: tap(map.sweep),
      special: tap(map.special),
      upper: tap(map.upper),
    };
  }

  p1() { return this.player(P1_KEYS); }
  p2() { return this.player(P2_KEYS); }

  // Menu keys: Enter to start, 1 = vs CPU, 2 = two players, R rematch.
  menuKey() {
    if (this.pressed.has('Enter') || this.pressed.has('Space')) return 'start';
    if (this.pressed.has('Digit1')) return 'cpu';
    if (this.pressed.has('Digit2')) return 'versus';
    if (this.pressed.has('KeyR')) return 'rematch';
    if (this.pressed.has('KeyM')) return 'mute';
    return null;
  }

  endFrame() { this.pressed.clear(); }
}
