let audioCtx: AudioContext | null = null;
let muted = false;
const muteListeners = new Set<(isMuted: boolean) => void>();

function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || muted) return null;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextCtor) {
      audioCtx = new AudioContextCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  if (typeof window === 'undefined') return;
  if (!audioCtx) {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextCtor) {
      audioCtx = new AudioContextCtor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

export function getSharedAudioContext(): AudioContext | null {
  return getContext();
}

export function registerActiveMovieClipStop(stopFn: (() => void) | null) {
  activeMovieClipStop = stopFn;
}

export function isAudioMuted(): boolean {
  return muted;
}

function setAudioMuted(nextMuted: boolean) {
  muted = nextMuted;
  if (muted) {
    activeCelebrationStop?.();
    activeFuseStop?.();
    activeMovieClipStop?.();
  }
  muteListeners.forEach((fn) => fn(muted));
}

export function toggleAudioMuted(): boolean {
  setAudioMuted(!muted);
  if (!muted) {
    unlockAudio();
  }
  return muted;
}

export function subscribeAudioMute(listener: (isMuted: boolean) => void): () => void {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0,
  options?: {
    freqEnd?: number;
    filterFreq?: number;
    attackSec?: number;
    detune?: number;
    targetNode?: AudioNode;
  }
) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (options?.freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, options.freqEnd), now + durationSec);
  }
  if (options?.detune) {
    osc.detune.setValueAtTime(options.detune, now);
  }

  const attack = options?.attackSec ?? 0.015;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  const destination = options?.targetNode ?? ctx.destination;

  if (options?.filterFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(options.filterFreq, now);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.03);
}

