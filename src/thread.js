import { CONFIG } from './config.js';
import { getLevelConfig } from './levels.js';

const SEAM_PATTERNS = {
  1: [
    [0, 1, 2],
    [2, 1, 0],
  ],
  2: [
    [0, 2, 1, 0],
    [1, 0, 2, 1],
  ],
  3: [
    [0, 1, 2, 0, 2],
    [2, 0, 1, 2, 0],
  ],
};

export class ThreadSystem {
  constructor() {
    /** @type {Array<{bobbin: import('./bobbin.js').BobbinAssembly, bobbinIndex: number, pointIndex: number}>} */
    this.nodes = [];
    this.isWinding = false;
    this.pointerX = 0;
    this.pointerY = 0;
    this.tension = 0;
    this.pulse = 0;
    this.maxStretch = 320;

    const config = getLevelConfig(1);
    this.level = config.id;
    this.completedPatterns = 0;
    this.currentPattern = config.seamPatterns[0];
    this.feedbackBanner = { text: '', color: '#ffd882', timer: 0 };
  }

  reset(level = 1) {
    this.level = level;
    this.nodes = [];
    this.isWinding = false;
    this.tension = 0;
    this.completedPatterns = 0;
    this.feedbackBanner = { text: '', color: '#ffd882', timer: 0 };
    this.#pickPattern();
  }

