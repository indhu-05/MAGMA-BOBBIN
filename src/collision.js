import { CONFIG } from './config.js';

export class CollisionSystem {
  constructor() {
    this.flashes = [];
    this.screenFlashTimer = 0;
  }

  reset() {
    this.flashes = [];
    this.screenFlashTimer = 0;
  }

  /**
   * Checks if the pointer or active thread is out of cavern/lava boundaries.
   */
  isOutOfBounds(px, py) {
    return (
      px < 72 ||
      px > CONFIG.CANVAS_WIDTH - 72 ||
      py < 48 ||
      py > CONFIG.CANVAS_HEIGHT - 44
    );
  }

  /**
   * Checks if the active winding pointer or thread segment collides with any erupting vent.
   * @param {number} px
   * @param {number} py
   * @param {import('./thread.js').ThreadSystem} threadSystem
   * @param {import('./vents.js').LavaVentSystem} ventSystem
   * @returns {{ hit: boolean, x: number, y: number }}
   */
  checkVentCollisions(px, py, threadSystem, ventSystem) {
    if (!threadSystem.isWinding) return { hit: false, x: 0, y: 0 };

    if (ventSystem.checkCollision(px, py)) {
      this.triggerImpact(px, py, '#ff4444');
      return { hit: true, x: px, y: py };
    }

    // Sample points along the active thread segment
    if (threadSystem.nodes.length > 0) {
      const last = threadSystem.nodes[threadSystem.nodes.length - 1];
      const pts = last.bobbin.getAttachmentPoints();
      const start = pts[last.pointIndex % pts.length];
      for (let t = 0.25; t <= 0.75; t += 0.25) {
        const sx = start.x + (px - start.x) * t;
        const sy = start.y + (py - start.y) * t;
        if (ventSystem.checkCollision(sx, sy)) {
          this.triggerImpact(sx, sy, '#ff4444');
          return { hit: true, x: sx, y: sy };
        }
      }
    }

    return { hit: false, x: 0, y: 0 };
  }

  triggerImpact(x, y, color = '#ff4444') {
    this.screenFlashTimer = 0.28;
    this.flashes.push({
      x,
      y,
      color,
      radius: 10,
      maxRadius: 48,
      alpha: 1,
    });
  }

  update(dt) {
    if (this.screenFlashTimer > 0) {
      this.screenFlashTimer = Math.max(0, this.screenFlashTimer - dt);
    }

    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.radius += 140 * dt;
      f.alpha -= 2.8 * dt;
      if (f.alpha <= 0) {
        this.flashes.splice(i, 1);
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    // Screen-edge red flash on collision
    if (this.screenFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(224, 36, 36, ${this.screenFlashTimer * 0.65})`;
      ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
      ctx.restore();
    }

    // Expanding impact rings
    for (const f of this.flashes) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
