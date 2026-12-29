import { CONFIG } from './config.js';

export class BobbinAssembly {
  /**
   * @param {Object} opts
   * @param {string} opts.id
   * @param {number} opts.x
   * @param {number} opts.y
   * @param {number} [opts.radius=28]
   */
  constructor({ id, x, y, radius = 28 }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.radius = radius;
    this.rotation = 0;
    this.isSelected = false;
    this.isHovered = false;
    this.isDragging = false;
    this.pulse = 0;
  }

  containsPoint(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    return dx * dx + dy * dy <= this.radius * this.radius;
  }

  setTarget(x, y) {
    const marginX = 96;
    const minY = 70;
    const maxY = CONFIG.CANVAS_HEIGHT - 68;
    this.targetX = Math.max(marginX, Math.min(CONFIG.CANVAS_WIDTH - marginX, x));
    this.targetY = Math.max(minY, Math.min(maxY, y));
  }

  update(dt) {
    const followSpeed = 16;
    const t = 1 - Math.exp(-followSpeed * dt);
    this.x += (this.targetX - this.x) * t;
    this.y += (this.targetY - this.y) * t;

    const spinSpeed = this.isDragging ? 4.5 : this.isSelected ? 2.2 : 0.7;
    this.rotation += spinSpeed * dt;
    this.pulse += dt * 3;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { x, y, radius, rotation, isSelected, isHovered, isDragging } = this;

    ctx.save();
    ctx.translate(x, y);

    // Selection / hover outer ring
    if (isSelected || isHovered) {
      const ringRadius = radius + 8 + Math.sin(this.pulse) * 2;
      ctx.beginPath();
      ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? 'rgba(245, 185, 66, 0.9)' : 'rgba(255, 90, 31, 0.55)';
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.stroke();
    }

    // Outer basalt & lava spool body
    ctx.rotate(rotation);
    const bodyGrad = ctx.createRadialGradient(-6, -6, 4, 0, 0, radius);
    bodyGrad.addColorStop(0, isDragging ? '#ffd882' : '#ff7a33');
    bodyGrad.addColorStop(0.55, '#e02424');
    bodyGrad.addColorStop(1, '#241822');

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isSelected ? '#ffd882' : '#ff5a1f';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bobbin spokes
    ctx.strokeStyle = 'rgba(20, 16, 22, 0.75)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 8, Math.sin(angle) * 8);
      ctx.lineTo(Math.cos(angle) * (radius - 4), Math.sin(angle) * (radius - 4));
      ctx.stroke();
    }

    // Inner gold core
    ctx.fillStyle = isSelected ? '#ffd882' : '#f5b942';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

export function createDefaultBobbins() {
  return [
    new BobbinAssembly({ id: 'bobbin-1', x: 280, y: 270 }),
    new BobbinAssembly({ id: 'bobbin-2', x: 480, y: 220 }),
    new BobbinAssembly({ id: 'bobbin-3', x: 680, y: 270 }),
  ];
}
