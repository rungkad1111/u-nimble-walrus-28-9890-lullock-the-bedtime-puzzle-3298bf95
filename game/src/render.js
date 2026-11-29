// Everything the eye sees, and nothing the puzzle does: the night sky, the moon wheel,
// the dream petals, the crescent marker, the breathing circle and every word on screen.
// The scene is painted at full light and then a dark veil is laid over it, so the room
// visibly dims as petals settle while the words stay readable at every step.
import {
  BREATH,
  FIELD,
  FONT,
  FONT_UI,
  PALETTE,
  PETAL_COUNT,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

const WHEEL = { x: 640, y: 400, radius: 208, petalLength: 148, petalWidth: 62 };

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixRgb(a, b, t) {
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`;
}

function ease(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

function drawSky(ctx, dim) {
  const t = 1 - dim;
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, mixRgb(PALETTE.skyTop, PALETTE.endTop, t));
  gradient.addColorStop(1, mixRgb(PALETTE.skyBottom, PALETTE.endBottom, t));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawStars(ctx, state, time) {
  for (const star of state.stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * 0.35 + star.twinkle);
    ctx.globalAlpha = 0.75 * state.dim * twinkle;
    ctx.fillStyle = '#e8e4f2';
    ctx.beginPath();
    ctx.arc(star.x * FIELD.width, star.y * FIELD.height, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPetal(ctx, angleDeg, length, width, fill, glow, settled, flash) {
  const angle = (angleDeg * Math.PI) / 180;
  ctx.save();
  ctx.translate(WHEEL.x, WHEEL.y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(width * 0.7, -width * 0.9, length * 0.9, -width * 0.75, length, 0);
  ctx.bezierCurveTo(length * 0.9, width * 0.75, width * 0.7, width * 0.9, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.globalAlpha = settled ? 1 : 0.92;
  ctx.fill();
  if (settled) {
    ctx.globalAlpha = 0.35 + 0.35 * flash;
    ctx.strokeStyle = PALETTE.settledGold;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // The petal's own little star, set into its tip.
  ctx.globalAlpha = settled ? 0.95 : 0.55;
  ctx.fillStyle = settled ? '#fff6d8' : '#f5f0e0';
  const tipX = length * 0.68;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 9 : 3.5;
    const px = tipX + Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, phase, dim) {
  const cx = WHEEL.x;
  const cy = WHEEL.y;
  const radius = 62;
  ctx.save();
  ctx.globalAlpha = 0.22 + 0.5 * dim;
  ctx.fillStyle = PALETTE.moonGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // The moon fills from crescent to full as petals settle: its dark side is a disc
  // clipped inside the moon itself, so it never spills onto the wheel or the petals.
  // Two equal circles offset by d leave a visible sliver about d/2r wide: the offset
  // grows with the phase, from a thin crescent to a full moon.
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  const cover = radius * (0.7 + 1.3 * phase);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(52, 50, 78, 0.92)';
  ctx.beginPath();
  ctx.arc(cx + cover, cy - cover * 0.1, radius * 1.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(245, 234, 208, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawWheel(ctx, world) {
  const { state } = world;
  ctx.save();
  // The wheel itself.
  ctx.fillStyle = PALETTE.wheel;
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, WHEEL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.wheelRim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, WHEEL.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(WHEEL.x, WHEEL.y, WHEEL.radius - 14, 0, Math.PI * 2);
  ctx.stroke();
  // The petals ride the wheel, in the order the crescent waits for them.
  const waiting = world.waitingPetal();
  for (const petal of state.petals) {
    const isWaiting = waiting !== null && petal === waiting;
    drawPetal(
      ctx,
      state.angle + petal.offset,
      WHEEL.petalLength,
      WHEEL.petalWidth,
      petal.tint,
      petal.glow,
      petal.settled,
      petal.settleFlash,
    );
    if (isWaiting) {
      // A soft ring around the petal the crescent is waiting for.
      const angle = ((state.angle + petal.offset) * Math.PI) / 180;
      const px = WHEEL.x + Math.cos(angle) * WHEEL.petalLength * 0.68;
      const py = WHEEL.y + Math.sin(angle) * WHEEL.petalLength * 0.68;
      ctx.save();
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(state.elapsed * 1.2);
      ctx.strokeStyle = PALETTE.marker;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  drawMoon(ctx, state.settledCount / PETAL_COUNT, state.dim);
  ctx.restore();
}

function drawMarker(ctx, world) {
  const mx = WHEEL.x;
  const my = WHEEL.y - WHEEL.radius - 34;
  ctx.save();
  ctx.fillStyle = PALETTE.marker;
  ctx.beginPath();
  ctx.arc(mx, my, 13, Math.PI * 0.35, Math.PI * 1.65);
  ctx.arc(mx + 7, my - 2, 11, Math.PI * 1.5, Math.PI * 0.45, true);
  ctx.closePath();
  ctx.fill();
  // While the waiting petal is held on the marker, a ring fills around it — the dwell.
  const distance = world.distanceToMarker();
  if (distance !== null && Math.abs(distance) <= 5 && world.state.dwell > 0) {
    ctx.strokeStyle = PALETTE.marker;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mx, my, 24, -Math.PI / 2, -Math.PI / 2 + (world.state.dwell / 0.6) * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDimVeil(ctx, dim) {
  const veil = (1 - dim) * 0.72;
  if (veil <= 0) return;
  ctx.fillStyle = `rgba(4, 6, 16, ${veil.toFixed(3)})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

// A small gold star at the tip of every settled petal, painted after the dim veil so
// the settled petals stay legible even in the near-dark late session.
function drawSettledGlints(ctx, world) {
  for (const petal of world.state.petals) {
    if (!petal.settled) continue;
    const angle = ((world.state.angle + petal.offset) * Math.PI) / 180;
    const x = WHEEL.x + Math.cos(angle) * WHEEL.petalLength * 0.68;
    const y = WHEEL.y + Math.sin(angle) * WHEEL.petalLength * 0.68;
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = PALETTE.settledGold;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 11 : 4;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function text(ctx, message, x, y, size, font, color, align = 'center') {
  ctx.font = `${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(message, x, y);
}

function drawProgressDots(ctx, settled) {
  for (let i = 0; i < PETAL_COUNT; i += 1) {
    const x = 1080 + i * 22;
    ctx.beginPath();
    ctx.arc(x, 44, 6, 0, Math.PI * 2);
    if (i < settled) {
      ctx.fillStyle = PALETTE.settledGold;
      ctx.fill();
    } else {
      ctx.strokeStyle = PALETTE.muted;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

function drawPlayHud(ctx, world) {
  const { state } = world;
  const waiting = world.waitingPetal();
  text(ctx, 'Lullock', 64, 44, 30, FONT, PALETTE.text, 'left');
  if (waiting !== null) {
    text(
      ctx,
      `Petal of ${waiting.name} — petal ${state.settledCount + 1} of ${PETAL_COUNT}`,
      640,
      44,
      30,
      FONT,
      PALETTE.text,
    );
    text(ctx, 'bring it up to the crescent, and hold it there', 640, 78, 19, FONT_UI, PALETTE.muted);
  } else {
    text(ctx, 'all eight petals are sleeping', 640, 44, 30, FONT, PALETTE.text);
  }
  drawProgressDots(ctx, state.settledCount);
  const quietWord =
    state.settledCount === 0
      ? 'the room is bright, the bells are clear'
      : state.settledCount < PETAL_COUNT
        ? 'the room is dimming · the bells are getting softer'
        : 'the room is dark · the bells are almost silent';
  text(ctx, quietWord, 640, 682, 19, FONT_UI, PALETTE.muted);
  text(ctx, 'drag slowly, or ← → · M sound · P pause', 640, 648, 18, FONT_UI, PALETTE.muted);
}

function drawTitle(ctx, world) {
  drawSky(ctx, 1);
  drawStars(ctx, world.state, world.state.elapsed);
  drawWheel(ctx, world);
  // No crescent marker on the title screen: it would sit under the subtitle.
  drawDimVeil(ctx, 1);
  text(ctx, 'LULLOCK', 640, 118, 84, FONT, PALETTE.text);
  text(ctx, 'the bedtime puzzle that dims you to sleep', 640, 168, 26, FONT, PALETTE.text);
  text(
    ctx,
    'one slow puzzle · it dims · it quiets · it ends in breath',
    640, 208, 20, FONT_UI, PALETTE.muted,
  );
  text(ctx, 'drag slowly, or ← →  ·  begin when ready', 640, 648, 20, FONT_UI, PALETTE.text);
  text(ctx, 'no score · no timer · nothing to lose', 640, 682, 18, FONT_UI, PALETTE.muted);
}

function drawBreath(ctx, world) {
  const { state } = world;
  const cycle = BREATH.inSeconds + BREATH.outSeconds;
  const inCycle = state.breathTime % cycle;
  const breathingIn = inCycle < BREATH.inSeconds;
  const radius = breathingIn
    ? lerp(96, 212, ease(inCycle / BREATH.inSeconds))
    : lerp(212, 96, ease((inCycle - BREATH.inSeconds) / BREATH.outSeconds));
  drawSky(ctx, state.dim);
  drawStars(ctx, state, state.elapsed);
  // The full moon glows softly behind the breathing circle.
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = PALETTE.moonGlow;
  ctx.beginPath();
  ctx.arc(640, 360, 235, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = PALETTE.breathRing;
  ctx.beginPath();
  ctx.arc(640, 360, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = PALETTE.breathRing;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 360, radius, 0, Math.PI * 2);
  ctx.stroke();
  drawDimVeil(ctx, state.dim);
  text(ctx, breathingIn ? 'breathe in…' : '…breathe out', 640, 360, 56, FONT, PALETTE.text);
  text(
    ctx,
    `4 seconds in · 6 seconds out · breath ${state.breathCycle} of ${BREATH.cycles}`,
    640,
    120,
    24,
    FONT_UI,
    PALETTE.text,
  );
  text(ctx, 'the puzzle is done — now just breathe', 640, 620, 20, FONT_UI, PALETTE.muted);
}

function drawDone(ctx, world) {
  drawSky(ctx, world.state.dim);
  drawStars(ctx, world.state, world.state.elapsed);
  drawWheel(ctx, world);
  drawDimVeil(ctx, world.state.dim);
  text(ctx, 'Sleep well', 640, 130, 72, FONT, PALETTE.text);
  text(ctx, 'Lullock is done — the moon is full and the room is quiet.', 640, 190, 24, FONT, PALETTE.text);
  text(ctx, 'press R to begin again, or close the tab and drift off', 640, 648, 20, FONT_UI, PALETTE.muted);
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function draw(world, screen) {
    const { state } = world;
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, world);
      return;
    }
    if (screen === SCREEN_BREATH) {
      drawBreath(ctx, world);
      return;
    }
    if (screen === SCREEN_DONE) {
      drawDone(ctx, world);
      return;
    }
    drawSky(ctx, state.dim);
    drawStars(ctx, state, state.elapsed);
    drawWheel(ctx, world);
    drawMarker(ctx, world);
    drawDimVeil(ctx, state.dim);
    drawSettledGlints(ctx, world);
    drawPlayHud(ctx, world);
  }

  return { draw };
}
