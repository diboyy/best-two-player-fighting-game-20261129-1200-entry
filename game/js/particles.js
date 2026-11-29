// Particles: hit sparks, embers, drifting lantern glow and KO bursts.
// Purely cosmetic — the engine never reads them — so a bad frame here
// can never change a round. Every particle has a life in frames and a
// draw; the pool is capped so the game never slows down mid-fight.

export class Particles {
  constructor() {
    this.list = [];
    this.embers = [];
    for (let i = 0; i < 26; i++) {
      this.embers.push({
        x: Math.random() * 1280, y: 80 + Math.random() * 500,
        vy: -0.2 - Math.random() * 0.5, drift: Math.random() * Math.PI * 2,
        size: 1 + Math.random() * 2.4, hue: Math.random() < 0.5 ? 28 : 190,
      });
    }
  }

  spark(x, y, big) {
    const n = big ? 30 : 12;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (big ? 9 : 5) * (0.4 + Math.random());
      this.list.push({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: big ? 22 : 14, max: big ? 22 : 14,
        size: big ? 4.5 : 2.4, color: Math.random() < 0.5 ? '#ffd94a' : '#ffffff',
      });
    }
    this.list.push({ kind: 'ring', x, y, life: 12, max: 12, size: big ? 14 : 9 });
    if (big) this.list.push({ kind: 'flash', x, y, life: 10, max: 10, size: 30 });
  }

  blockSpark(x, y) {
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      this.list.push({
        kind: 'spark', x, y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4,
        life: 10, max: 10, size: 2, color: '#9fd8ff',
      });
    }
  }

  burst(x, y, color) {
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 8;
      this.list.push({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
        life: 30 + Math.random() * 20, max: 50, size: 2.6, color,
      });
    }
  }

  step() {
    for (const p of this.list) {
      // Rings and flashes have no velocity: they stay where they burst.
      if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; p.vy += 0.25; }
      p.life--;
    }
    this.list = this.list.filter((p) => p.life > 0);
    if (this.list.length > 400) this.list.splice(0, this.list.length - 400);
    for (const e of this.embers) {
      e.y += e.vy;
      e.drift += 0.02;
      e.x += Math.sin(e.drift) * 0.3;
      if (e.y < 40) { e.y = 640; e.x = Math.random() * 1280; }
    }
  }

  draw(ctx) {
    // Ambient embers drift behind everything.
    for (const e of this.embers) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = e.hue === 28 ? '#ff9a3d' : '#5fd4e8';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const p of this.list) {
      const t = p.life / p.max;
      if (p.kind === 'ring') {
        ctx.globalAlpha = t;
        ctx.strokeStyle = '#ffe9a8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (1 - t) * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'flash') {
        ctx.globalAlpha = t * 0.9;
        ctx.fillStyle = '#fff6c8';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = Math.min(1, t * 1.4);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        ctx.globalAlpha = 1;
      }
    }
  }
}
