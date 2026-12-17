import {
  getSharedAudioContext,
  isAudioMuted,
  registerActiveMovieClipStop,
  unlockAudio,
} from './sound';

export interface MovieSoundPlayback {
  stop: () => void;
  durationMs: number;
}

type Instrument = 'brass' | 'strings' | 'cello' | 'piano' | 'celesta' | 'synth' | 'whistle' | 'guitar' | 'bell' | 'anvil' | 'sax';

interface NoteEvent {
  /** Start time in seconds */
  t: number;
  /** Frequency in Hz (0 for noise/percussive hit) */
  f: number;
  /** Duration in seconds */
  d: number;
  /** Instrument voice */
  inst: Instrument;
  /** Optional relative volume 0.1 - 1.5 */
  v?: number;
  /** Optional pitch slide target */
  fEnd?: number;
}

// MIDI-to-Hz helper for accurate musical intervals
const N: Record<string, number> = {
  E1: 41.2, F1: 43.65, G1: 49.0, A1: 55.0, Bb1: 58.27, B1: 61.74,
  C2: 65.41, Cs2: 69.3, D2: 73.42, Eb2: 77.78, E2: 82.41, F2: 87.31, Fs2: 92.5, G2: 98.0, Gs2: 103.83, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, Gs3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Gs4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, Gs5: 830.61, A5: 880.0, Bb5: 932.33, B5: 987.77,
  C6: 1046.5, Cs6: 1108.73, D6: 1174.66, Eb6: 1244.51, E6: 1318.51, F6: 1396.91, Fs6: 1479.98, G6: 1567.98, A6: 1760.0,
};

