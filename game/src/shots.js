// The screenshot scenes behind ?shot=opening|mid|late|breath. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (turn the wheel the short way toward the crescent, gently, until the petal
// settles), so the frame is what a short session really looks like and the same seed
// always gives the same frame.
import { EVENT_SETTLE, PHASE_BREATH } from './puzzle.js';
import { STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Turn the wheel the short way toward the crescent, at half the gentle maximum. */
function autopilot(world) {
  const distance = world.distanceToMarker();
  if (distance === null) return 0;
  if (Math.abs(distance) < 1) return 0;
  return distance > 0 ? 10 : -10;
}

/** Run the sim until `settled` petals are sleeping, or the step budget runs out. */
function settleCount(world, settled) {
  const budget = Math.floor(240 / STEP);
  for (let index = 0; index < budget; index += 1) {
    if (world.state.settledCount >= settled) return;
    world.step(STEP, autopilot(world));
  }
}

/**
 * Set `world` to the named scene (opening, mid, late or breath; any other name is
 * opening) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'mid') {
    settleCount(world, 4);
    // Let the wheel drift a little after the fourth settle, so the frame is mid-turn.
    for (let index = 0; index < 90; index += 1) world.step(STEP, 0);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'late') {
    settleCount(world, 7);
    for (let index = 0; index < 90; index += 1) world.step(STEP, 0);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    settleCount(world, 8);
    // Into the second breath, mid-inhale, so the circle is large and the words read.
    const target = 10 + 2;
    const budget = Math.floor(60 / STEP);
    for (let index = 0; index < budget; index += 1) {
      if (world.state.phase === PHASE_BREATH && world.state.breathTime >= target) break;
      world.step(STEP, 0);
    }
    return { screen: SCREEN_BREATH };
  }
  // Opening: the title screen, after a few seconds of the wheel drifting on its own.
  for (let index = 0; index < 300; index += 1) world.step(STEP, 0);
  return { screen: SCREEN_TITLE };
}
