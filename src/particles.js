import { CONFIG } from './config.js';

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.enabled = true;
    this.spawnTimer = 0;
  }

  reset(enabled = true) {
    this.particles = [];
    this.enabled = enabled;
    this.spawnTimer = 0;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.particles = [];
    }
  }

  emitBurst(x, y, color = '#ffd882', count = 14) {
    if (!this.enabled) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 50 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        radius: 1.5 + Math.random() * 2.2,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color,
      });
    }
  }

  emitTrailSpark(x, y, color = '#ff7a33') {
    if (!this.enabled || Math.random() > 0.35) return;
    this.particles.push({
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 24,
      vy: -25 - Math.random() * 35,
      radius: 1.2 + Math.random() * 1.4,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
      color,
    });
  }

  update(dt) {
    if (!this.enabled) return;

    // Ambient floating sparks rising from the lava river
    this.spawnTimer += dt;
    if (this.spawnTimer >= 0.14) {
      this.spawnTimer = 0;
      this.particles.push({
        x: 80 + Math.random() * (CONFIG.CANVAS_WIDTH - 160),
        y: CONFIG.CANVAS_HEIGHT - 42,
        vx: (Math.random() - 0.5) * 22,
        vy: -38 - Math.random() * 45,
        radius: 1 + Math.random() * 1.8,
        life: 1.4 + Math.random() * 1.2,
        maxLife: 2.6,
        color: Math.random() > 0.4 ? '#ff7a33' : '#ffd882',
      });
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!this.enabled || this.particles.length === 0) return;

    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