function getClipScore(soundId: string): { notes: NoteEvent[]; durationSec: number } {
  switch (soundId) {
    case 'jaws_theme': {
      // Iconic accelerating E2 -> F2 two-note menacing shark ostinato
      const notes: NoteEvent[] = [];
      const intervals = [0.65, 0.56, 0.46, 0.36, 0.28, 0.22, 0.17, 0.14, 0.12, 0.11, 0.11, 0.11];
      let t = 0.05;
      intervals.forEach((step, i) => {
        const vol = 0.65 + i * 0.06;
        notes.push({ t, f: N.E2, d: step * 0.82, inst: 'cello', v: vol });
        notes.push({ t: t + step * 0.85, f: N.F2, d: step * 0.72, inst: 'cello', v: vol * 1.05 });
        t += step * 1.95;
      });
      notes.push({ t: t + 0.05, f: N.Eb5, d: 0.45, inst: 'brass', v: 1.0 });
      notes.push({ t: t + 0.05, f: N.E2, d: 0.5, inst: 'cello', v: 1.1 });
      return { notes, durationSec: Math.min(7.0, t + 0.65) };
    }

    case 'starwars_fanfare': {
      // Heroic Bb major space fanfare: Bb3-Bb3-Bb3 | Bb4-F5 | Eb5-D5-C5-Bb5-F5 | Eb5-D5-C5-Bb5-F5 | Eb5-D5-Eb5-C5
      const notes: NoteEvent[] = [
        { t: 0.05, f: N.F4, d: 0.16, inst: 'brass', v: 0.9 },
        { t: 0.22, f: N.F4, d: 0.16, inst: 'brass', v: 0.95 },
        { t: 0.39, f: N.F4, d: 0.16, inst: 'brass', v: 1.0 },
        { t: 0.58, f: N.Bb4, d: 0.82, inst: 'brass', v: 1.15 },
        { t: 0.58, f: N.Bb3, d: 0.82, inst: 'brass', v: 0.65 },
        { t: 1.45, f: N.F5, d: 0.82, inst: 'brass', v: 1.15 },
        { t: 1.45, f: N.F4, d: 0.82, inst: 'brass', v: 0.6 },
        { t: 2.32, f: N.Eb5, d: 0.18, inst: 'brass', v: 1.0 },
        { t: 2.52, f: N.D5, d: 0.18, inst: 'brass', v: 1.0 },
        { t: 2.72, f: N.C5, d: 0.18, inst: 'brass', v: 1.0 },
        { t: 2.94, f: N.Bb5, d: 0.85, inst: 'brass', v: 1.2 },
        { t: 3.84, f: N.F5, d: 0.55, inst: 'brass', v: 1.05 },
        { t: 4.44, f: N.Eb5, d: 0.18, inst: 'brass', v: 1.0 },
        { t: 4.64, f: N.D5, d: 0.18, inst: 'brass', v: 1.0 },
        { t: 4.84, f: N.Eb5, d: 0.18, inst: 'brass', v: 1.0 },
        { t: 5.06, f: N.C5, d: 0.95, inst: 'brass', v: 1.15 },
      ];
      return { notes, durationSec: 6.3 };
    }

    case 'psycho_strings': {
      // Shrieking staccato dissonant violin stabs
      const notes: NoteEvent[] = [];
      const chord = [N.Eb6, N.E6, N.F6];
      let t = 0.08;
      for (let group = 0; group < 3; group++) {
        for (let hit = 0; hit < 6; hit++) {
          const pitchShift = 1 - group * 0.08;
          chord.forEach((freq, idx) => {
            notes.push({
              t,
              f: freq * pitchShift,
              d: 0.11,
              inst: 'strings',
              v: idx === 1 ? 0.95 : 0.72,
            });
          });
          t += 0.19;
        }
        t += 0.25;
      }
      // Dramatic low bass drop
      notes.push({ t, f: N.E2, d: 0.9, inst: 'cello', v: 1.0 });
      return { notes, durationSec: Math.min(6.0, t + 0.95) };
    }

    case 'close_encounters': {
      // Iconic 5-note alien communication sequence: D5 - E5 - C5 - C4 - G4 (twice: synth then deep brass answer)
      const notes: NoteEvent[] = [
        { t: 0.1, f: N.D5, d: 0.45, inst: 'synth', v: 0.95 },
        { t: 0.6, f: N.E5, d: 0.45, inst: 'synth', v: 0.95 },
        { t: 1.1, f: N.C5, d: 0.45, inst: 'synth', v: 0.95 },
        { t: 1.6, f: N.C4, d: 0.48, inst: 'synth', v: 0.95 },
        { t: 2.12, f: N.G4, d: 0.85, inst: 'synth', v: 1.05 },
        // Deep brass mothership reply
        { t: 3.25, f: N.D3, d: 0.42, inst: 'brass', v: 1.05 },
        { t: 3.72, f: N.E3, d: 0.42, inst: 'brass', v: 1.05 },
        { t: 4.19, f: N.C3, d: 0.42, inst: 'brass', v: 1.05 },
        { t: 4.66, f: N.C2, d: 0.45, inst: 'brass', v: 1.1 },
        { t: 5.15, f: N.G2, d: 0.95, inst: 'brass', v: 1.15 },
      ];
      return { notes, durationSec: 6.2 };
    }

    case 'godfather_waltz': {
      // Nostalgic minor Italian waltz motif: G4 - C5 - Eb5 - D5 - C5 - Eb5 - C5 - D5 - C5 - Ab4 - Bb4 - G4
      const seq: Array<[number, number]> = [
        [N.G4, 0.34], [N.C5, 0.34], [N.Eb5, 0.36], [N.D5, 0.34],
        [N.C5, 0.34], [N.Eb5, 0.34], [N.C5, 0.34], [N.D5, 0.34],
        [N.C5, 0.34], [N.Ab4 ?? N.Gs4, 0.34], [N.Bb4, 0.34], [N.G4, 0.95],
      ];
      const notes: NoteEvent[] = [];
      let t = 0.1;
      seq.forEach(([f, d]) => {
        notes.push({ t, f, d: d * 0.92, inst: 'guitar', v: 0.95 });
        notes.push({ t: t + 0.02, f: f * 0.5, d: d * 0.85, inst: 'cello', v: 0.45 });
        t += d;
      });
      return { notes, durationSec: 6.0 };
    }

    case 'harry_potter_celesta': {
      // Sparkling E-minor magical celesta waltz: B4 | E5. G5 Fs5 | E5 B5 | A5.. | Fs5.. | E5. G5 Fs5 | Eb5 F5 | B4..
      const seq: Array<[number, number]> = [
        [N.B4, 0.36],
        [N.E5, 0.54], [N.G5, 0.22], [N.Fs5, 0.36],
        [N.E5, 0.72], [N.B5, 0.36],
        [N.A5, 0.95],
        [N.Fs5, 0.92],
        [N.E5, 0.54], [N.G5, 0.22], [N.Fs5, 0.36],
        [N.Eb5, 0.72], [N.F5, 0.36],
        [N.B4, 0.95],
      ];
      const notes: NoteEvent[] = [];
      let t = 0.08;
      seq.forEach(([f, d]) => {
        notes.push({ t, f, d: d * 1.15, inst: 'celesta', v: 1.0 });
        t += d;
      });
      return { notes, durationSec: Math.min(7.5, t + 0.3) };
    }

    case 'halloween_piano': {
      // Iconic 5/4 F#m eerie piano ostinato: Cs5 - Fs4 - Fs4 - Cs5 - Fs4 - Fs4 - Cs5 - Fs4 - D5 - Fs4
      const pattern = [N.Cs5, N.Fs4, N.Fs4, N.Cs5, N.Fs4, N.Fs4, N.Cs5, N.Fs4, N.D5, N.Fs4];
      const notes: NoteEvent[] = [];
      let t = 0.05;
      for (let rep = 0; rep < 3; rep++) {
        const shift = rep === 2 ? Math.pow(2, -1 / 12) : 1; // F#m -> Fm drop
        notes.push({ t, f: (rep === 2 ? N.F2 : N.Fs2), d: 1.85, inst: 'synth', v: 0.65 });
        pattern.forEach((f) => {
          notes.push({ t, f: f * shift, d: 0.22, inst: 'piano', v: 0.95 });
          t += 0.19;
        });
      }
      return { notes, durationSec: Math.min(6.4, t + 0.3) };
    }

    case 'mission_impossible': {
      // Classic 5/4 spy groove: G2 - G2 - Bb2 - C3 | G2 - G2 - F2 - Fs2 (x3) + brass stab
      const notes: NoteEvent[] = [];
      let t = 0.06;
      for (let bar = 0; bar < 3; bar++) {
        notes.push({ t, f: N.G2, d: 0.32, inst: 'cello', v: 1.0 });
        notes.push({ t: t + 0.42, f: N.G2, d: 0.32, inst: 'cello', v: 1.0 });
        notes.push({ t: t + 0.84, f: N.Bb2, d: 0.24, inst: 'cello', v: 0.95 });
        notes.push({ t: t + 1.12, f: N.C3, d: 0.24, inst: 'cello', v: 0.95 });
        notes.push({ t: t + 1.4, f: N.G2, d: 0.32, inst: 'cello', v: 1.0 });
        notes.push({ t: t + 1.82, f: N.G2, d: 0.32, inst: 'cello', v: 1.0 });
        notes.push({ t: t + 2.24, f: N.F2, d: 0.24, inst: 'cello', v: 0.95 });
        notes.push({ t: t + 2.52, f: N.Fs2, d: 0.24, inst: 'cello', v: 0.95 });
        if (bar >= 1) {
          notes.push({ t: t + 0.1, f: N.Bb5, d: 0.18, inst: 'brass', v: 0.95 });
          notes.push({ t: t + 0.34, f: N.G5, d: 0.18, inst: 'brass', v: 0.95 });
          notes.push({ t: t + 0.58, f: N.D5, d: 0.65, inst: 'brass', v: 1.0 });
        }
        t += 2.8;
        if (t > 5.8) break;
      }
      return { notes, durationSec: 6.4 };
    }

    case 'good_bad_ugly': {
      // Desert ocarina/whistle coyote motif: A5-D6-A5-D6-A5 -> F5 -> G5 -> D5
      const notes: NoteEvent[] = [
        { t: 0.1, f: N.A5, d: 0.14, inst: 'whistle', v: 1.0 },
        { t: 0.24, f: N.D6, d: 0.14, inst: 'whistle', v: 1.05 },
        { t: 0.38, f: N.A5, d: 0.14, inst: 'whistle', v: 1.0 },
        { t: 0.52, f: N.D6, d: 0.14, inst: 'whistle', v: 1.05 },
        { t: 0.66, f: N.A5, d: 0.55, inst: 'whistle', v: 1.1 },
        { t: 1.35, f: N.F5, d: 0.38, inst: 'whistle', v: 0.95 },
        { t: 1.78, f: N.G5, d: 0.38, inst: 'whistle', v: 0.95 },
        { t: 2.22, f: N.D5, d: 0.72, inst: 'whistle', v: 1.0 },
        // Second call
        { t: 3.2, f: N.A5, d: 0.14, inst: 'whistle', v: 1.0 },
        { t: 3.34, f: N.D6, d: 0.14, inst: 'whistle', v: 1.05 },
        { t: 3.48, f: N.A5, d: 0.14, inst: 'whistle', v: 1.0 },
        { t: 3.62, f: N.D6, d: 0.14, inst: 'whistle', v: 1.05 },
        { t: 3.76, f: N.A5, d: 0.52, inst: 'whistle', v: 1.1 },
        { t: 4.42, f: N.F5, d: 0.36, inst: 'whistle', v: 0.95 },
        { t: 4.84, f: N.G5, d: 0.36, inst: 'whistle', v: 0.95 },
        { t: 5.26, f: N.C6, d: 0.82, inst: 'whistle', v: 1.15 },
      ];
      return { notes, durationSec: 6.4 };
    }

    case 'rocky_fanfare': {
      // Heroic "Gonna Fly Now" brass fanfare
      const notes: NoteEvent[] = [
        { t: 0.08, f: N.E5, d: 0.16, inst: 'brass', v: 1.0 },
        { t: 0.28, f: N.G5, d: 0.18, inst: 'brass', v: 1.05 },
        { t: 0.5, f: N.A5, d: 0.85, inst: 'brass', v: 1.15 },
        { t: 0.5, f: N.A3, d: 0.85, inst: 'brass', v: 0.6 },
        { t: 1.5, f: N.A5, d: 0.16, inst: 'brass', v: 1.0 },
        { t: 1.7, f: N.B5, d: 0.18, inst: 'brass', v: 1.05 },
        { t: 1.92, f: N.E5, d: 0.95, inst: 'brass', v: 1.15 },
        { t: 1.92, f: N.E3, d: 0.95, inst: 'brass', v: 0.6 },
        // Second heroic rise
        { t: 3.1, f: N.E5, d: 0.16, inst: 'brass', v: 1.05 },
        { t: 3.3, f: N.G5, d: 0.18, inst: 'brass', v: 1.1 },
        { t: 3.52, f: N.A5, d: 0.82, inst: 'brass', v: 1.2 },
        { t: 4.5, f: N.D5, d: 0.2, inst: 'brass', v: 1.0 },
        { t: 4.74, f: N.C5, d: 0.2, inst: 'brass', v: 1.0 },
        { t: 4.98, f: N.D5, d: 0.24, inst: 'brass', v: 1.05 },
        { t: 5.28, f: N.E5, d: 0.95, inst: 'brass', v: 1.2 },
      ];
      return { notes, durationSec: 6.5 };
    }

    case 'pink_panther': {
      // Sneaky jazzy chromatic sax riff: Ds4-E4 ... Fs4-G4 ... Ds4-E4-Fs4-G4-C5-B4-E4-G4-B4-Bb4
      const notes: NoteEvent[] = [
        { t: 0.1, f: N.Eb4, d: 0.18, inst: 'sax', v: 0.95 },
        { t: 0.3, f: N.E4, d: 0.42, inst: 'sax', v: 1.0 },
        { t: 1.0, f: N.Fs4, d: 0.18, inst: 'sax', v: 0.95 },
        { t: 1.2, f: N.G4, d: 0.42, inst: 'sax', v: 1.0 },
        { t: 1.95, f: N.Eb4, d: 0.16, inst: 'sax', v: 0.95 },
        { t: 2.13, f: N.E4, d: 0.28, inst: 'sax', v: 1.0 },
        { t: 2.48, f: N.Fs4, d: 0.16, inst: 'sax', v: 0.95 },
        { t: 2.66, f: N.G4, d: 0.28, inst: 'sax', v: 1.0 },
        { t: 3.02, f: N.C5, d: 0.22, inst: 'sax', v: 1.05 },
        { t: 3.28, f: N.B4, d: 0.34, inst: 'sax', v: 1.0 },
        { t: 3.7, f: N.E4, d: 0.2, inst: 'sax', v: 0.95 },
        { t: 3.94, f: N.G4, d: 0.2, inst: 'sax', v: 0.95 },
        { t: 4.18, f: N.B4, d: 0.22, inst: 'sax', v: 1.05 },
        { t: 4.44, f: N.Bb4, d: 0.78, inst: 'sax', v: 1.1 },
        { t: 5.3, f: N.A4, d: 0.18, inst: 'sax', v: 0.9 },
        { t: 5.52, f: N.G4, d: 0.18, inst: 'sax', v: 0.9 },
        { t: 5.74, f: N.E4, d: 0.55, inst: 'sax', v: 1.0 },
      ];
      return { notes, durationSec: 6.5 };
    }

    case 'indiana_jones': {
      // Swashbuckling Raiders March: E4. F4 | G4 C5 | D4. E4 | F4 | G4. A4 | B4 F5 | A4. B4 | C5 D5 E5
      const notes: NoteEvent[] = [
        { t: 0.08, f: N.E4, d: 0.24, inst: 'brass', v: 1.0 },
        { t: 0.34, f: N.F4, d: 0.14, inst: 'brass', v: 0.95 },
        { t: 0.5, f: N.G4, d: 0.26, inst: 'brass', v: 1.05 },
        { t: 0.8, f: N.C5, d: 0.65, inst: 'brass', v: 1.15 },
        { t: 1.58, f: N.D4, d: 0.24, inst: 'brass', v: 1.0 },
        { t: 1.84, f: N.E4, d: 0.14, inst: 'brass', v: 0.95 },
        { t: 2.0, f: N.F4, d: 0.72, inst: 'brass', v: 1.1 },
        { t: 2.88, f: N.G4, d: 0.24, inst: 'brass', v: 1.0 },
        { t: 3.14, f: N.A4, d: 0.14, inst: 'brass', v: 1.0 },
        { t: 3.3, f: N.B4, d: 0.26, inst: 'brass', v: 1.05 },
        { t: 3.6, f: N.F5, d: 0.68, inst: 'brass', v: 1.2 },
        { t: 4.44, f: N.A4, d: 0.24, inst: 'brass', v: 1.0 },
        { t: 4.7, f: N.B4, d: 0.16, inst: 'brass', v: 1.0 },
        { t: 4.9, f: N.C5, d: 0.34, inst: 'brass', v: 1.1 },
        { t: 5.28, f: N.D5, d: 0.34, inst: 'brass', v: 1.1 },
        { t: 5.66, f: N.E5, d: 0.7, inst: 'brass', v: 1.2 },
      ];
      return { notes, durationSec: 6.5 };
    }

    case 'exorcist_bells': {
      // Hypnotic Tubular Bells 15/8 pattern: E5-A5-E5-B5-E5-G5-A5-E5-C6-E5-D6-E5-B5-C6-E5
      const pattern = [
        N.E5, N.A5, N.E5, N.B5, N.E5, N.G5, N.A5, N.E5,
        N.C6, N.E5, N.D6, N.E5, N.B5, N.C6, N.E5,
      ];
      const notes: NoteEvent[] = [];
      let t = 0.06;
      for (let rep = 0; rep < 2; rep++) {
        pattern.forEach((f) => {
          notes.push({ t, f, d: 0.42, inst: 'bell', v: 0.92 });
          t += 0.21;
        });
      }
      return { notes, durationSec: Math.min(6.7, t + 0.4) };
    }

    case 'terminator_anvil': {
      // Iconic 5-beat industrial anvil rhythm (DA-DA DUM DA-DUM) + synth bass
      const notes: NoteEvent[] = [];
      const hits = [0.0, 0.24, 0.56, 0.96, 1.32];
      for (let bar = 0; bar < 3; bar++) {
        const base = 0.08 + bar * 2.05;
        hits.forEach((offset, idx) => {
          notes.push({
            t: base + offset,
            f: idx === 2 || idx === 4 ? 190 : 280,
            d: 0.24,
            inst: 'anvil',
            v: idx === 2 || idx === 4 ? 1.15 : 0.9,
          });
        });
        if (bar >= 1) {
          notes.push({ t: base, f: N.C3, d: 1.8, inst: 'synth', v: 0.85 });
          notes.push({ t: base + 0.56, f: N.D3, d: 0.8, inst: 'brass', v: 0.85 });
          notes.push({ t: base + 1.32, f: N.Eb3, d: 0.75, inst: 'brass', v: 0.95 });
        }
      }
      return { notes, durationSec: 6.4 };
    }

    case 'chariots_of_fire': {
      // Slow-motion pulsing synth chords + uplifting piano melody
      const notes: NoteEvent[] = [];
      for (let i = 0; i < 24; i++) {
        notes.push({ t: 0.06 + i * 0.26, f: N.C3, d: 0.16, inst: 'synth', v: 0.42 });
      }
      const melody: Array<[number, number, number]> = [
        [0.12, N.C4, 0.48], [0.64, N.F4, 0.26], [0.92, N.G4, 0.26],
        [1.2, N.A4, 0.48], [1.72, N.G4, 0.72], [2.52, N.E4, 0.52],
        [3.18, N.C4, 0.48], [3.7, N.F4, 0.26], [3.98, N.G4, 0.26],
        [4.26, N.A4, 0.52], [4.84, N.G4, 1.15],
      ];
      melody.forEach(([t, f, d]) => {
        notes.push({ t, f, d, inst: 'piano', v: 1.05 });
        notes.push({ t, f: f * 2, d: d * 0.9, inst: 'synth', v: 0.45 });
      });
      return { notes, durationSec: 6.4 };
    }

    case 'pirates_caribbean': {
      // Driving 6/8 D minor swashbuckling string gallop
      const seq: Array<[number, number]> = [
        [N.A3, 0.15], [N.C4, 0.15], [N.D4, 0.3], [N.D4, 0.3],
        [N.D4, 0.15], [N.E4, 0.15], [N.F4, 0.3], [N.F4, 0.3],
        [N.F4, 0.15], [N.G4, 0.15], [N.E4, 0.3], [N.E4, 0.3],
        [N.D4, 0.15], [N.C4, 0.15], [N.C4, 0.15], [N.D4, 0.48],
        // Repeat higher intensity
        [N.A4, 0.15], [N.C5, 0.15], [N.D5, 0.3], [N.D5, 0.3],
        [N.D5, 0.15], [N.E5, 0.15], [N.F5, 0.3], [N.F5, 0.3],
        [N.F5, 0.15], [N.G5, 0.15], [N.E5, 0.3], [N.E5, 0.3],
        [N.D5, 0.15], [N.C5, 0.15], [N.D5, 0.65],
      ];
      const notes: NoteEvent[] = [];
      let t = 0.06;
      seq.forEach(([f, d]) => {
        notes.push({ t, f, d: d * 0.9, inst: 'strings', v: 0.95 });
        notes.push({ t, f: f * 0.5, d: d * 0.85, inst: 'cello', v: 0.55 });
        t += d;
      });
      return { notes, durationSec: Math.min(7.0, t + 0.3) };
    }

    case 'beverly_hills_cop': {
      // Funky 80s synth lead "Axel F": F4 - Ab4 - F4-F4 - Bb4 - F4 - Eb4 | F4 - C5 - F4-F4 - Db5 - C5 - Ab4
      const seq: Array<[number, number]> = [
        [N.F4, 0.38], [N.Gs4, 0.28], [N.F4, 0.18], [N.F4, 0.14],
        [N.Bb4, 0.24], [N.F4, 0.24], [N.Eb4, 0.24],
        [N.F4, 0.38], [N.C5, 0.28], [N.F4, 0.18], [N.F4, 0.14],
        [N.Cs5, 0.24], [N.C5, 0.24], [N.Gs4, 0.24],
        [N.F4, 0.24], [N.C5, 0.24], [N.F5, 0.24], [N.F4, 0.16],
        [N.Eb4, 0.22], [N.Eb4, 0.16], [N.C4, 0.24], [N.G4, 0.24], [N.F4, 0.72],
      ];
      const notes: NoteEvent[] = [];
      let t = 0.08;
      seq.forEach(([f, d]) => {
        notes.push({ t, f, d: d * 0.85, inst: 'synth', v: 1.05 });
        t += d;
      });
      return { notes, durationSec: Math.min(6.4, t + 0.3) };
    }

    case 'avengers_brass': {
      // Heroic ensemble brass theme: E4 --- B4 - A4-G4-Fs4 - E4 | E4 --- B4 - C5 - B4 - A4 - G4
      const notes: NoteEvent[] = [
        { t: 0.08, f: N.E4, d: 0.85, inst: 'brass', v: 1.05 },
        { t: 0.08, f: N.E2, d: 1.1, inst: 'cello', v: 0.75 },
        { t: 1.0, f: N.B4, d: 0.55, inst: 'brass', v: 1.15 },
        { t: 1.62, f: N.A4, d: 0.22, inst: 'brass', v: 1.0 },
        { t: 1.88, f: N.G4, d: 0.22, inst: 'brass', v: 1.0 },
        { t: 2.14, f: N.Fs4, d: 0.55, inst: 'brass', v: 1.05 },
        { t: 2.78, f: N.E4, d: 0.85, inst: 'brass', v: 1.1 },
        // Second soaring phrase
        { t: 3.76, f: N.E4, d: 0.55, inst: 'brass', v: 1.05 },
        { t: 4.38, f: N.B4, d: 0.52, inst: 'brass', v: 1.2 },
        { t: 4.96, f: N.D5, d: 0.45, inst: 'brass', v: 1.2 },
        { t: 5.46, f: N.B4, d: 0.85, inst: 'brass', v: 1.15 },
      ];
      return { notes, durationSec: 6.5 };
    }

    case 'batman_motif': {
      // Dark gothic brass march: B3 - C4 - D4 - Fs4 - F4 (brooding half-step descent)
      const notes: NoteEvent[] = [
        { t: 0.1, f: N.B3, d: 0.36, inst: 'brass', v: 1.0 },
        { t: 0.5, f: N.C4, d: 0.36, inst: 'brass', v: 1.05 },
        { t: 0.9, f: N.D4, d: 0.4, inst: 'brass', v: 1.1 },
        { t: 1.36, f: N.Fs4, d: 0.48, inst: 'brass', v: 1.15 },
        { t: 1.9, f: N.F4, d: 1.05, inst: 'brass', v: 1.15 },
        { t: 1.9, f: N.B2, d: 1.05, inst: 'cello', v: 0.85 },
        // Second darker statement
        { t: 3.25, f: N.B3, d: 0.36, inst: 'brass', v: 1.05 },
        { t: 3.65, f: N.C4, d: 0.36, inst: 'brass', v: 1.1 },
        { t: 4.05, f: N.D4, d: 0.4, inst: 'brass', v: 1.15 },
        { t: 4.5, f: N.G4, d: 0.5, inst: 'brass', v: 1.2 },
        { t: 5.06, f: N.Fs4, d: 1.15, inst: 'brass', v: 1.2 },
      ];
      return { notes, durationSec: 6.4 };
    }

    case 'james_bond_riff':
    default: {
      // Classic chromatic spy vamp + twangy electric guitar riff
      const notes: NoteEvent[] = [];
      // Chromatic vamp in Em
      const vamp = [N.B2, N.C3, N.Cs3, N.C3, N.B2, N.C3, N.Cs3, N.C3];
      vamp.forEach((f, idx) => {
        notes.push({ t: 0.06 + idx * 0.38, f, d: 0.34, inst: 'cello', v: 0.78 });
      });
      // Twangy guitar signature riff: E3 - Fs3-Fs3-Fs3 - Fs3 - E3-E3-E3 | E3 - G3-G3-G3 - G3 - Fs3-Fs3-Fs3
      const riff: Array<[number, number, number]> = [
        [1.56, N.E3, 0.24], [1.84, N.Fs3, 0.14], [2.0, N.Fs3, 0.14], [2.18, N.Fs3, 0.28],
        [2.52, N.Fs3, 0.22], [2.78, N.E3, 0.18], [3.0, N.E3, 0.18], [3.22, N.E3, 0.24],
        [3.54, N.E3, 0.24], [3.82, N.G3, 0.14], [3.98, N.G3, 0.14], [4.16, N.G3, 0.28],
        [4.5, N.G3, 0.22], [4.76, N.Fs3, 0.18], [4.98, N.Fs3, 0.18], [5.2, N.Fs3, 0.24],
        // Final spy chord stab (EmMaj9)
        [5.56, N.E4, 0.72], [5.56, N.G4, 0.72], [5.56, N.B4, 0.72], [5.56, N.Eb5, 0.72], [5.56, N.Fs5, 0.72],
      ];
      riff.forEach(([t, f, d]) => {
        notes.push({ t, f, d, inst: t >= 5.5 ? 'brass' : 'guitar', v: 1.05 });
      });
      return { notes, durationSec: 6.4 };
    }
  }
}

