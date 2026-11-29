// Every tuning number, colour and name in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. Nothing here is a score or a timer: there is no score, no timer and no
// fail state in Lullock, by design.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many dream petals make one session. */
export const PETAL_COUNT = 8;

/** The wheel's own gentle drift, degrees per second — the piece always turns slowly. */
export const DRIFT_DEG_PER_SEC = 2;

/** The fastest the player may turn the wheel, degrees per second. Gentle by design. */
export const MAX_TURN_DEG_PER_SEC = 20;

/** How close (degrees) the waiting petal must sit to the crescent marker to settle. */
export const ALIGN_TOLERANCE_DEG = 5;

/** Seconds the petal must be held inside the tolerance before it settles. */
export const DWELL_SECONDS = 0.6;

/** The crescent marker sits at the top of the wheel: -90 degrees in canvas angle. */
export const MARKER_ANGLE_DEG = -90;

/** Breathing cue: seconds to breathe in, seconds to breathe out, cycles per session. */
export const BREATH = { inSeconds: 4, outSeconds: 6, cycles: 4 };

/** Brightness at the start and at the end of the session (1 = full light). */
export const DIM = { start: 1.0, end: 0.35 };

/** Sound level at the start and at the end of the session (1 = full volume). */
export const QUIET = { start: 1.0, end: 0.25 };

/** The eight dream petals, in the order the crescent waits for them. */
export const PETALS = [
  { name: 'Quiet', tint: '#f2c9d8', glow: '#f7dce8' },
  { name: 'Rain', tint: '#a8c8e8', glow: '#cfe2f5' },
  { name: 'Ember', tint: '#f2c49b', glow: '#f8dcc0' },
  { name: 'Moss', tint: '#a8d8b0', glow: '#cdeeda' },
  { name: 'Dusk', tint: '#c3b2e8', glow: '#ddd2f5' },
  { name: 'Honey', tint: '#f2dd9b', glow: '#f8eac0' },
  { name: 'Pearl', tint: '#e8e8ec', glow: '#f5f5f8' },
  { name: 'Lilac', tint: '#d8a8d8', glow: '#eecfe8' },
];

/** The soft pentatonic scale the settle bells play (Hz): C5 D5 E5 G5 A5 C6 D6 E6. */
export const BELL_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

/** The drone's two low voices (Hz): a fifth apart, barely there. */
export const DRONE_FREQUENCIES = [110.0, 164.81];

export const PALETTE = {
  skyTop: [35, 42, 74],
  skyBottom: [16, 20, 44],
  endTop: [13, 16, 38],
  endBottom: [5, 7, 20],
  wheel: '#3a3450',
  wheelRim: '#6b5f7e',
  moon: '#f5ead0',
  moonGlow: '#f7efdb',
  settledGold: '#f2d98c',
  text: '#f2ecdd',
  muted: '#b8b2c8',
  marker: '#f2d98c',
  breathRing: '#d8cfe8',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** How bright the scene is with `settled` petals settled (1 = full light). */
export function dimFor(settled) {
  const t = Math.min(1, Math.max(0, settled / PETAL_COUNT));
  return DIM.start + (DIM.end - DIM.start) * t;
}

/** How loud the sound is with `settled` petals settled (1 = full volume). */
export function audioLevelFor(settled) {
  const t = Math.min(1, Math.max(0, settled / PETAL_COUNT));
  return QUIET.start + (QUIET.end - QUIET.start) * t;
}
