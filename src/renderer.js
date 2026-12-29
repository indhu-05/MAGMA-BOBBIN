import { VolcanicBackground } from './background.js';
import { CONFIG } from './config.js';

export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.canvas.width = CONFIG.CANVAS_WIDTH;
    this.canvas.height = CONFIG.CANVAS_HEIGHT;
    this.background = new VolcanicBackground();
    this.visualTime = 0;
  }

  render(state) {
    this.visualTime += state.deltaTime || 0;
    this.background.render(this.ctx, this.visualTime);

    // Future gameplay entities will render here
  }
}
