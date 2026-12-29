import { CONFIG } from './config.js';

export class VolcanicBackground {
  constructor() {
    this.width = CONFIG.CANVAS_WIDTH;
    this.height = CONFIG.CANVAS_HEIGHT;
    this.embers = this.#createEmbers(28);
  }

  #createEmbers(count) {
    const embers = [];
    for (let i = 0; i < count; i++) {
      embers.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        radius: 1 + Math.random() * 2.2,
        speedY: 14 + Math.random() * 24,
        drift: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.55,
      });
    }
    return embers;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} time Elapsed time in seconds
   */
  render(ctx, time = 0) {
    const { width, height } = this;

    this.#drawCavernBackdrop(ctx, width, height);
    this.#drawDistantPillars(ctx, width, height);
    this.#drawLavaBloom(ctx, width, height, time);
    this.#drawCaveWallsAndCeiling(ctx, width, height);
    this.#drawBasaltRocks(ctx, width, height);
    this.#drawLavaRiver(ctx, width, height, time);
    this.#drawEmbers(ctx, width, height, time);
  }

  #drawCavernBackdrop(ctx, width, height) {
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#0b080d');
    bg.addColorStop(0.55, '#171018');
    bg.addColorStop(1, '#2b1113');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }

  #drawDistantPillars(ctx, width, height) {
    const pillars = [
      { x: 140, w: 58 },
      { x: 310, w: 42 },
      { x: 590, w: 52 },
      { x: 780, w: 66 },
    ];

    ctx.fillStyle = '#120d14';
    for (const p of pillars) {
      ctx.beginPath();
      ctx.moveTo(p.x - p.w * 0.6, 0);
      ctx.lineTo(p.x + p.w * 0.6, 0);
      ctx.lineTo(p.x + p.w * 0.45, height);
      ctx.lineTo(p.x - p.w * 0.45, height);
      ctx.closePath();
      ctx.fill();
    }
  }

  #drawLavaBloom(ctx, width, height, time) {
    const pulse = 0.04 * Math.sin(time * 1.8);
    const bloom = ctx.createRadialGradient(
      width * 0.5,
      height * 0.96,
      40,
      width * 0.5,
      height * 0.85,
      width * 0.65
    );
    bloom.addColorStop(0, `rgba(255, 110, 36, ${0.28 + pulse})`);
    bloom.addColorStop(0.45, `rgba(224, 36, 36, ${0.14 + pulse * 0.5})`);
    bloom.addColorStop(1, 'rgba(20, 16, 22, 0)');

    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, width, height);
  }

  #drawCaveWallsAndCeiling(ctx, width, height) {
    // Left basalt wall
    ctx.fillStyle = '#18121a';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(86, 0);
    ctx.lineTo(68, 95);
    ctx.lineTo(94, 195);
    ctx.lineTo(62, 310);
    ctx.lineTo(88, 420);
    ctx.lineTo(54, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Left wall warm rim light
    ctx.strokeStyle = 'rgba(255, 90, 31, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(86, 0);
    ctx.lineTo(68, 95);
    ctx.lineTo(94, 195);
    ctx.lineTo(62, 310);
    ctx.lineTo(88, 420);
    ctx.lineTo(54, height);
    ctx.stroke();

    // Right basalt wall
    ctx.fillStyle = '#18121a';
    ctx.beginPath();
    ctx.moveTo(width, 0);
    ctx.lineTo(width - 90, 0);
    ctx.lineTo(width - 66, 110);
    ctx.lineTo(width - 96, 230);
    ctx.lineTo(width - 64, 340);
    ctx.lineTo(width - 86, 445);
    ctx.lineTo(width - 52, height);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Right wall warm rim light
    ctx.strokeStyle = 'rgba(255, 90, 31, 0.28)';
    ctx.beginPath();
    ctx.moveTo(width - 90, 0);
    ctx.lineTo(width - 66, 110);
    ctx.lineTo(width - 96, 230);
    ctx.lineTo(width - 64, 340);
    ctx.lineTo(width - 86, 445);
    ctx.lineTo(width - 52, height);
    ctx.stroke();

    // Ceiling & stalactites
    ctx.fillStyle = '#120d14';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, 28);
    ctx.lineTo(830, 42);
    ctx.lineTo(790, 18);
    ctx.lineTo(710, 56);
    ctx.lineTo(665, 22);
    ctx.lineTo(540, 38);
    ctx.lineTo(480, 68);
    ctx.lineTo(435, 26);
    ctx.lineTo(320, 46);
    ctx.lineTo(250, 20);
    ctx.lineTo(175, 52);
    ctx.lineTo(120, 22);
    ctx.lineTo(0, 34);
    ctx.closePath();
    ctx.fill();
  }

  #drawBasaltRocks(ctx, width, height) {
    const rocks = [
      { x: 92, y: height - 64, w: 74, h: 36 },
      { x: 158, y: height - 52, w: 54, h: 28 },
      { x: width - 175, y: height - 60, w: 82, h: 34 },
      { x: width - 235, y: height - 48, w: 52, h: 24 },
    ];

    for (const r of rocks) {
      ctx.fillStyle = '#1f1722';
      ctx.beginPath();
      ctx.moveTo(r.x, r.y + r.h);
      ctx.lineTo(r.x + r.w * 0.18, r.y + r.h * 0.25);
      ctx.lineTo(r.x + r.w * 0.55, r.y);
      ctx.lineTo(r.x + r.w * 0.88, r.y + r.h * 0.35);
      ctx.lineTo(r.x + r.w, r.y + r.h);
      ctx.closePath();
      ctx.fill();

      // Subtle warm highlight on rock edge
      ctx.strokeStyle = 'rgba(245, 185, 66, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r.x + r.w * 0.18, r.y + r.h * 0.25);
      ctx.lineTo(r.x + r.w * 0.55, r.y);
      ctx.lineTo(r.x + r.w * 0.88, r.y + r.h * 0.35);
      ctx.stroke();
    }
  }

  #drawLavaRiver(ctx, width, height, time) {
    const lavaTop = height - 44;

    // Outer lava gradient
    const lavaGrad = ctx.createLinearGradient(0, lavaTop, 0, height);
    lavaGrad.addColorStop(0, '#ff5a1f');
    lavaGrad.addColorStop(0.45, '#e02424');
    lavaGrad.addColorStop(1, '#7a0f12');

    ctx.fillStyle = lavaGrad;
    ctx.beginPath();
    ctx.moveTo(0, lavaTop);
    for (let x = 0; x <= width; x += 24) {
      const wave = Math.sin(x * 0.025 + time * 2.2) * 3;
      ctx.lineTo(x, lavaTop + wave);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    // Bright gold/orange surface highlight
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 24) {
      const wave = Math.sin(x * 0.025 + time * 2.2) * 3;
      if (x === 0) ctx.moveTo(x, lavaTop + wave);
      else ctx.lineTo(x, lavaTop + wave);
    }
    ctx.stroke();
  }

  #drawEmbers(ctx, width, height, time) {
    for (const e of this.embers) {
      const y = ((e.y - time * e.speedY) % height + height) % height;
      const x = ((e.x + Math.sin(time * 1.4 + e.phase) * 14 + e.drift * time * 0.2) % width + width) % width;

      ctx.fillStyle = `rgba(255, 180, 75, ${e.alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, e.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