function scheduleVoice(
  ctx: AudioContext,
  master: AudioNode,
  now: number,
  ev: NoteEvent
) {
  const start = now + ev.t;
  const vol = (ev.v ?? 1) * 0.13;

  if (ev.inst === 'anvil') {
    // Metallic clang: inharmonic FM/triad partials + crisp noise transient
    const partials = [1, 1.58, 2.31, 3.47];
    partials.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(ev.f * ratio, start);
      const peak = (vol * 0.55) / (idx + 1);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + ev.d * (1.2 - idx * 0.15));
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + ev.d + 0.08);
    });
    return;
  }

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  let attack = 0.02;
  let releasePad = 0.06;

  switch (ev.inst) {
    case 'brass':
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1650, start);
      filter.frequency.exponentialRampToValueAtTime(950, start + ev.d);
      attack = 0.03;
      break;
    case 'strings':
      osc.type = 'sawtooth';
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(Math.min(3400, ev.f * 1.4), start);
      filter.Q.setValueAtTime(1.4, start);
      attack = 0.012;
      break;
    case 'cello':
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, start);
      attack = 0.025;
      break;
    case 'piano':
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, start);
      filter.frequency.exponentialRampToValueAtTime(700, start + ev.d);
      attack = 0.008;
      break;
    case 'celesta':
    case 'bell': {
      osc.type = 'sine';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(5200, start);
      attack = 0.006;
      releasePad = 0.14;
      // Add subtle sparkling overtone
      const overtone = ctx.createOscillator();
      const overGain = ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(ev.f * (ev.inst === 'bell' ? 2.756 : 2), start);
      overGain.gain.setValueAtTime(0.0001, start);
      overGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * 0.35), start + 0.005);
      overGain.gain.exponentialRampToValueAtTime(0.0001, start + ev.d * 0.75);
      overtone.connect(overGain);
      overGain.connect(master);
      overtone.start(start);
      overtone.stop(start + ev.d + 0.08);
      break;
    }
    case 'whistle':
      osc.type = 'sine';
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(ev.f, start);
      filter.Q.setValueAtTime(3.0, start);
      attack = 0.025;
      break;
    case 'guitar':
      osc.type = 'sawtooth';
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1350, start);
      filter.Q.setValueAtTime(1.8, start);
      attack = 0.006;
      break;
    case 'sax':
      osc.type = 'sawtooth';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1300, start);
      filter.Q.setValueAtTime(2.6, start);
      attack = 0.03;
      break;
    case 'synth':
    default:
      osc.type = 'square';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1900, start);
      attack = 0.015;
      break;
  }

  osc.frequency.setValueAtTime(ev.f, start);
  if (ev.fEnd) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, ev.fEnd), start + ev.d);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + ev.d + releasePad);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(master);

  osc.start(start);
  osc.stop(start + ev.d + releasePad + 0.04);
}

