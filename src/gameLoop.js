import { CONFIG } from './config.js';

export class GameLoop {
  /**
   * @param {Object} handlers
   * @param {(dt: number) => void} handlers.update
   * @param {() => void} handlers.render
   */
  constructor({ update, render }) {
    this.update = update;
    this.render = render;
    this.rafId = null;
    this.lastTime = 0;
    this.running = false;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((now) => this.#tick(now));
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  #tick(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, CONFIG.MAX_DELTA_TIME);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame((nextNow) => this.#tick(nextNow));
  }
}
