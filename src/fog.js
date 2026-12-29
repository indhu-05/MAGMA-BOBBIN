import { CONFIG } from './config.js';
import { getLevelConfig } from './levels.js';

export class FogSystem {
  constructor() {
    this.width = CONFIG.CANVAS_WIDTH;
    this.height = CONFIG.CANVAS_HEIGHT;
    this.density = 0; // 0 to 0.78
    this.time = 0;
    this.clouds = this.#createClouds(10);
  }

  #createClouds(count) {
    const clouds = [];
    for (let i = 0; i < count; i++) {
      clouds.push({
        x: Math.random() * this.width,
        y: 80 + Math.random() * (this.height - 140),
        radiusX: 160 + Math.random() * 140,
        radiusY: 70 + Math.random() * 55,
        speedX: (i % 2 === 0 ? 1 : -1) * (10 + Math.random() * 14),
        phase: Math.random() * Math.PI * 2,
        warmTint: i % 3 === 0,
      });
    }
    return clouds;
  }

  reset(level = 1) {
    this.time = 0;
    this.density = getLevelConfig(level).fogStartDensity;
  }

  update(dt, level = 1) {
    this.time += dt;
    // Gradually increase fog density over time, capped at 0.78 so bobbins remain faintly discernible
    const maxDensity = 0.78;
    const growthRate = getLevelConfig(level).fogGrowthRate;
    this.density = Math.min(maxDensity, this.density + growthRate * dt);

    for (const c of this.clouds) {
      c.x += c.speedX * dt;
      if (c.x - c.radiusX > this.width) c.x = -c.radiusX;
      if (c.x + c.radiusX < 0) c.x = this.width + c.radiusX;
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (this.density <= 0.01) return;

    ctx.save();

    // Subtle overall atmospheric haze
    ctx.fillStyle = `rgba(18, 13, 20, ${this.density * 0.55})`;
    ctx.fillRect(0, 0, this.width, this.height);

    // Drifting soft volcanic fog banks
    for (const c of this.clouds) {
      const bobY = c.y + Math.sin(this.time * 0.6 + c.phase) * 10;
      const alpha = this.density * 0.42;

      ctx.save();
      ctx.translate(c.x, bobY);
      ctx.scale(1, c.radiusY / c.radiusX);

      const grad = ctx.createRadialGradient(0, 0, c.radiusX * 0.1, 0, 0, c.radiusX);
      if (c.warmTint) {
        grad.addColorStop(0, `rgba(48, 24, 22, ${alpha})`);
        grad.addColorStop(0.6, `rgba(28, 18, 24, ${alpha * 0.65})`);
        grad.addColorStop(1, 'rgba(20, 16, 22, 0)');
      } else {
        grad.addColorStop(0, `rgba(26, 20, 28, ${alpha})`);
        grad.addColorStop(0.6, `rgba(20, 16, 22, ${alpha * 0.6})`);
        grad.addColorStop(1, 'rgba(20, 16, 22, 0)');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, c.radiusX, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }
}
