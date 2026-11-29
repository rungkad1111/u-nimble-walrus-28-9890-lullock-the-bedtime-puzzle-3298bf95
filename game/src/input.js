// Keyboard and pointer input. Held keys and a slow drag both turn the wheel; one-shot
// presses (begin, pause, sound, again) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice. Nothing here is
// fast: the wheel's own speed cap lives in config.js and clamps every input.
import { MAX_TURN_DEG_PER_SEC } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SOUND = 4;
export const ACTION_AGAIN = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SOUND = new Set(['KeyM']);
const AGAIN = new Set(['KeyR']);

export function createInput(target) {
  let left = false;
  let right = false;
  let actions = 0;
  // The drag's turning speed, in degrees per second; it eases back to zero when the
  // pointer lifts, so the wheel never stops dead.
  let dragTurn = 0;
  let dragging = false;
  let lastX = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (SOUND.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SOUND;
    } else if (AGAIN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_AGAIN;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragging = false;
    dragTurn = 0;
  });

  target.addEventListener('pointerdown', (event) => {
    dragging = true;
    lastX = event.clientX;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    // A slow drag: a full screen-width of drag is one gentle turn.
    const dx = event.clientX - lastX;
    lastX = event.clientX;
    dragTurn = Math.max(
      -MAX_TURN_DEG_PER_SEC,
      Math.min(MAX_TURN_DEG_PER_SEC, dragTurn + dx * 0.12),
    );
  });
  const endDrag = () => {
    dragging = false;
  };
  target.addEventListener('pointerup', endDrag);
  target.addEventListener('pointercancel', endDrag);

  return {
    /** The player's turning speed this frame, in degrees per second. */
    turn() {
      const keys = (right ? 1 : 0) - (left ? 1 : 0);
      if (keys !== 0) return keys * MAX_TURN_DEG_PER_SEC;
      // The drag eases away over about a second after the pointer lifts.
      dragTurn *= 0.94;
      if (Math.abs(dragTurn) < 0.05) dragTurn = 0;
      return dragTurn;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
