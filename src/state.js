import { getLevelConfig, LEVEL_CONFIGS } from './levels.js';

export const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  VICTORY: 'VICTORY',
  GAME_OVER: 'GAME_OVER',
};

export const TOTAL_LEVELS = LEVEL_CONFIGS.length;

export function createInitialState() {
  return {
    status: GAME_STATES.MENU,
    score: 0,
    level: 1,
    selectedLevel: 1,
    unlockedLevel: 1,
    completedLevels: [],
    lives: 3,
    spoolCapacity: 100,
    spoolRemaining: 100,
    elapsedTime: 0,
    deltaTime: 0,
    settings: {
      soundEnabled: true,
      particlesEnabled: true,
    },
  };
}

export function resetPlayState(state) {
  const levelConfig = getLevelConfig(state.selectedLevel || 1);
  state.status = GAME_STATES.PLAYING;
  state.score = 0;
  state.level = levelConfig.id;
  state.lives = 3;
  state.spoolCapacity = levelConfig.spoolCapacity;
  state.spoolRemaining = levelConfig.spoolCapacity;
  state.elapsedTime = 0;
  state.deltaTime = 0;
}

export function markLevelCompleted(state, level) {
  if (!state.completedLevels.includes(level)) {
    state.completedLevels.push(level);
  }
  if (level >= state.unlockedLevel && level < TOTAL_LEVELS) {
    state.unlockedLevel = level + 1;
  }
}
