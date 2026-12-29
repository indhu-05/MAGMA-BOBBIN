import { CONFIG } from './config.js';
import { getLevelConfig } from './levels.js';

const VENT_STATES = {
  IDLE: 'IDLE',
  WARNING: 'WARNING',
  ERUPTING: 'ERUPTING',
};

class LavaVent {
  /**
   * @param {Object} opts
   * @param {number} opts.x
   * @param {number} opts.y
   * @param {number} [opts.plumeHeight=220]
   * @param {number} [opts.phaseOffset=0]
   */
  constructor({ x, y, plumeHeight = 220, phaseOffset = 0 }) {
    this.x = x;
    this.y = y;
    this.width = 44;
    this.plumeWidth = 28;
    this.plumeHeight = plumeHeight;

    this.idleDuration = 2.4;
    this.warningDuration = 1.2;
    this.eruptDuration = 1.4;
    this.cycleDuration = this.idleDuration + this.warningDuration + this.eruptDuration;

    this.timer = phaseOffset % this.cycleDuration;
    this.state = VENT_STATES.IDLE;
    this.eruptProgress = 0;
  }

  update(dt, speedMultiplier = 1) {
    this.timer = (this.timer + dt * speedMultiplier) % this.cycleDuration;

    if (this.timer < this.idleDuration) {
      this.state = VENT_STATES.IDLE;
      this.eruptProgress = 0;
    } else if (this.timer < this.idleDuration + this.warningDuration) {
      this.state = VENT_STATES.WARNING;
      this.eruptProgress = 0;
    } else {
      this.state = VENT_STATES.ERUPTING;
      const eruptElapsed = this.timer - (this.idleDuration + this.warningDuration);
      this.eruptProgress = Math.min(1, eruptElapsed / 0.2);
    }
  }

  containsPoint(px, py) {
    if (this.state !== VENT_STATES.ERUPTING) return false;
    const halfW = this.plumeWidth / 2;
    const topY = this.y - this.plumeHeight * this.eruptProgress;
    return px >= this.x - halfW && px <= this.x + halfW && py >= topY && py <= this.y;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { x, y, width, plumeWidth, plumeHeight, state, eruptProgress } = this;

    ctx.save();

    // Erupting magma plume
    if (state === VENT_STATES.ERUPTING) {
      const currentH = plumeHeight * eruptProgress;
      const halfW = plumeWidth / 2;

      const plumeGrad = ctx.createLinearGradient(x, y, x, y - currentH);
      plumeGrad.addColorStop(0, 'rgba(255, 216, 130, 0.95)');
      plumeGrad.addColorStop(0.35, 'rgba(255, 90, 31, 0.9)');
      plumeGrad.addColorStop(1, 'rgba(224, 36, 36, 0.15)');

      ctx.fillStyle = plumeGrad;
      ctx.beginPath();
      ctx.roundRect(x - halfW, y - currentH, plumeWidth, currentH, [12, 12, 0, 0]);
      ctx.fill();

      // Clear hazard outline
      ctx.strokeStyle = 'rgba(255, 216, 130, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Warning telegraph glow
    if (state === VENT_STATES.WARNING) {
      const pulse = 0.5 + 0.5 * Math.sin(this.timer * 18);
      const warnGrad = ctx.createRadialGradient(x, y - 6, 4, x, y - 6, 34);
      warnGrad.addColorStop(0, `rgba(255, 216, 130, ${0.55 + pulse * 0.35})`);
      warnGrad.addColorStop(1, 'rgba(255, 90, 31, 0)');
      ctx.fillStyle = warnGrad;
      ctx.beginPath();
      ctx.arc(x, y - 6, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Basalt vent mound
    ctx.fillStyle = '#1f1722';
    ctx.beginPath();
    ctx.moveTo(x - width / 2, y + 6);
    ctx.lineTo(x - width * 0.3, y - 10);
    ctx.lineTo(x + width * 0.3, y - 10);
    ctx.lineTo(x + width / 2, y + 6);
    ctx.closePath();
    ctx.fill();

    // Glowing fissure rim
    ctx.strokeStyle = state === VENT_STATES.IDLE ? '#ff5a1f' : '#ffd882';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.25, y - 10);
    ctx.lineTo(x + width * 0.25, y - 10);
    ctx.stroke();

    ctx.restore();
  }
}

export class LavaVentSystem {
  constructor() {
    this.vents = [];
    this.hitCooldown = 0;
  }

  reset(level = 1) {
    const baseY = CONFIG.CANVAS_HEIGHT - 44;
    this.hitCooldown = 0;
    this.vents = [
      new LavaVent({ x: 375, y: baseY, plumeHeight: 240, phaseOffset: 0.5 }),
      new LavaVent({ x: 585, y: baseY, plumeHeight: 240, phaseOffset: 2.8 }),
    ];

    if (level >= 2) {
      this.vents.push(new LavaVent({ x: 480, y: baseY, plumeHeight: 210, phaseOffset: 1.6 }));
    }
  }

  update(dt, level = 1) {
    if (this.hitCooldown > 0) {
      this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    }
    const speedMult = getLevelConfig(level).ventSpeedMultiplier;
    for (const vent of this.vents) {
      vent.update(dt, speedMult);
    }
  }

  checkCollision(px, py) {
    if (this.hitCooldown > 0) return false;
    for (const vent of this.vents) {
      if (vent.containsPoint(px, py)) {
        this.hitCooldown = 1.0;
        return true;
      }
    }
    return false;
  }

  render(ctx) {
    for (const vent of this.vents) {
      vent.render(ctx);
    }
  }
}
