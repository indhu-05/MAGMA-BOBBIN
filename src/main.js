import { GameLoop } from './gameLoop.js';
import { Renderer } from './renderer.js';
import { createInitialState, GAME_STATES, resetPlayState } from './state.js';

const canvas = document.getElementById('game-canvas');
const state = createInitialState();
const renderer = new Renderer(canvas);

// UI Elements
const hudBar = document.getElementById('hud-bar');
const hudScore = document.getElementById('hud-score');
const hudLevel = document.getElementById('hud-level');
const hudLives = document.getElementById('hud-lives');
const finalScore = document.getElementById('final-score');
const finalLevel = document.getElementById('final-level');

const menuScreen = document.getElementById('menu-screen');
const levelsScreen = document.getElementById('levels-screen');
const instructionsScreen = document.getElementById('instructions-screen');
const settingsScreen = document.getElementById('settings-screen');
const pauseScreen = document.getElementById('pause-screen');
const gameoverScreen = document.getElementById('gameover-screen');

let activeMenuPanel = 'menu';

function syncUI() {
  hudScore.textContent = state.score;
  hudLevel.textContent = state.level;
  hudLives.textContent = state.lives;
  finalScore.textContent = state.score;
  finalLevel.textContent = state.level;

  const isMenu = state.status === GAME_STATES.MENU;
  const isPlaying = state.status === GAME_STATES.PLAYING;
  const isPaused = state.status === GAME_STATES.PAUSED;

  hudBar.classList.toggle('hidden', !isPlaying && !isPaused);
  menuScreen.classList.toggle('hidden', !isMenu || activeMenuPanel !== 'menu');
  levelsScreen.classList.toggle('hidden', !isMenu || activeMenuPanel !== 'levels');
  instructionsScreen.classList.toggle('hidden', !isMenu || activeMenuPanel !== 'instructions');
  settingsScreen.classList.toggle('hidden', !isMenu || activeMenuPanel !== 'settings');
  pauseScreen.classList.toggle('hidden', !isPaused);
  gameoverScreen.classList.toggle('hidden', state.status !== GAME_STATES.GAME_OVER);
}

function startGame() {
  activeMenuPanel = 'menu';
  resetPlayState(state);
  syncUI();
}

function togglePause() {
  if (state.status === GAME_STATES.PLAYING) {
    state.status = GAME_STATES.PAUSED;
  } else if (state.status === GAME_STATES.PAUSED) {
    state.status = GAME_STATES.PLAYING;
  }
  syncUI();
}

function goToMenu(panel = 'menu') {
  state.status = GAME_STATES.MENU;
  activeMenuPanel = panel;
  syncUI();
}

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
    if (
      (state.status === GAME_STATES.MENU && activeMenuPanel === 'menu') ||
      state.status === GAME_STATES.GAME_OVER
    ) {
      event.preventDefault();
      startGame();
    }
  } else if (event.code === 'KeyP' || event.code === 'Escape') {
    if (state.status === GAME_STATES.MENU && activeMenuPanel !== 'menu') {
      goToMenu('menu');
    } else {
      togglePause();
    }
  }
}

// Menu & Sub-panel buttons
document.getElementById('btn-start').addEventListener('click', startGame);
document.getElementById('btn-levels').addEventListener('click', () => goToMenu('levels'));
document.getElementById('btn-instructions').addEventListener('click', () => goToMenu('instructions'));
document.getElementById('btn-settings').addEventListener('click', () => goToMenu('settings'));

document.getElementById('btn-play-selected').addEventListener('click', startGame);
document.getElementById('btn-back-levels').addEventListener('click', () => goToMenu('menu'));
document.getElementById('btn-back-instructions').addEventListener('click', () => goToMenu('menu'));
document.getElementById('btn-back-settings').addEventListener('click', () => goToMenu('menu'));

// Level selection cards
document.querySelectorAll('.level-card').forEach((card) => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.level-card').forEach((c) => c.classList.remove('selected'));
    card.classList.add('selected');
    state.selectedLevel = Number(card.dataset.level) || 1;
  });
});

// Settings toggles
document.getElementById('setting-sound').addEventListener('change', (e) => {
  state.settings.soundEnabled = e.target.checked;
});
document.getElementById('setting-particles').addEventListener('change', (e) => {
  state.settings.particlesEnabled = e.target.checked;
});

// Pause & Game Over buttons
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-restart-pause').addEventListener('click', startGame);
document.getElementById('btn-menu-pause').addEventListener('click', () => goToMenu('menu'));
document.getElementById('btn-restart').addEventListener('click', startGame);
document.getElementById('btn-menu-gameover').addEventListener('click', () => goToMenu('menu'));
window.addEventListener('keydown', handleKeyDown);

syncUI();
const gameLoop = new GameLoop({ update, render });
gameLoop.start();
