import { CONFIG } from './config.js';

export class InputController {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.x = CONFIG.CANVAS_WIDTH / 2;
    this.y = CONFIG.CANVAS_HEIGHT / 2;
    this.isDown = false;
    this.justPressed = false;
    this.justReleased = false;
    this.activePointerId = null;

    this.#bindEvents();
  }

  #bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.activePointerId !== null) return;
      this.activePointerId = e.pointerId;
      this.canvas.setPointerCapture(e.pointerId);
      this.#updatePosition(e);
      this.isDown = true;
      this.justPressed = true;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      this.#updatePosition(e);
    });

    const handleUp = (e) => {
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;
      this.#updatePosition(e);
      this.isDown = false;
      this.justReleased = true;
      this.activePointerId = null;
    };

    this.canvas.addEventListener('pointerup', handleUp);
    this.canvas.addEventListener('pointercancel', handleUp);
  }

  #updatePosition(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CONFIG.CANVAS_WIDTH / rect.width;
    const scaleY = CONFIG.CANVAS_HEIGHT / rect.height;

    this.x = Math.max(0, Math.min(CONFIG.CANVAS_WIDTH, (event.clientX - rect.left) * scaleX));
    this.y = Math.max(0, Math.min(CONFIG.CANVAS_HEIGHT, (event.clientY - rect.top) * scaleY));
  }

  endFrame() {
    this.justPressed = false;
    this.justReleased = false;
  }
}
