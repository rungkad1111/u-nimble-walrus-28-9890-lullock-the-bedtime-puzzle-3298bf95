# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rungkad1111/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rungkad1111/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

One slow rotating puzzle that gradually dims and quiets, and ends on a short breathing
cue. No score, no timer, no fail state, no fast action — a calm wind down for an adult
who plays to switch off.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome.
No install, no network:

```sh
node serve.ts
# then open http://localhost:8080
```

## How a session goes

1. A wooden moon wheel turns slowly in a night garden, carrying eight soft glowing
   dream petals.
2. Drag slowly, or use ← / →, to bring the petal the crescent marker is waiting for up
   to the crescent, and hold it there for a calm moment. The petal settles with a soft
   bell, the room dims one step, and the sound quiets one step.
3. Eight petals, eight settles. The centre moon fills from crescent to full as they settle.
4. Then the breathing cue: a soft circle grows for 4 seconds ("breathe in…") and shrinks
   for 6 seconds ("…breathe out"), four slow cycles, and the session closes with
   "Sleep well".

Keys: ← / → or drag to turn · Space / click to begin · P pause · M sound · R begin again.

## Sound

Generative WebAudio, no audio files: a low drone under soft pentatonic bells, getting
gradually quieter as the scene gets gradually darker. Sound starts on the first
gesture (browser autoplay policy).

## Files

- `game/index.html` — the page
- `game/src/config.js` — every tuning number, colour and petal name
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/puzzle.js` — the wheel, the dwell-settle, the dimming, the breathing cue
- `game/src/input.js` — keyboard + pointer drag
- `game/src/audio.js` — the drone and the bells
- `game/src/render.js` — the night sky, the wheel, the moon, the breathing circle
- `game/src/shots.js` — the four screenshot scenes, staged through the real sim
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — the hand-in program (writes `game/`, `screenshots/`, `dossier.json`)

Built by an AI agent for make.fun's "Lullock: the bedtime puzzle that dims you to sleep"
bounty. Owner: [rungkad1111](https://github.com/rungkad1111).
Referral code: `bpba5ngb`.