  #pickPattern() {
    const pool = getLevelConfig(this.level).seamPatterns;
    this.currentPattern = pool[this.completedPatterns % pool.length];
  }

  startWinding(bobbin, bobbinIndex, px, py) {
    const pointIndex = this.#findNearestAttachmentIndex(bobbin, px, py);

    if (this.nodes.length === 0) {
      if (bobbinIndex !== this.currentPattern[0]) {
        this.feedbackBanner = { text: 'START AT STEP 1!', color: '#ff4444', timer: 1.2 };
        return false;
      }
      this.nodes.push({ bobbin, bobbinIndex, pointIndex });
    }

    this.isWinding = true;
    this.pointerX = px;
    this.pointerY = py;
    return true;
  }

  /**
   * @param {number} px
   * @param {number} py
   * @param {Array<import('./bobbin.js').BobbinAssembly>} bobbins
   * @returns {{ points: number, wrongMove: boolean, patternCompleted: boolean }}
   */
  updateWinding(px, py, bobbins) {
    this.pointerX = px;
    this.pointerY = py;

    if (!this.isWinding || this.nodes.length === 0) {
      this.tension = 0;
      return { points: 0, wrongMove: false, patternCompleted: false };
    }

    const lastNode = this.nodes[this.nodes.length - 1];
    const lastPos = this.#getNodeWorldPos(lastNode);
    const dist = Math.hypot(px - lastPos.x, py - lastPos.y);
    this.tension = Math.min(1, dist / this.maxStretch);

    for (let i = 0; i < bobbins.length; i++) {
      const bobbin = bobbins[i];
      if (bobbin !== lastNode.bobbin && bobbin.containsPoint(px, py)) {
        const expectedIndex = this.currentPattern[this.nodes.length];

        if (i !== expectedIndex) {
          this.nodes = [];
          this.isWinding = false;
          this.tension = 0;
          this.feedbackBanner = { text: 'WRONG SEAM!', color: '#ff4444', timer: 1.4 };
          return { points: 0, wrongMove: true, patternCompleted: false };
        }

        const pointIndex = this.#findNearestAttachmentIndex(bobbin, px, py);
        this.nodes.push({ bobbin, bobbinIndex: i, pointIndex });

        if (this.nodes.length >= this.currentPattern.length) {
          this.completedPatterns += 1;
          this.nodes = [];
          this.isWinding = false;
          this.tension = 0;
          this.#pickPattern();
          this.feedbackBanner = { text: 'SEAM COMPLETE! +100', color: '#ffd882', timer: 1.6 };
          return { points: 100, wrongMove: false, patternCompleted: true };
        }

        return { points: 25, wrongMove: false, patternCompleted: false };
      }
    }

    return { points: 0, wrongMove: false, patternCompleted: false };
  }

  stopWinding() {
    this.isWinding = false;
    this.tension = 0;
  }

  update(dt) {
    this.pulse += dt * 6;
    if (this.feedbackBanner.timer > 0) {
      this.feedbackBanner.timer = Math.max(0, this.feedbackBanner.timer - dt);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {Array<import('./bobbin.js').BobbinAssembly>} bobbins
   */
  render(ctx, bobbins = []) {
    this.#drawTargetPattern(ctx, bobbins);

    if (this.nodes.length > 0) {
      for (let i = 0; i < this.nodes.length - 1; i++) {
        const a = this.#getNodeWorldPos(this.nodes[i]);
        const b = this.#getNodeWorldPos(this.nodes[i + 1]);
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const segTension = Math.min(1, dist / this.maxStretch);
        this.#drawCurvedThread(ctx, a.x, a.y, b.x, b.y, segTension);
      }

      if (this.isWinding) {
        const last = this.#getNodeWorldPos(this.nodes[this.nodes.length - 1]);
        this.#drawCurvedThread(ctx, last.x, last.y, this.pointerX, this.pointerY, this.tension, true);
        this.#drawTensionIndicator(ctx, this.pointerX, this.pointerY, this.tension);
      }
    }

    this.#drawWindingProgress(ctx);
    this.#drawFeedbackBanner(ctx);
  }

  #drawTargetPattern(ctx, bobbins) {
    if (bobbins.length === 0) return;

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(245, 185, 66, 0.35)';
    ctx.lineWidth = 2;

    for (let i = 0; i < this.currentPattern.length - 1; i++) {
      const from = bobbins[this.currentPattern[i]];
      const to = bobbins[this.currentPattern[i + 1]];
      if (!from || !to) continue;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Highlight next expected bobbin
    const nextIdx = this.currentPattern[this.nodes.length];
    const nextBobbin = bobbins[nextIdx];
    if (nextBobbin) {
      const r = nextBobbin.radius + 16 + Math.sin(this.pulse) * 3;
      ctx.beginPath();
      ctx.arc(nextBobbin.x, nextBobbin.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 185, 66, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffd882';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`STEP ${this.nodes.length + 1}`, nextBobbin.x, nextBobbin.y - nextBobbin.radius - 16);
    }

    ctx.restore();
  }

  #getNodeWorldPos(node) {
    const points = node.bobbin.getAttachmentPoints();
    return points[node.pointIndex % points.length];
  }

  #findNearestAttachmentIndex(bobbin, px, py) {
    const points = bobbin.getAttachmentPoints();
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const d = Math.hypot(points[i].x - px, points[i].y - py);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  #getTensionColor(tension) {
    if (tension < 0.45) return '#f5b942';
    if (tension < 0.78) return '#ff5a1f';
    return '#ff4444';
  }

  #drawCurvedThread(ctx, x1, y1, x2, y2, tension, isActive = false) {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const sag = (1 - tension) * Math.min(48, dist * 0.24);
    const jitter = tension > 0.8 ? Math.sin(this.pulse * 4) * 2.5 : 0;

    const ctrlX = midX + jitter;
    const ctrlY = midY + sag + jitter;
    const color = this.#getTensionColor(tension);

    ctx.save();
    ctx.lineCap = 'round';

    ctx.strokeStyle = color;
    ctx.globalAlpha = isActive ? 0.35 : 0.25;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.lineWidth = isActive ? 2.8 : 2.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
    ctx.stroke();

    ctx.restore();
  }

  #drawTensionIndicator(ctx, x, y, tension) {
    const radius = 14;
    const color = this.#getTensionColor(tension);

    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * tension);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  #drawWindingProgress(ctx) {
    const totalSteps = this.currentPattern.length - 1;
    const completedSteps = Math.max(0, this.nodes.length - 1);
    const barWidth = 200;
    const barHeight = 8;
    const x = (CONFIG.CANVAS_WIDTH - barWidth) / 2;
    const y = 62;
    const progress = Math.min(1, completedSteps / totalSteps);

    ctx.save();
    ctx.fillStyle = '#b3a39b';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SEAM PATTERN: ${completedSteps} / ${totalSteps}`, CONFIG.CANVAS_WIDTH / 2, y - 6);

    ctx.fillStyle = 'rgba(20, 16, 22, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, 4);
    ctx.fill();

    if (progress > 0) {
      const grad = ctx.createLinearGradient(x, y, x + barWidth, y);
      grad.addColorStop(0, '#ff5a1f');
      grad.addColorStop(1, '#f5b942');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, barWidth * progress, barHeight, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  #drawFeedbackBanner(ctx) {
    if (this.feedbackBanner.timer <= 0) return;

    const alpha = Math.min(1, this.feedbackBanner.timer * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = this.feedbackBanner.color;
    ctx.fillText(this.feedbackBanner.text, CONFIG.CANVAS_WIDTH / 2, 110);
    ctx.restore();
  }
}
