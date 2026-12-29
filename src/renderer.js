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
  }

  render(state) {
    const { ctx } = this;
    const { CANVAS_WIDTH: width, CANVAS_HEIGHT: height, COLORS } = CONFIG;

    // Basalt background
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, width, height);

    // Subtle volcanic glow at the bottom
    const glow = ctx.createLinearGradient(0, height * 0.65, 0, height);
    glow.addColorStop(0, 'rgba(255, 90, 31, 0)');
    glow.addColorStop(1, 'rgba(224, 36, 36, 0.16)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    this.#drawBackgroundGrid(width, height, COLORS.GRID);

    // Future gameplay entities will render here when state.status === GAME_STATES.PLAYING
    void state;
  }

  #drawBackgroundGrid(width, height, color) {
    const { ctx } = this;
    const step = 40;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let x = step; x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = step; y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }

    ctx.stroke();
  }
}
