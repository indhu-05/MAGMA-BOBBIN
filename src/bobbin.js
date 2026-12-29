import { CONFIG } from './config.js';

const BOBBIN_VARIANTS = {
  ember: {
    crustColor: '#221822',
    seamColor: '#ff5a1f',
    threadColor: '#ff7a33',
    coreColor: '#f5b942',
    crustSegments: 5,
    anchors: 3,
  },
  obsidian: {
    crustColor: '#19141d',
    seamColor: '#e02424',
    threadColor: '#ff4444',
    coreColor: '#ffd882',
    crustSegments: 6,
    anchors: 4,
  },
  goldcore: {
    crustColor: '#261c24',
    seamColor: '#f5b942',
    threadColor: '#ffd882',
    coreColor: '#ff5a1f',
    crustSegments: 4,
    anchors: 3,
  },
};

export class BobbinAssembly {
  /**
   * @param {Object} opts
   * @param {string} opts.id
   * @param {number} opts.x
   * @param {number} opts.y
   * @param {number} [opts.radius=32]
   * @param {'ember'|'obsidian'|'goldcore'} [opts.variant='ember']
   */
  constructor({ id, x, y, radius = 32, variant = 'ember' }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.targetX = x;
    this.targetY = y;
    this.radius = radius;
    this.variant = variant;
    this.style = BOBBIN_VARIANTS[variant] || BOBBIN_VARIANTS.ember;

    this.windingRotation = 0;
    this.crustRotation = 0;
    this.isSelected = false;
    this.isHovered = false;
    this.isDragging = false;
    this.pulse = Math.random() * Math.PI * 2;
  }

  containsPoint(px, py) {
    const dx = px - this.x;
    const dy = py - this.y;
    return dx * dx + dy * dy <= (this.radius + 6) * (this.radius + 6);
  }

  setTarget(x, y) {
    const marginX = 96;
    const minY = 70;
    const maxY = CONFIG.CANVAS_HEIGHT - 68;
    this.targetX = Math.max(marginX, Math.min(CONFIG.CANVAS_WIDTH - marginX, x));
    this.targetY = Math.max(minY, Math.min(maxY, y));
  }

  /**
   * Returns world coordinates of the visible thread attachment points.
   * @returns {Array<{x: number, y: number}>}
   */
  getAttachmentPoints() {
    const points = [];
    const count = this.style.anchors;
    const attachRadius = this.radius * 0.68;
    for (let i = 0; i < count; i++) {
      const angle = this.windingRotation + (i * Math.PI * 2) / count;
      points.push({
        x: this.x + Math.cos(angle) * attachRadius,
        y: this.y + Math.sin(angle) * attachRadius,
      });
    }
    return points;
  }

  update(dt) {
    const followSpeed = 16;
    const t = 1 - Math.exp(-followSpeed * dt);
    this.x += (this.targetX - this.x) * t;
    this.y += (this.targetY - this.y) * t;

    const spinSpeed = this.isDragging ? 3.8 : this.isSelected ? 1.8 : 0.65;
    this.windingRotation += spinSpeed * dt;
    this.crustRotation -= spinSpeed * 0.35 * dt;
    this.pulse += dt * 3;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { x, y, radius, style, isSelected, isHovered, isDragging } = this;
    const floatY = Math.sin(this.pulse * 0.8) * 2.5;

    ctx.save();
    ctx.translate(x, y + floatY);

    // Selection / hover outer aura
    if (isSelected || isHovered) {
      const ringRadius = radius + 12 + Math.sin(this.pulse) * 2;
      ctx.beginPath();
      ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? 'rgba(245, 185, 66, 0.9)' : 'rgba(255, 90, 31, 0.55)';
      ctx.lineWidth = isSelected ? 2.5 : 1.5;
      ctx.stroke();
    }

    // 1. Detached basalt-crust outer segments
    this.#drawDetachedBasaltCrust(ctx, radius, style, isSelected || isDragging);

    // 2. Circular winding area
    this.#drawWindingArea(ctx, radius, style);

    // 3. Visible thread attachment points
    this.#drawAttachmentPoints(ctx, radius, style);

    // 4. Center core
    ctx.fillStyle = isSelected ? '#ffd882' : style.coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#141016';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  #drawDetachedBasaltCrust(ctx, radius, style, highlighted) {
    const segments = style.crustSegments;
    const gap = 0.22;
    const arcSpan = (Math.PI * 2) / segments - gap;
    const detachOffset = highlighted ? 5 : 3 + Math.sin(this.pulse) * 1.2;

    ctx.save();
    ctx.rotate(this.crustRotation);

    for (let i = 0; i < segments; i++) {
      const start = i * ((Math.PI * 2) / segments);
      const end = start + arcSpan;
      const mid = (start + end) / 2;
      const ox = Math.cos(mid) * detachOffset;
      const oy = Math.sin(mid) * detachOffset;

      ctx.save();
      ctx.translate(ox, oy);

      ctx.beginPath();
      ctx.arc(0, 0, radius + 3, start, end);
      ctx.arc(0, 0, radius - 6, end, start, true);
      ctx.closePath();

      ctx.fillStyle = style.crustColor;
      ctx.fill();

      ctx.strokeStyle = highlighted ? '#ffd882' : style.seamColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  #drawWindingArea(ctx, radius, style) {
    const windRadius = radius * 0.72;

    // Dark recessed spool bed
    ctx.fillStyle = '#120d14';
    ctx.beginPath();
    ctx.arc(0, 0, windRadius, 0, Math.PI * 2);
    ctx.fill();

    // Concentric circular winding grooves
    ctx.save();
    ctx.rotate(this.windingRotation);

    const rings = [0.64, 0.5, 0.36];
    rings.forEach((factor, idx) => {
      ctx.beginPath();
      ctx.arc(0, 0, radius * factor, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 1 ? style.threadColor : 'rgba(255, 122, 51, 0.35)';
      ctx.lineWidth = idx === 1 ? 2.5 : 1.2;
      ctx.stroke();
    });

    // Glowing wound thread arc
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.5, 0.2, Math.PI * 1.45);
    ctx.strokeStyle = style.coreColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.restore();
  }

  #drawAttachmentPoints(ctx, radius, style) {
    const count = style.anchors;
    const attachRadius = radius * 0.68;

    ctx.save();
    ctx.rotate(this.windingRotation);

    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count;
      const ax = Math.cos(angle) * attachRadius;
      const ay = Math.sin(angle) * attachRadius;

      // Outer eyelet
      ctx.fillStyle = '#141016';
      ctx.beginPath();
      ctx.arc(ax, ay, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = style.coreColor;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Glowing attachment pin
      ctx.fillStyle = style.threadColor;
      ctx.beginPath();
      ctx.arc(ax, ay, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function createDefaultBobbins() {
  return [
    new BobbinAssembly({ id: 'bobbin-1', x: 270, y: 275, variant: 'ember' }),
    new BobbinAssembly({ id: 'bobbin-2', x: 480, y: 215, variant: 'goldcore' }),
    new BobbinAssembly({ id: 'bobbin-3', x: 690, y: 275, variant: 'obsidian' }),
  ];
}
