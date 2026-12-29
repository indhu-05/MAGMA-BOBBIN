import { GameLoop } from './gameLoop.js';
import { Renderer } from './renderer.js';
import { createInitialState, GAME_STATES, resetPlayState } from './state.js';

const canvas = document.getElementById('game-canvas');
const state = createInitialState();
const renderer = new Renderer(canvas);

function update(dt) {
  state.deltaTime = dt;

  if (state.status === GAME_STATES.PLAYING) {
    state.elapsedTime += dt;
  }
}

function render() {
  renderer.render(state);
}

function handleKeyDown(event) {
  if (event.code === 'Enter' || event.code === 'Space') {
    if (state.status === GAME_STATES.MENU || state.status === GAME_STATES.GAME_OVER) {
      event.preventDefault();
      resetPlayState(state);
    }
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (state.status === GAME_STATES.PLAYING) {
      state.status = GAME_STATES.PAUSED;
    } else if (state.status === GAME_STATES.PAUSED) {
      state.status = GAME_STATES.PLAYING;
    }
  }
}

window.addEventListener('keydown', handleKeyDown);

const gameLoop = new GameLoop({ update, render });
gameLoop.start();
