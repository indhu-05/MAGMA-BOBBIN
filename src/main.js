import { AudioManager } from './audio.js';
import { createDefaultBobbins } from './bobbin.js';
import { CollisionSystem } from './collision.js';
import { FogSystem } from './fog.js';
import { GameLoop } from './gameLoop.js';
import { InputController } from './input.js';
import { LEVEL_CONFIGS } from './levels.js';
import { ParticleSystem } from './particles.js';
import { Renderer } from './renderer.js';
import { createInitialState, GAME_STATES, markLevelCompleted, resetPlayState, TOTAL_LEVELS } from './state.js';
import { ThreadSystem } from './thread.js';
import { LavaVentSystem } from './vents.js';

const canvas = document.getElementById('game-canvas');
const state = createInitialState();
const renderer = new Renderer(canvas);
const input = new InputController(canvas);
const threadSystem = new ThreadSystem();
const fogSystem = new FogSystem();
const ventSystem = new LavaVentSystem();
const collisionSystem = new CollisionSystem();
const particleSystem = new ParticleSystem();
const audio = new AudioManager();
let bobbins = createDefaultBobbins();

// UI Elements
const hudBar = document.getElementById('hud-bar');
const hudScore = document.getElementById('hud-score');
const hudLevel = document.getElementById('hud-level');
const hudProgress = document.getElementById('hud-progress');
const hudTimer = document.getElementById('hud-timer');
const hudLives = document.getElementById('hud-lives');
const hudSpoolBar = document.getElementById('hud-spool-bar');
const hudSpoolText = document.getElementById('hud-spool-text');
const finalScore = document.getElementById('final-score');
const finalPatterns = document.getElementById('final-patterns');
const victoryScore = document.getElementById('victory-score');
const victoryPatterns = document.getElementById('victory-patterns');
const btnNextLevel = document.getElementById('btn-next-level');

const menuScreen = document.getElementById('menu-screen');
const levelsScreen = document.getElementById('levels-screen');
const instructionsScreen = document.getElementById('instructions-screen');
const settingsScreen = document.getElementById('settings-screen');
const pauseScreen = document.getElementById('pause-screen');
const victoryScreen = document.getElementById('victory-screen');
const gameoverScreen = document.getElementById('gameover-screen');

const levelGrid = document.getElementById('level-grid');
let activeMenuPanel = 'menu';

function renderLevelCards() {
  levelGrid.innerHTML = '';
  for (const lvl of LEVEL_CONFIGS) {
    const isCompleted = state.completedLevels.includes(lvl.id);
    const isUnlocked = lvl.id <= state.unlockedLevel;
    const isSelected = lvl.id === state.selectedLevel;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'level-card';
    if (!isUnlocked) card.classList.add('locked');
    if (isCompleted) card.classList.add('completed');
    if (isSelected && isUnlocked) card.classList.add('selected');
    card.disabled = !isUnlocked;

    const statusText = isCompleted ? 'COMPLETED' : isUnlocked ? 'UNLOCKED' : 'LOCKED';
    const statusClass = isCompleted
      ? 'level-status--completed'
      : isUnlocked
      ? 'level-status--unlocked'
      : 'level-status--locked';

    card.innerHTML = `
      <span class="level-icon">${isUnlocked ? lvl.icon : '🔒'}</span>
      <span class="level-badge">DEPTH ${lvl.id}</span>
      <span class="level-name">${lvl.name}</span>
      <span class="level-status ${statusClass}">${statusText}</span>
    `;

    if (isUnlocked) {
      card.addEventListener('click', () => {
        state.selectedLevel = lvl.id;
        renderLevelCards();
      });
    }

    levelGrid.appendChild(card);
  }
}

