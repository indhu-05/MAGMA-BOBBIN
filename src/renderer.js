import { VolcanicBackground } from './background.js';
import { CONFIG } from './config.js';
import { GAME_STATES } from './state.js';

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

  render(
    state,
    bobbins = [],
    threadSystem = null,
    fogSystem = null,
    ventSystem = null,
    collisionSystem = null,
    particleSystem = null
  ) {
    if (state.status !== GAME_STATES.PAUSED) {
      this.visualTime += state.deltaTime || 0;
    }
    this.background.render(this.ctx, this.visualTime);

    if (state.status === GAME_STATES.PLAYING || state.status === GAME_STATES.PAUSED) {
      if (ventSystem) {
        ventSystem.render(this.ctx);
      }
      if (threadSystem) {
        threadSystem.render(this.ctx, bobbins);
      }
      for (const bobbin of bobbins) {
        bobbin.render(this.ctx);
      }
      if (particleSystem) {
        particleSystem.render(this.ctx);
      }
      if (fogSystem) {
        fogSystem.render(this.ctx);
      }
      if (collisionSystem) {
        collisionSystem.render(this.ctx);
      }
    }
  }
}