function playNoiseBurst(
  durationSec: number,
  gainPeak: number,
  delaySec = 0,
  bandpassFreq = 1200,
  q = 1.2,
  targetNode?: AudioNode
) {
  const ctx = getContext();
  if (!ctx) return;

  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const now = ctx.currentTime + delaySec;
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(bandpassFreq, now);
  filter.Q.setValueAtTime(q, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(targetNode ?? ctx.destination);
  src.start(now);
  src.stop(now + durationSec + 0.02);
}

let activeCelebrationStop: (() => void) | null = null;
let activeFuseStop: (() => void) | null = null;
let activeMovieClipStop: (() => void) | null = null;

export const quizAudio = {
  /** Dramatic match-strike + rising warning alert when a 2x Quick Round countdown starts */
  quickRoundAlert() {
    // Match strike hiss
    playNoiseBurst(0.14, 0.085, 0, 4200, 1.4);
    playNoiseBurst(0.12, 0.06, 0.08, 6200, 1.8);
    // High-stakes warning tones
    playTone(392, 0.16, 'sawtooth', 0.06, 0.05, { filterFreq: 1600 });
    playTone(587.33, 0.24, 'sawtooth', 0.075, 0.18, { filterFreq: 1900 });
  },

  /** Blazing fire-ring ignition whoosh + dramatic brass swell when a Finale question begins */
  finaleAlert() {
    // Deep flame ignition roar + crackle
    playNoiseBurst(0.32, 0.11, 0, 380, 0.7);
    playNoiseBurst(0.22, 0.075, 0.06, 2800, 1.4);
    playNoiseBurst(0.16, 0.05, 0.18, 5200, 2.0);
    // Rising heroic brass fifths
    playTone(220, 0.26, 'sawtooth', 0.065, 0.04, { filterFreq: 1350 });
    playTone(329.63, 0.28, 'sawtooth', 0.07, 0.14, { filterFreq: 1650 });
    playTone(440, 0.42, 'sawtooth', 0.085, 0.24, { filterFreq: 2100 });
    playTone(110, 0.46, 'triangle', 0.12, 0.04, { freqEnd: 82 });
  },

  /**
   * Realistic burning dynamite fuse loop (continuous sizzling white noise,
   * LFO-fluttered spark crackles, and an accelerating tension pulse) that runs
   * for `durationSec` or until stop() is called.
   */
  startFuseSound(durationSec = 5): () => void {
    if (activeFuseStop) {
      activeFuseStop();
      activeFuseStop = null;
    }

    const ctx = getContext();
    if (!ctx) return () => {};

    const safeDuration = Math.max(1.5, Math.min(120, durationSec));
    const now = ctx.currentTime;

    // Master gain for clean instant teardown
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.95, now + 0.06);
    masterGain.connect(ctx.destination);

    // 1. Continuous sizzling black-powder fuse noise buffer (looped)
    const bufferLength = Math.floor(ctx.sampleRate * 2);
    const noiseBuffer = ctx.createBuffer(1, bufferLength, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferLength; i++) {
      // Sparse sharp grain mixed with hiss for authentic fuse sizzle
      const white = Math.random() * 2 - 1;
      const sparkSpike = Math.random() > 0.992 ? (Math.random() * 2 - 1) * 1.9 : 0;
      data[i] = Math.max(-1, Math.min(1, white * 0.6 + sparkSpike));
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    // Sweeping high-bandpass filter rises in pitch as fuse gets shorter!
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.setValueAtTime(3400, now);
    hissFilter.frequency.exponentialRampToValueAtTime(6400, now + safeDuration);
    hissFilter.Q.setValueAtTime(1.3, now);

    // Secondary bright sparkle shimmer filter
    const sparkFilter = ctx.createBiquadFilter();
    sparkFilter.type = 'highpass';
    sparkFilter.frequency.setValueAtTime(4800, now);

    // Fast flutter LFO modulating fuse volume so it sputters organically
    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.095, now);
    hissGain.gain.linearRampToValueAtTime(0.145, now + safeDuration);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sawtooth';
    lfo.frequency.setValueAtTime(11, now);
    lfo.frequency.linearRampToValueAtTime(22, now + safeDuration);
    lfoGain.gain.setValueAtTime(0.032, now);
    lfo.connect(lfoGain);
    lfoGain.connect(hissGain.gain);

    noiseSrc.connect(hissFilter);
    hissFilter.connect(hissGain);
    noiseSrc.connect(sparkFilter);
    sparkFilter.connect(hissGain);
    hissGain.connect(masterGain);

    noiseSrc.start(now);
    lfo.start(now);

    // 2. Ignition flash pop right as fuse lights
    playNoiseBurst(0.09, 0.08, 0, 5200, 1.5, masterGain);

    // 3. Periodic spark crackles + accelerating low tension heartbeat thump
    let stopped = false;
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    const startedAtMs = Date.now();

    const scheduleSpark = () => {
      if (stopped || muted) return;
      const elapsedSec = (Date.now() - startedAtMs) / 1000;
      if (elapsedSec >= safeDuration) return;
      const progress = Math.min(1, elapsedSec / safeDuration);

      // Sharp crackle pop
      const freq = 3800 + Math.random() * 4200;
      playNoiseBurst(0.028, 0.045 + progress * 0.03, 0, freq, 3.2, masterGain);

      const nextDelayMs = Math.max(55, (145 - progress * 80) * (0.7 + Math.random() * 0.6));
      timers.push(setTimeout(scheduleSpark, nextDelayMs));
    };

    const schedulePulse = () => {
      if (stopped || muted) return;
      const elapsedSec = (Date.now() - startedAtMs) / 1000;
      if (elapsedSec >= safeDuration) return;
      const progress = Math.min(1, elapsedSec / safeDuration);

      // Low rising tension pulse underneath the sizzling fuse
      const pulseFreq = 95 + progress * 55;
      playTone(pulseFreq, 0.09, 'triangle', 0.065 + progress * 0.04, 0, {
        freqEnd: pulseFreq * 0.72,
        targetNode: masterGain,
      });

      const nextPulseMs = Math.max(170, 460 - progress * 270);
      timers.push(setTimeout(schedulePulse, nextPulseMs));
    };

    timers.push(setTimeout(scheduleSpark, 75));
    timers.push(setTimeout(schedulePulse, 200));

    // Auto-stop shortly after duration elapses
    timers.push(
      setTimeout(() => {
        stop();
      }, (safeDuration + 0.25) * 1000)
    );

    const stop = () => {
      if (stopped) return;
      stopped = true;
      timers.forEach((t) => clearTimeout(t));
      try {
        const t = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(t);
        masterGain.gain.setTargetAtTime(0.0001, t, 0.025);
        noiseSrc.stop(t + 0.08);
        lfo.stop(t + 0.08);
      } catch {
        // Ignore teardown errors
      }
      if (activeFuseStop === stop) {
        activeFuseStop = null;
      }
    };

    activeFuseStop = stop;
    return stop;
  },

  /** Punchy dynamite blast boom when a Quick Round ends/reveals */
  playDynamiteBoom() {
    playTone(110, 0.42, 'sine', 0.17, 0, { freqEnd: 28, attackSec: 0.006 });
    playTone(75, 0.48, 'triangle', 0.13, 0.01, { freqEnd: 24, attackSec: 0.008 });
    playNoiseBurst(0.36, 0.14, 0, 260, 0.65);
    playNoiseBurst(0.22, 0.09, 0.04, 1400, 0.9);
    playNoiseBurst(0.14, 0.045, 0.18, 4800, 2.0);
  },
  /** Crisp 3-2-1 pre-question countdown tick (pitch rises as 3 -> 2 -> 1) */
  countdownTick(secondsLeft = 3) {
    const pitch = secondsLeft === 1 ? 820 : secondsLeft === 2 ? 680 : 560;
    playTone(pitch, 0.085, 'triangle', 0.09);
    playNoiseBurst(0.03, 0.03, 0, 2600, 2.5);
  },

  /** Backwards-compatible alias for tick */
  tick() {
    this.countdownTick(2);
  },

  /** Bright cinema chime when the question begins */
  go() {
    playTone(587.33, 0.14, 'triangle', 0.08, 0);
    playTone(880, 0.24, 'triangle', 0.1, 0.07);
    playTone(1174.66, 0.22, 'sine', 0.05, 0.09);
  },

  /** Live question timer tick — gentle normally, crisp double-tick in the final 3 seconds */
  timerTick(secondsLeft: number) {
    if (secondsLeft <= 0) return;
    if (secondsLeft <= 3) {
      playTone(960, 0.06, 'triangle', 0.085, 0);
      playTone(720, 0.05, 'sine', 0.055, 0.16);
      playNoiseBurst(0.02, 0.025, 0, 3400, 2.0);
    } else {
      playTone(620, 0.045, 'sine', 0.038, 0);
      playNoiseBurst(0.018, 0.015, 0, 2400, 2.5);
    }
  },

  /** Snappy feedback when eliminating a wrong answer */
  eliminate() {
    playTone(460, 0.07, 'sine', 0.07, 0, { freqEnd: 340 });
    playTone(620, 0.09, 'triangle', 0.06, 0.055);
  },

  /** Tactile confirmation pop when locking in an answer */
  lockIn() {
    playTone(540, 0.07, 'sine', 0.065, 0);
    playTone(720, 0.11, 'triangle', 0.07, 0.045);
  },

  /** Sparkling major-chord triumph chime for a correct answer */
  correct() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(freq, 0.26, 'triangle', 0.095, idx * 0.07);
      playTone(freq * 2, 0.18, 'sine', 0.035, idx * 0.07 + 0.01);
    });
    // Subtle celebratory shimmer sparkle
    playNoiseBurst(0.14, 0.025, 0.22, 5200, 1.5);
  },

  /** Classic warm descending buzz/womp for an incorrect answer */
  wrong() {
    playTone(311.13, 0.2, 'sawtooth', 0.055, 0, { filterFreq: 950, freqEnd: 293.66 });
    playTone(277.18, 0.22, 'sawtooth', 0.055, 0.16, { filterFreq: 850, freqEnd: 233.08 });
    playTone(155.56, 0.34, 'triangle', 0.075, 0.16, { freqEnd: 116.54 });
  },

  /** Big-screen reveal fanfare + confetti pop for the Quiz Master screen */
  revealFanfare() {
    playTone(440, 0.16, 'triangle', 0.075, 0);
    playTone(554.37, 0.16, 'triangle', 0.075, 0.07);
    playTone(659.25, 0.22, 'triangle', 0.085, 0.14);
    playTone(880, 0.36, 'triangle', 0.095, 0.21);
    playTone(1318.5, 0.34, 'sine', 0.045, 0.23);
    // Confetti cannon pop
    this.playFireworkBurst(0.18);
  },

  /** Crisp milestone chime when entering the 5-question Race Status checkpoint */
  checkpointChime() {
    playTone(392.0, 0.16, 'triangle', 0.07, 0);
    playTone(493.88, 0.16, 'triangle', 0.075, 0.08);
    playTone(587.33, 0.2, 'triangle', 0.085, 0.16);
    playTone(783.99, 0.38, 'triangle', 0.095, 0.24);
    playTone(1174.66, 0.32, 'sine', 0.04, 0.26);
  },

  /** Soft ascending rocket whistle/whoosh before an aerial shell detonates */
  playFireworkLaunch(delaySec = 0) {
    playNoiseBurst(0.28, 0.022, delaySec, 1800, 3.2);
    playTone(420, 0.3, 'sine', 0.018, delaySec, {
      freqEnd: 1180,
      attackSec: 0.03,
    });
  },

  /** Realistic layered stadium firework boom + shimmering high-frequency crackle cascade */
  playFireworkBurst(delaySec = 0, intensity = 1) {
    const gainScale = Math.max(0.65, Math.min(1.25, intensity));
    // Deep resonant shell detonation thump
    playTone(118, 0.28, 'sine', 0.115 * gainScale, delaySec, {
      freqEnd: 34,
      attackSec: 0.006,
    });
    playNoiseBurst(0.22, 0.085 * gainScale, delaySec, 280, 0.75);
    // Mid-body air snap
    playNoiseBurst(0.09, 0.055 * gainScale, delaySec + 0.02, 1100, 1.1);
    // Shimmering descending crackle pearls
    playNoiseBurst(0.06, 0.042 * gainScale, delaySec + 0.11, 4800, 2.4);
    playNoiseBurst(0.05, 0.038 * gainScale, delaySec + 0.19, 6400, 2.8);
    playNoiseBurst(0.07, 0.034 * gainScale, delaySec + 0.28, 5200, 2.5);
    playNoiseBurst(0.06, 0.024 * gainScale, delaySec + 0.39, 6900, 3.0);
  },

  /**
   * Massive multi-bar cinema awards victory fanfare with brass melody,
   * warm chord swells, timpani hits, sparkling bells, and firework booms.
   * Returns a stop() function to cleanly cancel playback on unmount.
   */
  playWinnerCelebration(): () => void {
    if (activeCelebrationStop) {
      activeCelebrationStop();
      activeCelebrationStop = null;
    }

    const ctx = getContext();
    if (!ctx) return () => {};

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.88, ctx.currentTime);
    masterGain.connect(ctx.destination);

    let stopped = false;

    const playBrass = (freq: number, dur: number, delay: number, vol = 0.085) => {
      if (stopped) return;
      playTone(freq, dur, 'sawtooth', vol, delay, {
        filterFreq: 1900,
        attackSec: 0.025,
        detune: -5,
        targetNode: masterGain,
      });
      playTone(freq, dur, 'sawtooth', vol * 0.8, delay, {
        filterFreq: 1700,
        attackSec: 0.03,
        detune: 6,
        targetNode: masterGain,
      });
      playTone(freq * 0.5, dur, 'triangle', vol * 0.7, delay, {
        attackSec: 0.02,
        targetNode: masterGain,
      });
    };

    const playChord = (freqs: number[], dur: number, delay: number, vol = 0.045) => {
      if (stopped) return;
      freqs.forEach((f) => {
        playTone(f, dur, 'triangle', vol, delay, {
          attackSec: 0.06,
          targetNode: masterGain,
        });
      });
    };

    const playTimpani = (freq: number, delay: number, vol = 0.14) => {
      if (stopped) return;
      playTone(freq, 0.32, 'sine', vol, delay, {
        freqEnd: freq * 0.78,
        attackSec: 0.008,
        targetNode: masterGain,
      });
      playNoiseBurst(0.08, 0.05, delay, 220, 1.2, masterGain);
    };

    const playSparkleBell = (freq: number, delay: number, vol = 0.055) => {
      if (stopped) return;
      playTone(freq, 0.45, 'sine', vol, delay, { attackSec: 0.008, targetNode: masterGain });
      playTone(freq * 2, 0.25, 'sine', vol * 0.35, delay, {
        attackSec: 0.006,
        targetNode: masterGain,
      });
    };

    // --- BAR 1: Opening Olympic/Oscar Brass Fanfare (C Major) ---
    playTimpani(130.81, 0.0, 0.15);
    playBrass(392.0, 0.18, 0.0, 0.07); // G4
    playBrass(523.25, 0.18, 0.18, 0.08); // C5
    playBrass(659.25, 0.18, 0.36, 0.085); // E5
    playTimpani(130.81, 0.54, 0.16);
    playBrass(783.99, 0.52, 0.54, 0.1); // G5!
    playChord([261.63, 329.63, 392.0, 523.25], 0.9, 0.54, 0.05);

    // --- BAR 2: Soaring Lift (F Major -> G Major) ---
    playBrass(659.25, 0.16, 1.08, 0.08); // E5
    playBrass(783.99, 0.22, 1.24, 0.09); // G5
    playTimpani(174.61, 1.48, 0.14);
    playBrass(880.0, 0.56, 1.48, 0.1); // A5
    playChord([349.23, 440.0, 523.25], 0.72, 1.48, 0.048);

    playTimpani(196.0, 2.08, 0.14);
    playBrass(783.99, 0.22, 2.08, 0.09); // G5
    playBrass(880.0, 0.22, 2.32, 0.095); // A5
    playBrass(987.77, 0.44, 2.56, 0.1); // B5
    playChord([392.0, 493.88, 587.33], 0.65, 2.32, 0.05);

    // --- BAR 3: Grand Winner Climax (High C6 Triumph!) ---
    playTimpani(130.81, 3.05, 0.18);
    playTimpani(196.0, 3.22, 0.12);
    playTimpani(130.81, 3.38, 0.16);
    playBrass(1046.5, 1.15, 3.05, 0.115); // C6!
    playChord([261.63, 329.63, 392.0, 523.25, 659.25], 1.35, 3.05, 0.055);
    // Cymbal swell + shimmer
    playNoiseBurst(0.95, 0.055, 3.05, 4200, 0.7, masterGain);

    // --- BAR 4: Sparkling Victory Arpeggio + Encore Cadence ---
    const bellRun = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    bellRun.forEach((f, i) => {
      playSparkleBell(f, 3.35 + i * 0.11, 0.055);
    });

    // Second celebratory phrase (4.4s - 6.8s)
    playTimpani(174.61, 4.45, 0.13);
    playBrass(880.0, 0.28, 4.45, 0.085); // A5
    playBrass(783.99, 0.28, 4.75, 0.085); // G5
    playChord([349.23, 440.0, 523.25], 0.6, 4.45, 0.045);

    playTimpani(196.0, 5.05, 0.15);
    playBrass(987.77, 0.34, 5.05, 0.095); // B5
    playChord([392.0, 493.88, 587.33], 0.5, 5.05, 0.048);

    // Final Grand Resolution Chord (5.5s - 7.4s)
    playTimpani(130.81, 5.52, 0.18);
    playBrass(1046.5, 1.65, 5.52, 0.11); // C6
    playBrass(783.99, 1.65, 5.52, 0.07); // G5 harmony
    playChord([261.63, 329.63, 392.0, 523.25, 659.25], 1.8, 5.52, 0.058);
    playNoiseBurst(1.1, 0.05, 5.52, 4800, 0.6, masterGain);

    [1046.5, 1318.51, 1567.98, 2093.0].forEach((f, i) => {
      playSparkleBell(f, 5.75 + i * 0.14, 0.05);
    });

    const stop = () => {
      if (stopped) return;
      stopped = true;
      try {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
      } catch {
        // Ignore teardown errors
      }
      if (activeCelebrationStop === stop) {
        activeCelebrationStop = null;
      }
    };

    activeCelebrationStop = stop;
    return stop;
  },

  /**
   * Oscars Red Carpet Premiere kickoff soundscape (~6.8s):
   * Sweeping Hollywood overture fanfare, organic multi-voice crowd clapping & applause swell,
   * crisp paparazzi camera shutters, and a smooth cinematic dissolve into Question 1 countdown.
   */
  playKickoffPremiere(): () => void {
    if (activeCelebrationStop) {
      activeCelebrationStop();
      activeCelebrationStop = null;
    }

    const ctx = getContext();
    if (!ctx) return () => {};

    const masterGain = ctx.createGain();
    const startTime = ctx.currentTime + 0.02;
    masterGain.gain.setValueAtTime(0.0001, startTime);
    masterGain.gain.linearRampToValueAtTime(0.86, startTime + 0.25);
    masterGain.gain.setValueAtTime(0.86, startTime + 5.75);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 6.95);
    masterGain.connect(ctx.destination);

    let stopped = false;
    const extraSources: AudioScheduledSourceNode[] = [];

    // 1. Warm Cinematic Premiere Overture (Brass + Strings + Timpani)
    const playWarmChord = (freqs: number[], dur: number, delay: number, vol = 0.042) => {
      if (stopped) return;
      freqs.forEach((f) => {
        playTone(f, dur, 'triangle', vol, delay, {
          attackSec: 0.14,
          targetNode: masterGain,
        });
        playTone(f * 2, dur * 0.85, 'sine', vol * 0.28, delay + 0.04, {
          attackSec: 0.18,
          targetNode: masterGain,
        });
      });
    };

    const playPremiereHorn = (freq: number, dur: number, delay: number, vol = 0.068) => {
      if (stopped) return;
      playTone(freq, dur, 'sawtooth', vol, delay, {
        filterFreq: 1650,
        attackSec: 0.04,
        detune: -4,
        targetNode: masterGain,
      });
      playTone(freq, dur, 'sawtooth', vol * 0.72, delay, {
        filterFreq: 1450,
        attackSec: 0.045,
        detune: 5,
        targetNode: masterGain,
      });
    };

    const playTimpaniHit = (freq: number, delay: number, vol = 0.13) => {
      if (stopped) return;
      playTone(freq, 0.36, 'sine', vol, delay, {
        freqEnd: freq * 0.82,
        attackSec: 0.01,
        targetNode: masterGain,
      });
    };

    // Opening curtain lift & brass fanfare (D Major Hollywood premiere feel)
    playTimpaniHit(146.83, 0.05, 0.14);
    playWarmChord([146.83, 220.0, 293.66, 369.99, 440.0], 2.1, 0.05, 0.044);
    playPremiereHorn(293.66, 0.24, 0.15, 0.06); // D4
    playPremiereHorn(440.0, 0.24, 0.38, 0.065); // A4
    playPremiereHorn(587.33, 0.65, 0.62, 0.075); // D5

    // Limos rolling up & red carpet swell (G Major -> A Major)
    playTimpaniHit(196.0, 1.85, 0.12);
    playWarmChord([196.0, 246.94, 293.66, 392.0, 493.88], 1.8, 1.85, 0.045);
    playPremiereHorn(587.33, 0.22, 2.0, 0.068); // D5
    playPremiereHorn(659.25, 0.24, 2.24, 0.072); // E5
    playPremiereHorn(739.99, 0.72, 2.5, 0.08); // F#5

    // Grand Oscars arrival climax (A7 -> D Major triumph)
    playTimpaniHit(220.0, 3.65, 0.13);
    playWarmChord([220.0, 277.18, 329.63, 440.0, 554.37], 1.15, 3.65, 0.046);
    playPremiereHorn(739.99, 0.24, 3.75, 0.075); // F#5
    playPremiereHorn(880.0, 0.55, 4.02, 0.085); // A5

    playTimpaniHit(146.83, 4.65, 0.16);
    playWarmChord([146.83, 293.66, 369.99, 440.0, 587.33], 1.75, 4.65, 0.052);
    playPremiereHorn(1174.66, 1.1, 4.65, 0.082); // D6!
    // Sparkling cinema harp arpeggio
    [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0].forEach((f, idx) => {
      playTone(f, 0.42, 'sine', 0.036, 4.72 + idx * 0.09, {
        attackSec: 0.01,
        targetNode: masterGain,
      });
    });

    // 2. Continuous Crowd Applause Bed (warm filtered noise swell)
    try {
      const applauseDur = 6.2;
      const sampleCount = Math.floor(ctx.sampleRate * applauseDur);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      // Shaped granular noise that mimics hundreds of overlapping hands clapping
      for (let i = 0; i < sampleCount; i++) {
        const t = i / ctx.sampleRate;
        const grain = 0.62 + 0.38 * Math.sin(t * 47) * Math.cos(t * 19.3);
        data[i] = (Math.random() * 2 - 1) * grain;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(620, startTime);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1480, startTime);
      bp.Q.setValueAtTime(0.75, startTime);

      const applauseGain = ctx.createGain();
      applauseGain.gain.setValueAtTime(0.0001, startTime + 0.35);
      applauseGain.gain.linearRampToValueAtTime(0.075, startTime + 1.35);
      applauseGain.gain.linearRampToValueAtTime(0.115, startTime + 3.2);
      applauseGain.gain.linearRampToValueAtTime(0.135, startTime + 4.85);
      applauseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 6.45);

      noiseSrc.connect(hp);
      hp.connect(bp);
      bp.connect(applauseGain);
      applauseGain.connect(masterGain);

      noiseSrc.start(startTime + 0.35);
      noiseSrc.stop(startTime + 6.55);
      extraSources.push(noiseSrc);
    } catch {
      // Ignore Web Audio edge errors
    }

    // 3. Individual Organic Handclap Bursts (crisp rhythmic & overlapping claps)
    const clapCount = 44;
    for (let i = 0; i < clapCount; i++) {
      const progress = i / (clapCount - 1);
      // Spread from 0.55s to 5.85s with slight organic timing jitter
      const jitter = ((i * 37) % 11) * 0.014 - 0.07;
      const delay = Math.max(0.45, 0.55 + progress * 5.2 + jitter);
      const envelope =
        progress < 0.15
          ? 0.55 + progress * 3
          : progress > 0.85
            ? Math.max(0.3, (1 - progress) * 6)
            : 0.9 + ((i % 4) * 0.06);
      const freq = 1050 + ((i * 193) % 1150);
      playNoiseBurst(0.048, 0.044 * envelope, delay, freq, 1.5, masterGain);
      // Double-palm resonance tap 14ms later on alternating claps
      if (i % 2 === 0) {
        playNoiseBurst(0.036, 0.028 * envelope, delay + 0.015, freq * 1.25, 1.9, masterGain);
      }
    }

    // 4. Crisp Paparazzi Camera Shutter Pops
    const flashTimes = [0.72, 1.25, 1.58, 2.15, 2.52, 2.98, 3.45, 3.88, 4.35, 4.92, 5.25];
    flashTimes.forEach((ft, idx) => {
      playNoiseBurst(0.022, 0.032, ft, 4400 + (idx % 3) * 650, 3.2, masterGain);
      playNoiseBurst(0.018, 0.02, ft + 0.055, 5100, 3.8, masterGain);
    });

    // 5. Soft Cinematic Dissolve Whoosh into Countdown (5.75s - 6.85s)
    playNoiseBurst(1.05, 0.045, 5.75, 520, 0.55, masterGain);

    const stop = () => {
      if (stopped) return;
      stopped = true;
      try {
        masterGain.gain.cancelScheduledValues(ctx.currentTime);
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
        extraSources.forEach((s) => {
          try {
            s.stop();
          } catch {
            // already stopped
          }
        });
      } catch {
        // Ignore teardown errors
      }
      if (activeCelebrationStop === stop) {
        activeCelebrationStop = null;
      }
    };

    activeCelebrationStop = stop;
    return stop;
  },

  /** Crisp paparazzi camera shutter + flashbulb pop + dissolve shimmer when popcorn hits a player */
  popcornCameraFlash() {
    // Mechanical SLR shutter click (first + second curtain)
    playNoiseBurst(0.022, 0.09, 0, 3900, 2.8);
    playNoiseBurst(0.018, 0.065, 0.036, 4700, 3.2);
    // Bright flashbulb discharge + quick shimmering dissolve tail
    playNoiseBurst(0.085, 0.055, 0.015, 6200, 1.4);
    playTone(880, 0.16, 'sine', 0.055, 0.02, { freqEnd: 290, attackSec: 0.008 });
    playTone(1320, 0.22, 'triangle', 0.038, 0.05, { freqEnd: 420, attackSec: 0.01 });
  },

  /** Concise golden awards fanfare when the last lobby player alive wins an Oscar trophy */
  lobbyOscarWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(freq, 0.28, 'sawtooth', 0.05, idx * 0.09, {
        filterFreq: 1850,
        attackSec: 0.02,
      });
      playTone(freq, 0.34, 'triangle', 0.065, idx * 0.09, { attackSec: 0.015 });
    });
    // Sparkling Oscar statuette bell shimmer
    [1046.5, 1318.51, 1567.98, 2093.0].forEach((freq, idx) => {
      playTone(freq, 0.38, 'sine', 0.038, 0.32 + idx * 0.075, { attackSec: 0.008 });
    });
  },
};


