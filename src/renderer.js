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
  }

  render(state) {
    const { ctx } = this;
    const { CANVAS_WIDTH: width, CANVAS_HEIGHT: height, COLORS } = CONFIG;

    // Clear screen
    ctx.fillStyle = COLORS.BACKGROUND;
    ctx.fillRect(0, 0, width, height);

    this.#drawBackgroundGrid(width, height, COLORS.GRID);

    if (state.status === GAME_STATES.MENU) {
      this.#drawCenteredOverlay(
        CONFIG.TITLE,
        'Press ENTER or SPACE to Start',
        COLORS
      );
    } else if (state.status === GAME_STATES.PLAYING) {
      this.#drawHUD(state, width, COLORS);
    } else if (state.status === GAME_STATES.PAUSED) {
      this.#drawHUD(state, width, COLORS);
      this.#drawCenteredOverlay('PAUSED', 'Press P to Resume', COLORS);
    } else if (state.status === GAME_STATES.GAME_OVER) {
      this.#drawHUD(state, width, COLORS);
      this.#drawCenteredOverlay(
        'GAME OVER',
        `Final Score: ${state.score}  |  Press ENTER to Restart`,
        COLORS
      );
    }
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

  #drawHUD(state, width, COLORS) {
    const { ctx } = this;
    ctx.fillStyle = COLORS.TEXT_PRIMARY;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.textBaseline = 'top';

    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${state.score}`, 20, 16);

    ctx.textAlign = 'center';
    ctx.fillText(`LEVEL ${state.level}`, width / 2, 16);

    ctx.textAlign = 'right';
    ctx.fillText(`LIVES: ${state.lives}`, width - 20, 16);
  }

  #drawCenteredOverlay(title, subtitle, COLORS) {
    const { ctx } = this;
    const cx = CONFIG.CANVAS_WIDTH / 2;
    const cy = CONFIG.CANVAS_HEIGHT / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = COLORS.ACCENT;
    ctx.font = '800 48px system-ui, sans-serif';
    ctx.fillText(title, cx, cy - 20);

    ctx.fillStyle = COLORS.TEXT_MUTED;
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText(subtitle, cx, cy + 32);
  }
}
