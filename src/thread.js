import { CONFIG } from './config.js';

export class ThreadSystem {
  constructor() {
    /** @type {Array<{bobbin: import('./bobbin.js').BobbinAssembly, pointIndex: number}>} */
    this.nodes = [];
    this.isWinding = false;
    this.pointerX = 0;
    this.pointerY = 0;
    this.tension = 0; // 0 (relaxed) to 1 (max tension)
    this.pulse = 0;
    this.maxStretch = 320;

    // Winding pattern tracking
    this.targetConnections = 3;
    this.completedPatterns = 0;
    this.completionBannerTimer = 0;
  }

  reset(level = 1) {
    this.nodes = [];
    this.isWinding = false;
    this.tension = 0;
    this.targetConnections = 2 + level; // Depth 1 -> 3, Depth 2 -> 4, Depth 3 -> 5
    this.completedPatterns = 0;
    this.completionBannerTimer = 0;
  }

  startWinding(bobbin, px, py) {
    const pointIndex = this.#findNearestAttachmentIndex(bobbin, px, py);
    if (this.nodes.length === 0) {
      this.nodes.push({ bobbin, pointIndex });
    } else {
      const last = this.nodes[this.nodes.length - 1];
      if (last.bobbin !== bobbin) {
        this.nodes.push({ bobbin, pointIndex });
      }
    }
    this.isWinding = true;
    this.pointerX = px;
    this.pointerY = py;
  }

  /**
   * @param {number} px
   * @param {number} py
   * @param {Array<import('./bobbin.js').BobbinAssembly>} bobbins
   * @returns {{ points: number, latched: boolean, patternCompleted: boolean }}
   */
  updateWinding(px, py, bobbins) {
    this.pointerX = px;
    this.pointerY = py;

    if (!this.isWinding || this.nodes.length === 0) {
      this.tension = 0;
      return { points: 0, latched: false, patternCompleted: false };
    }

    const lastNode = this.nodes[this.nodes.length - 1];
    const lastPos = this.#getNodeWorldPos(lastNode);
    const dx = px - lastPos.x;
    const dy = py - lastPos.y;
    const dist = Math.hypot(dx, dy);

    this.tension = Math.min(1, dist / this.maxStretch);

    // Latch onto another bobbin when pointer enters its winding radius
    for (const bobbin of bobbins) {
      if (bobbin !== lastNode.bobbin && bobbin.containsPoint(px, py)) {
        const pointIndex = this.#findNearestAttachmentIndex(bobbin, px, py);
        this.nodes.push({ bobbin, pointIndex });

        const connections = this.nodes.length - 1;
        if (connections >= this.targetConnections) {
          this.completedPatterns += 1;
          this.completionBannerTimer = 1.8;
          // Keep the last bobbin as the start of the next pattern
          this.nodes = [{ bobbin, pointIndex }];
          return { points: 100, latched: true, patternCompleted: true };
        }

        return { points: 25, latched: true, patternCompleted: false };
      }
    }

    return { points: 0, latched: false, patternCompleted: false };
  }

  stopWinding() {
    this.isWinding = false;
    this.tension = 0;
  }

  update(dt) {
    this.pulse += dt * 6;
    if (this.completionBannerTimer > 0) {
      this.completionBannerTimer = Math.max(0, this.completionBannerTimer - dt);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (this.nodes.length > 0) {
      // Draw connected thread segments
      for (let i = 0; i < this.nodes.length - 1; i++) {
        const a = this.#getNodeWorldPos(this.nodes[i]);
        const b = this.#getNodeWorldPos(this.nodes[i + 1]);
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const segTension = Math.min(1, dist / this.maxStretch);
        this.#drawCurvedThread(ctx, a.x, a.y, b.x, b.y, segTension);
      }

      // Draw active winding tail to pointer
      if (this.isWinding) {
        const last = this.#getNodeWorldPos(this.nodes[this.nodes.length - 1]);
        this.#drawCurvedThread(ctx, last.x, last.y, this.pointerX, this.pointerY, this.tension, true);
        this.#drawTensionIndicator(ctx, this.pointerX, this.pointerY, this.tension);
      }
    }

    this.#drawWindingProgress(ctx);
    this.#drawCompletionBanner(ctx);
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
    const connections = Math.max(0, this.nodes.length - 1);
    const barWidth = 200;
    const barHeight = 8;
    const x = (CONFIG.CANVAS_WIDTH - barWidth) / 2;
    const y = 62;
    const progress = Math.min(1, connections / this.targetConnections);

    ctx.save();

    // Label
    ctx.fillStyle = '#b3a39b';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`WINDING PATTERN: ${connections} / ${this.targetConnections}`, CONFIG.CANVAS_WIDTH / 2, y - 6);

    // Track
    ctx.fillStyle = 'rgba(20, 16, 22, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x, y, barWidth, barHeight, 4);
    ctx.fill();

    // Fill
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

  #drawCompletionBanner(ctx) {
    if (this.completionBannerTimer <= 0) return;

    const alpha = Math.min(1, this.completionBannerTimer * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffd882';
    ctx.fillText('PATTERN COMPLETE! +100', CONFIG.CANVAS_WIDTH / 2, 110);
    ctx.restore();
  }
}