let activeStop: (() => void) | null = null;

export function stopMovieSoundClip() {
  if (activeStop) {
    activeStop();
    activeStop = null;
  }
}

export function playMovieSoundClip(
  soundId: string,
  onEnded?: () => void
): MovieSoundPlayback {
  stopMovieSoundClip();
  unlockAudio();

  const { notes, durationSec } = getClipScore(soundId);
  const durationMs = Math.round(durationSec * 1000);

  if (isAudioMuted()) {
    return { stop: () => {}, durationMs };
  }

  const ctx = getSharedAudioContext();
  if (!ctx) {
    return { stop: () => {}, durationMs };
  }

  const now = ctx.currentTime + 0.03;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.92, now);
  master.connect(ctx.destination);

  notes.forEach((ev) => scheduleVoice(ctx, master, now, ev));

  let stopped = false;
  const endTimer = setTimeout(() => {
    if (!stopped) {
      stopped = true;
      if (activeStop === stop) {
        activeStop = null;
        registerActiveMovieClipStop(null);
      }
      onEnded?.();
    }
  }, durationMs + 120);

  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(endTimer);
    try {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(0.0001, t, 0.025);
    } catch {
      // Ignore audio teardown errors
    }
    if (activeStop === stop) {
      activeStop = null;
      registerActiveMovieClipStop(null);
    }
  };

  activeStop = stop;
  registerActiveMovieClipStop(stop);

  return { stop, durationMs };
}