function formatTime(seconds) {
  const total = Math.floor(seconds);
  const mins = String(Math.floor(total / 60)).padStart(2, '0');
  const secs = String(total % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function syncUI() {
  hudScore.textContent = state.score;
  hudLevel.textContent = state.level;
  hudLives.textContent = state.lives;
  hudTimer.textContent = formatTime(state.elapsedTime);

  const totalSteps = Math.max(1, threadSystem.currentPattern.length - 1);
  const completedSteps = Math.max(0, threadSystem.nodes.length - 1);
  hudProgress.textContent = `${completedSteps} / ${totalSteps}`;

  finalScore.textContent = state.score;
  finalPatterns.textContent = threadSystem.completedPatterns;
  victoryScore.textContent = state.score;
  victoryPatterns.textContent = threadSystem.completedPatterns;
  btnNextLevel.classList.toggle('hidden', state.level >= TOTAL_LEVELS);

  const spoolPct = Math.max(0, Math.round((state.spoolRemaining / state.spoolCapacity) * 100));
  hudSpoolBar.style.width = `${spoolPct}%`;
  hudSpoolBar.classList.toggle('low', spoolPct <= 25);
  hudSpoolText.textContent = `${spoolPct}%`;

  const isMenu = state.status === GAME_STATES.MENU;
  const isPlaying = state.status === GAME_STATES.PLAYING;
  const isPaused = state.status === GAME_STATES.PAUSED;

  hudBar.classList.toggle('hidden', !isPlaying && !isPaused);
  menuScreen.classList.toggle('hidden', !isMenu || activeMenuPanel !== 'menu');
  levelsScreen.classList.toggle('hidden', !isMenu || activeMenuPanel !== 'levels');
  if (isMenu && activeMenuPanel === 'levels') {
    renderLevelCards();
  }
  instructionsScreen.classList.toggle('hidden', !isMenu || activeMenuPanel !== 'instructions');
  settingsScreen.classList.toggle('hidden', !isMenu || activeMenuPanel !== 'settings');
  pauseScreen.classList.toggle('hidden', !isPaused);
  victoryScreen.classList.toggle('hidden', state.status !== GAME_STATES.VICTORY);
  gameoverScreen.classList.toggle('hidden', state.status !== GAME_STATES.GAME_OVER);
}

function startGame() {
  audio.startMusic();
  audio.playClick();
  activeMenuPanel = 'menu';
  resetPlayState(state);
  bobbins = createDefaultBobbins();
  threadSystem.reset(state.level);
  fogSystem.reset(state.level);
  ventSystem.reset(state.level);
  collisionSystem.reset();
  particleSystem.reset(state.settings.particlesEnabled);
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

function updateBobbinInteractions() {
  let hoveredAny = false;

  for (let i = bobbins.length - 1; i >= 0; i--) {
    const bobbin = bobbins[i];
    const hit = bobbin.containsPoint(input.x, input.y);
    bobbin.isHovered = !hoveredAny && hit;
    if (bobbin.isHovered) hoveredAny = true;
  }

  if (input.justPressed) {
    let selectedBobbin = null;
    for (let i = bobbins.length - 1; i >= 0; i--) {
      if (bobbins[i].containsPoint(input.x, input.y)) {
        selectedBobbin = bobbins[i];
        break;
      }
    }

    for (const bobbin of bobbins) {
      bobbin.isSelected = bobbin === selectedBobbin;
      bobbin.isDragging = false;
    }

    if (selectedBobbin && state.spoolRemaining > 0) {
      const idx = bobbins.indexOf(selectedBobbin);
      threadSystem.startWinding(selectedBobbin, idx, input.x, input.y);
    }
  }

  if (input.isDown) {
    if (threadSystem.isWinding) {
      particleSystem.emitTrailSpark(input.x, input.y);
      if (collisionSystem.isOutOfBounds(input.x, input.y)) {
        collisionSystem.triggerImpact(input.x, input.y, '#ff5a1f');
        particleSystem.emitBurst(input.x, input.y, '#ff5a1f', 10);
        threadSystem.stopWinding();
      } else {
        const ventHit = collisionSystem.checkVentCollisions(input.x, input.y, threadSystem, ventSystem);
        if (ventHit.hit) {
          audio.playFail();
          particleSystem.emitBurst(ventHit.x, ventHit.y, '#ff4444', 16);
          threadSystem.stopWinding();
          state.lives = Math.max(0, state.lives - 1);
          if (state.lives === 0) {
            state.status = GAME_STATES.GAME_OVER;
          }
          syncUI();
        }
      }
    }

    const result = threadSystem.updateWinding(input.x, input.y, bobbins);
    if (result.points > 0) {
      collisionSystem.triggerImpact(input.x, input.y, '#ffd882');
      particleSystem.emitBurst(input.x, input.y, '#ffd882', result.patternCompleted ? 24 : 12);
      state.score += result.points;
      state.spoolRemaining = Math.max(0, state.spoolRemaining - 15);
      if (result.patternCompleted) {
        audio.playVictory();
        state.spoolRemaining = Math.min(state.spoolCapacity, state.spoolRemaining + 25);
        markLevelCompleted(state, state.level);
        threadSystem.stopWinding();
        state.status = GAME_STATES.VICTORY;
      } else {
        audio.playWind();
      }
      if (state.spoolRemaining <= 0) {
        audio.playFail();
        threadSystem.stopWinding();
        state.status = GAME_STATES.GAME_OVER;
      }
      syncUI();
    }
    if (result.wrongMove) {
      audio.playFail();
      collisionSystem.triggerImpact(input.x, input.y, '#ff4444');
      state.lives = Math.max(0, state.lives - 1);
      state.spoolRemaining = Math.max(0, state.spoolRemaining - 10);
      if (state.lives === 0 || state.spoolRemaining <= 0) {
        state.status = GAME_STATES.GAME_OVER;
      }
      syncUI();
    }
  }

  if (input.justReleased) {
    threadSystem.stopWinding();
    for (const bobbin of bobbins) {
      bobbin.isDragging = false;
    }
  }

  canvas.style.cursor = hoveredAny || bobbins.some((b) => b.isDragging) ? 'pointer' : 'default';
}

function update(dt) {
  state.deltaTime = dt;

  if (state.status === GAME_STATES.PLAYING) {
    state.elapsedTime += dt;
    hudTimer.textContent = formatTime(state.elapsedTime);
    updateBobbinInteractions();
    threadSystem.update(dt);
    fogSystem.update(dt, state.level);
    ventSystem.update(dt, state.level);
    collisionSystem.update(dt);
    particleSystem.update(dt);
    for (const bobbin of bobbins) {
      bobbin.update(dt);
    }
  }

  input.endFrame();
}

function render() {
  renderer.render(state, bobbins, threadSystem, fogSystem, ventSystem, collisionSystem, particleSystem);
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

// Settings toggles & volume sliders
document.getElementById('setting-sound').addEventListener('change', (e) => {
  state.settings.soundEnabled = e.target.checked;
  audio.setSfxEnabled(state.settings.soundEnabled);
  audio.playClick();
});
document.getElementById('setting-sfx-volume').addEventListener('input', (e) => {
  audio.setSfxVolume(Number(e.target.value) / 100);
});
document.getElementById('setting-music-volume').addEventListener('input', (e) => {
  audio.setMusicVolume(Number(e.target.value) / 100);
});
document.getElementById('setting-particles').addEventListener('change', (e) => {
  state.settings.particlesEnabled = e.target.checked;
  particleSystem.setEnabled(state.settings.particlesEnabled);
  audio.playClick();
});

// Pause, Victory & Game Over buttons
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-restart-pause').addEventListener('click', startGame);
document.getElementById('btn-menu-pause').addEventListener('click', () => goToMenu('menu'));
document.getElementById('btn-next-level').addEventListener('click', () => {
  state.selectedLevel = Math.min(TOTAL_LEVELS, state.level + 1);
  startGame();
});
document.getElementById('btn-replay-victory').addEventListener('click', startGame);
document.getElementById('btn-levels-victory').addEventListener('click', () => goToMenu('levels'));
document.getElementById('btn-restart').addEventListener('click', startGame);
document.getElementById('btn-levels-gameover').addEventListener('click', () => goToMenu('levels'));
document.getElementById('btn-menu-gameover').addEventListener('click', () => goToMenu('menu'));
window.addEventListener('keydown', handleKeyDown);

syncUI();
const gameLoop = new GameLoop({ update, render });
gameLoop.start();
