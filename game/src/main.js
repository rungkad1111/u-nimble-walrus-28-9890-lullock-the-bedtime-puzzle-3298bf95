// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves between four screens: title, play, breathing and done.
// Sound starts on the first gesture, and every settle rings one soft bell.
//
// ?seed=N fixes the petal pattern. ?shot=opening|mid|late|breath (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BREATH_START,
  EVENT_DONE,
  EVENT_SETTLE,
  PHASE_BREATH,
  PHASE_DONE,
  PHASE_PLAY,
  createWorld,
} from './puzzle.js';
import {
  ACTION_AGAIN,
  ACTION_CONFIRM,
  ACTION_PAUSE,
  ACTION_SOUND,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_BREATH,
  SCREEN_DONE,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const hasDom = typeof document !== 'undefined' && typeof window !== 'undefined';
const params = hasDom
  ? new URLSearchParams(window.location.search)
  : new URLSearchParams('');
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = hasDom ? document.getElementById('game') : null;
const status = hasDom ? document.getElementById('status') : null;
const world = createWorld(createRandom(seed));
const renderer = hasDom ? createRenderer(canvas) : null;
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  audio.setLevel(world.state.audioLevel);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    audio.ensure();
    audio.setLevel(world.state.audioLevel);
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing Lullock. Bring each petal up to the crescent, slowly.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_SOUND) {
      audio.ensure();
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_AGAIN && (screen === SCREEN_DONE || screen === SCREEN_TITLE)) {
      startSession();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) {
      startSession();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_TITLE;
      announce('Paused. Press Space or click to go on.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // The title screen's backdrop: the wheel drifts, nothing settles.
      world.step(STEP, 0);
      return;
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_BREATH) {
      const events = world.step(STEP, screen === SCREEN_PLAY ? input.turn() : 0);
      if (events & EVENT_SETTLE) {
        audio.bell(world.state.settledCount - 1);
        announce(
          `Petal ${world.state.settledCount} of 8 is sleeping. The room dims a little more.`,
        );
      }
      if (events & EVENT_BREATH_START) {
        screen = SCREEN_BREATH;
        announce('All eight petals are sleeping. Breathe in for four, out for six.');
      }
      if (events & EVENT_DONE) {
        screen = SCREEN_DONE;
        announce('Sleep well. Lullock is done.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_BREATH)) {
      step();
      accumulator -= STEP;
    }
    if (screen !== SCREEN_TITLE && screen !== SCREEN_PLAY && screen !== SCREEN_BREATH) accumulator = 0;
    renderer.draw(world, screen);
  }

  // Leaving the tab rests the session rather than letting the wheel turn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_TITLE;
      announce('Paused. Press Space or click to go on.');
    }
  });

  announce('Lullock. Press Space or click to begin, when ready.');
  requestAnimationFrame(frame);
}

if (hasDom) {
  if (shot) runShot(shot);
  else runGame();
}
