// The sound of Lullock, made as it plays — no audio files, no network. A low drone
// (two soft sine voices a fifth apart) hums underneath, and each settled petal rings one
// soft pentatonic bell. The volume follows the session's quiet level, so the sound gets
// gradually softer as the scene gets gradually darker. Safe to import in Node: without
// a browser AudioContext it is a silent stub that still reports its levels.
import { BELL_NOTES, DRONE_FREQUENCIES } from './config.js';

export function createAudio() {
  let context = null;
  let master = null;
  let droneGain = null;
  let muted = false;
  let level = 1;

  /** Start the drone. Call from a user gesture: browsers block audio before one. */
  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    const AudioContextClass =
      typeof window !== 'undefined' &&
      (window.AudioContext || window.webkitAudioContext);
    if (!AudioContextClass) return false;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    droneGain = context.createGain();
    droneGain.gain.value = 0.05;
    droneGain.connect(master);
    for (const frequency of DRONE_FREQUENCIES) {
      const voice = context.createOscillator();
      voice.type = 'sine';
      voice.frequency.value = frequency;
      voice.connect(droneGain);
      voice.start();
    }
    // The drone breathes almost imperceptibly: a 40-second swell, never a pulse.
    const swell = context.createOscillator();
    swell.type = 'sine';
    swell.frequency.value = 1 / 40;
    const swellGain = context.createGain();
    swellGain.gain.value = 0.015;
    swell.connect(swellGain);
    swellGain.connect(droneGain.gain);
    swell.start();
    return true;
  }

  /** Follow the session's quiet level; the change is always a slow fade, never a jump. */
  function setLevel(nextLevel) {
    level = nextLevel;
    if (context === null || master === null) return;
    const target = muted ? 0 : nextLevel;
    master.gain.setTargetAtTime(target * 0.5, context.currentTime, 1.5);
  }

  function toggleMute() {
    muted = !muted;
    setLevel(level);
    return muted;
  }

  /** Ring the bell for the petal that just settled (0 = first petal, 7 = last). */
  function bell(index) {
    if (context === null || master === null || muted) return;
    const note = BELL_NOTES[Math.min(BELL_NOTES.length - 1, Math.max(0, index))];
    const now = context.currentTime;
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = note;
    const voiceGain = context.createGain();
    voiceGain.gain.setValueAtTime(0, now);
    voiceGain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + 4);
    voice.connect(voiceGain);
    voiceGain.connect(master);
    voice.start(now);
    voice.stop(now + 4.2);
    // A faint octave shimmer above the bell, gone in a breath.
    const shimmer = context.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.value = note * 2;
    const shimmerGain = context.createGain();
    shimmerGain.gain.setValueAtTime(0, now);
    shimmerGain.gain.linearRampToValueAtTime(0.05, now + 0.02);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 2);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(master);
    shimmer.start(now);
    shimmer.stop(now + 2.2);
  }

  return {
    ensure,
    setLevel,
    toggleMute,
    bell,
    /** The level the audio is following right now (1 = full volume). */
    currentLevel() {
      return level;
    },
    isMuted() {
      return muted;
    },
  };
}
