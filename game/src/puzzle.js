// The puzzle itself, with no drawing and no browser in it: one slow moon wheel, eight
// dream petals, the dwell that settles them, the dimming and quieting that follow each
// settle, and the breathing cue that closes the session. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react (a bell, a word) without
// the puzzle knowing about screens or sound. There is no score, no timer and no fail
// state anywhere in here — a session can only end by finishing, never by losing.
import {
  ALIGN_TOLERANCE_DEG,
  BREATH,
  DRIFT_DEG_PER_SEC,
  DWELL_SECONDS,
  MARKER_ANGLE_DEG,
  MAX_TURN_DEG_PER_SEC,
  PETALS,
  PETAL_COUNT,
  audioLevelFor,
  dimFor,
} from './config.js';

export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_DONE = 'done';

export const EVENT_SETTLE = 1;
export const EVENT_BREATH_START = 2;
export const EVENT_DONE = 4;

/** Wrap an angle in degrees to (-180, 180]. */
export function wrapAngle(deg) {
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a <= -180) a += 360;
  return a;
}

export function createWorld(random) {
  const petals = PETALS.map((petal, index) => ({
    name: petal.name,
    tint: petal.tint,
    glow: petal.glow,
    // Each petal's home angle on the wheel: evenly spaced, with a small seeded offset
    // so no two sessions line the petals up in exactly the same places.
    offset: index * (360 / PETAL_COUNT) + (random() - 0.5) * 16,
    settled: false,
    settleFlash: 0,
  }));
  const stars = [];
  for (let index = 0; index < 90; index += 1) {
    stars.push({
      x: random(),
      y: random() * 0.62,
      radius: 0.6 + random() * 1.5,
      twinkle: random() * Math.PI * 2,
    });
  }

  const state = {
    petals,
    stars,
    angle: 0,
    settledCount: 0,
    dwell: 0,
    dim: 1,
    audioLevel: 1,
    phase: PHASE_PLAY,
    breathTime: 0,
    breathCycle: 0,
    elapsed: 0,
  };

  function reset() {
    for (const petal of petals) {
      petal.settled = false;
      petal.settleFlash = 0;
    }
    state.angle = 0;
    state.settledCount = 0;
    state.dwell = 0;
    state.dim = 1;
    state.audioLevel = 1;
    state.phase = PHASE_PLAY;
    state.breathTime = 0;
    state.breathCycle = 0;
    state.elapsed = 0;
  }

  /** The petal the crescent is waiting for next, or null when all eight are settled. */
  function waitingPetal() {
    for (const petal of petals) if (!petal.settled) return petal;
    return null;
  }

  /** The waiting petal's angle in the world, in degrees (0 = east, -90 = top). */
  function waitingAngle() {
    const petal = waitingPetal();
    if (petal === null) return null;
    return wrapAngle(state.angle + petal.offset);
  }

  /** How far, in degrees, the waiting petal still sits from the crescent marker. */
  function distanceToMarker() {
    const angle = waitingAngle();
    if (angle === null) return null;
    return wrapAngle(MARKER_ANGLE_DEG - angle);
  }

  /** 0..1 through the current breath: 0 at the start of the inhale, 1 at the end of the exhale. */
  function breathProgress() {
    const cycle = BREATH.inSeconds + BREATH.outSeconds;
    return (state.breathTime % cycle) / cycle;
  }

  /** True while the current breath is an inhale, false while it is an exhale. */
  function breathingIn() {
    const cycle = BREATH.inSeconds + BREATH.outSeconds;
    return (state.breathTime % cycle) < BREATH.inSeconds;
  }

  /**
   * One fixed step. `turn` is the player's turning speed in degrees per second
   * (negative = counter-clockwise), clamped to the gentle maximum; the wheel also
   * drifts on its own, so the piece is always turning slowly even untouched.
   */
  function step(dt, turn) {
    let events = 0;
    state.elapsed += dt;
    for (const petal of petals) {
      if (petal.settleFlash > 0) petal.settleFlash = Math.max(0, petal.settleFlash - dt);
    }

    if (state.phase === PHASE_BREATH) {
      state.breathTime += dt;
      const cycle = BREATH.inSeconds + BREATH.outSeconds;
      state.breathCycle = Math.min(BREATH.cycles, Math.floor(state.breathTime / cycle) + 1);
      if (state.breathTime >= BREATH.cycles * cycle) {
        state.phase = PHASE_DONE;
        events |= EVENT_DONE;
      }
      return events;
    }
    if (state.phase === PHASE_DONE) return events;

    const clamped = Math.max(-MAX_TURN_DEG_PER_SEC, Math.min(MAX_TURN_DEG_PER_SEC, turn || 0));
    state.angle = wrapAngle(state.angle + (DRIFT_DEG_PER_SEC + clamped) * dt);

    const distance = distanceToMarker();
    if (distance !== null && Math.abs(distance) <= ALIGN_TOLERANCE_DEG) {
      state.dwell += dt;
      if (state.dwell >= DWELL_SECONDS) {
        const petal = waitingPetal();
        petal.settled = true;
        petal.settleFlash = 1.2;
        state.settledCount += 1;
        state.dwell = 0;
        state.dim = dimFor(state.settledCount);
        state.audioLevel = audioLevelFor(state.settledCount);
        events |= EVENT_SETTLE;
        if (state.settledCount >= PETAL_COUNT) {
          state.phase = PHASE_BREATH;
          state.breathTime = 0;
          state.breathCycle = 1;
          events |= EVENT_BREATH_START;
        }
      }
    } else {
      state.dwell = 0;
    }
    return events;
  }

  reset();
  return { state, reset, step, waitingPetal, waitingAngle, distanceToMarker, breathProgress, breathingIn };
}
