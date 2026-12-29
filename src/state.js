export const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAME_OVER: 'GAME_OVER',
};

export function createInitialState() {
  return {
    status: GAME_STATES.MENU,
    score: 0,
    level: 1,
    lives: 3,
    elapsedTime: 0,
    deltaTime: 0,
  };
}

export function resetPlayState(state) {
  state.status = GAME_STATES.PLAYING;
  state.score = 0;
  state.level = 1;
  state.lives = 3;
  state.elapsedTime = 0;
  state.deltaTime = 0;
}
