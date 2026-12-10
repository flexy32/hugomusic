import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public', 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

const SAMPLE_RATE = 22050;

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const byteRate = SAMPLE_RATE * 2;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(1, 22);  // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(byteRate, 28);
  buffer.writeUInt16LE(2, 32);  // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function synthesizeTrack({ filename, durationSec, bpm, chords, melody, style }) {
  const totalSamples = Math.floor(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  const beatSec = 60 / bpm;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const beat = t / beatSec;
    const bar = Math.floor(beat / 4);
    const chord = chords[bar % chords.length];
    const beatInBar = beat % 4;
    const step = Math.floor(beat * 2); // eighth note step

    // Pad / Chord layer with rich harmonics (covers 250Hz - 4kHz for EQ)
    let pad = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = midiToFreq(chord[c]);
      const phase = 2 * Math.PI * f * t;
      const swell = 0.72 + 0.28 * Math.sin(2 * Math.PI * (t / (beatSec * 4)) - Math.PI / 2);
      pad += (Math.sin(phase) * 0.6 + Math.sin(phase * 2) * 0.22 + Math.sin(phase * 3) * 0.08) * swell;
    }
    pad /= chord.length;

    // Deep sub-bass (covers 60Hz - 150Hz for EQ)
    const bassFreq = midiToFreq(chord[0] - 24);
    const bassEnv = style === 'pulse'
      ? Math.exp(-3.2 * (beatInBar % 1))
      : 0.7 + 0.3 * Math.sin(Math.PI * (beatInBar % 2));
    const bass = (Math.sin(2 * Math.PI * bassFreq * t) * 0.75 + Math.sin(4 * Math.PI * bassFreq * t) * 0.25) * bassEnv;

    // Arpeggio / Melody chime (covers 1kHz - 12kHz shimmer for EQ)
    const noteMidi = melody[step % melody.length];
    const noteFreq = midiToFreq(noteMidi);
    const stepPos = (beat * 2) % 1;
    const pluckEnv = Math.exp(-5.0 * stepPos) * Math.min(1, stepPos * 40);
    const lead =
      (Math.sin(2 * Math.PI * noteFreq * t) * 0.65 +
        Math.sin(2 * Math.PI * noteFreq * 2 * t) * 0.22 +
        Math.sin(2 * Math.PI * noteFreq * 4 * t) * 0.08) *
      pluckEnv;

    // Subtle soft hi-hat / air shimmer on offbeats for 12kHz band responsiveness
    const hatEnv = style === 'pulse' ? Math.exp(-26 * ((beat * 2) % 1)) : Math.exp(-32 * ((beat * 1) % 1));
    const pseudoNoise = Math.sin(i * 12.9898) * 43758.5453;
    const white = (pseudoNoise - Math.floor(pseudoNoise)) * 2 - 1;
    const air = white * hatEnv * (style === 'pulse' ? 0.09 : 0.04);

    // Master fade-in / fade-out
    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (durationSec - t) / 1.2);
    const mix = (pad * 0.36 + bass * 0.34 + lead * 0.28 + air) * fadeIn * fadeOut;

    samples[i] = Math.tanh(mix * 1.15) * 0.82;
  }

  writeWav(path.join(OUT_DIR, filename), samples);
}

const tracks = [
  {
    filename: 'neon-tide.wav',
    durationSec: 28,
    bpm: 92,
    chords: [
      [50, 57, 60, 64],
      [48, 55, 59, 62],
      [45, 52, 55, 60],
      [46, 53, 57, 60],
    ],
    melody: [69, 72, 74, 72, 67, 71, 74, 76, 64, 67, 72, 71, 69, 65, 69, 72],
    style: 'ambient',
  },
  {
    filename: 'solaris-drift.wav',
    durationSec: 28,
    bpm: 84,
    chords: [
      [53, 57, 60, 64],
      [55, 59, 62, 67],
      [52, 55, 59, 64],
      [48, 55, 60, 64],
    ],
    melody: [72, 76, 79, 76, 74, 79, 81, 79, 71, 74, 76, 79, 72, 74, 76, 72],
    style: 'ambient',
  },
  {
    filename: 'velvet-static.wav',
    durationSec: 26,
    bpm: 88,
    chords: [
      [45, 52, 55, 59],
      [43, 50, 53, 57],
      [41, 48, 52, 57],
      [40, 47, 52, 55],
    ],
    melody: [64, 67, 71, 67, 62, 65, 69, 65, 60, 64, 69, 67, 64, 67, 64, 59],
    style: 'ambient',
  },
  {
    filename: 'citrine-rush.wav',
    durationSec: 26,
    bpm: 122,
    chords: [
      [48, 55, 60, 64],
      [50, 57, 62, 65],
      [45, 52, 57, 60],
      [43, 50, 55, 59],
    ],
    melody: [72, 76, 79, 84, 79, 76, 74, 77, 81, 77, 72, 76, 79, 74, 71, 74],
    style: 'pulse',
  },
  {
    filename: 'glass-horizon.wav',
    durationSec: 30,
    bpm: 96,
    chords: [
      [55, 59, 62, 66],
      [52, 55, 59, 62],
      [48, 52, 55, 59],
      [50, 54, 57, 62],
    ],
    melody: [74, 78, 81, 79, 76, 79, 83, 79, 72, 76, 79, 78, 74, 78, 81, 74],
    style: 'ambient',
  },
  {
    filename: 'kinetic-pulse.wav',
    durationSec: 24,
    bpm: 128,
    chords: [
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [48, 55, 60, 64],
      [43, 50, 55, 59],
    ],
    melody: [69, 72, 76, 81, 77, 72, 69, 77, 79, 76, 72, 79, 74, 71, 67, 74],
    style: 'pulse',
  },
  {
    filename: 'sunlit-canopy.wav',
    durationSec: 28,
    bpm: 106,
    chords: [
      [50, 54, 57, 61],
      [47, 54, 57, 62],
      [55, 59, 62, 66],
      [52, 57, 61, 64],
    ],
    melody: [74, 78, 81, 85, 81, 78, 74, 79, 83, 79, 76, 81, 78, 74, 73, 76],
    style: 'pulse',
  },
  {
    filename: 'midnight-orbit.wav',
    durationSec: 30,
    bpm: 100,
    chords: [
      [43, 50, 55, 58],
      [46, 53, 58, 62],
      [41, 48, 53, 57],
      [48, 55, 58, 62],
    ],
    melody: [67, 70, 74, 79, 74, 70, 69, 72, 77, 74, 70, 67, 72, 75, 79, 74],
    style: 'ambient',
  },
  {
    filename: 'attinchey.wav',
    durationSec: 28,
    bpm: 104,
    chords: [
      [52, 56, 59, 63],
      [49, 53, 56, 61],
      [47, 51, 54, 59],
      [51, 54, 58, 63],
    ],
    melody: [76, 75, 71, 75, 76, 78, 75, 71, 73, 75, 76, 73, 71, 75, 78, 76],
    style: 'pulse',
  },
  // Spotify & Apple Music-inspired editorial catalog additions
  {
    filename: 'starlight-echo.wav',
    durationSec: 28,
    bpm: 118,
    chords: [
      [48, 55, 60, 64],
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
    ],
    melody: [72, 76, 79, 84, 83, 79, 76, 72, 74, 77, 81, 79, 76, 74, 72, 71],
    style: 'pulse',
  },
  {
    filename: 'crimson-highway.wav',
    durationSec: 26,
    bpm: 124,
    chords: [
      [45, 52, 57, 60],
      [48, 55, 60, 64],
      [43, 50, 55, 59],
      [41, 48, 53, 57],
    ],
    melody: [69, 72, 76, 79, 81, 79, 76, 72, 71, 74, 79, 76, 74, 72, 69, 67],
    style: 'pulse',
  },
  {
    filename: 'lofi-rain.wav',
    durationSec: 30,
    bpm: 74,
    chords: [
      [50, 53, 57, 60],
      [43, 47, 50, 55],
      [48, 52, 55, 59],
      [45, 48, 52, 55],
    ],
    melody: [69, 72, 74, 72, 67, 71, 72, 71, 67, 69, 72, 76, 74, 72, 69, 67],
    style: 'ambient',
  },
  {
    filename: 'matcha-clouds.wav',
    durationSec: 28,
    bpm: 78,
    chords: [
      [48, 52, 55, 59],
      [45, 48, 52, 57],
      [41, 45, 48, 52],
      [43, 47, 50, 55],
    ],
    melody: [71, 72, 76, 74, 72, 69, 72, 74, 76, 74, 72, 71, 69, 67, 71, 72],
    style: 'ambient',
  },
  {
    filename: 'silk-afterdark.wav',
    durationSec: 30,
    bpm: 86,
    chords: [
      [42, 49, 54, 57],
      [47, 54, 57, 61],
      [40, 47, 52, 55],
      [44, 51, 56, 59],
    ],
    melody: [66, 69, 73, 76, 74, 73, 69, 66, 68, 71, 76, 74, 71, 69, 66, 64],
    style: 'ambient',
  },
  {
    filename: 'moonlight-rnb.wav',
    durationSec: 28,
    bpm: 90,
    chords: [
      [44, 51, 56, 59],
      [49, 53, 56, 61],
      [42, 49, 54, 57],
      [47, 51, 54, 59],
    ],
    melody: [68, 71, 75, 76, 75, 73, 71, 68, 69, 73, 76, 75, 71, 68, 66, 68],
    style: 'ambient',
  },
  {
    filename: 'mint-frequency.wav',
    durationSec: 26,
    bpm: 126,
    chords: [
      [48, 55, 60, 63],
      [46, 53, 58, 62],
      [44, 51, 56, 60],
      [43, 50, 55, 58],
    ],
    melody: [72, 75, 79, 84, 82, 79, 75, 74, 72, 75, 79, 82, 79, 77, 75, 74],
    style: 'pulse',
  },
  {
    filename: 'hyper-chroma.wav',
    durationSec: 24,
    bpm: 132,
    chords: [
      [45, 52, 57, 60],
      [43, 50, 55, 59],
      [41, 48, 53, 57],
      [48, 55, 60, 64],
    ],
    melody: [72, 76, 81, 84, 79, 74, 79, 83, 77, 72, 77, 81, 84, 81, 79, 76],
    style: 'pulse',
  },
  {
    filename: 'ivory-etude.wav',
    durationSec: 30,
    bpm: 72,
    chords: [
      [48, 52, 55, 60],
      [43, 47, 50, 55],
      [45, 48, 52, 57],
      [41, 45, 48, 53],
    ],
    melody: [72, 76, 79, 76, 74, 79, 83, 79, 72, 76, 81, 76, 72, 77, 81, 77],
    style: 'ambient',
  },
  {
    filename: 'still-water.wav',
    durationSec: 30,
    bpm: 68,
    chords: [
      [50, 54, 57, 62],
      [47, 50, 54, 59],
      [43, 47, 50, 55],
      [45, 49, 52, 57],
    ],
    melody: [74, 78, 81, 78, 74, 76, 79, 76, 71, 74, 79, 74, 69, 73, 76, 73],
    style: 'ambient',
  },
  {
    filename: 'apex-808.wav',
    durationSec: 24,
    bpm: 138,
    chords: [
      [40, 47, 52, 55],
      [41, 48, 53, 57],
      [43, 50, 55, 59],
      [40, 47, 52, 55],
    ],
    melody: [64, 67, 72, 71, 64, 67, 74, 72, 67, 71, 76, 74, 64, 67, 71, 67],
    style: 'pulse',
  },
  {
    filename: 'iron-sprint.wav',
    durationSec: 24,
    bpm: 140,
    chords: [
      [45, 52, 57, 60],
      [43, 50, 55, 59],
      [41, 48, 53, 57],
      [40, 47, 52, 56],
    ],
    melody: [69, 72, 76, 81, 79, 76, 74, 71, 72, 76, 77, 74, 76, 79, 80, 76],
    style: 'pulse',
  },
  {
    filename: 'golden-coast.wav',
    durationSec: 28,
    bpm: 108,
    chords: [
      [48, 52, 55, 60],
      [41, 45, 48, 53],
      [45, 48, 52, 57],
      [43, 47, 50, 55],
    ],
    melody: [72, 74, 76, 79, 77, 76, 72, 69, 72, 76, 81, 79, 76, 74, 72, 74],
    style: 'pulse',
  },
  {
    filename: 'paper-kites.wav',
    durationSec: 28,
    bpm: 98,
    chords: [
      [55, 59, 62, 67],
      [50, 54, 57, 62],
      [52, 55, 59, 64],
      [48, 52, 55, 60],
    ],
    melody: [74, 79, 83, 79, 78, 81, 86, 81, 76, 79, 83, 79, 72, 76, 79, 76],
    style: 'ambient',
  },
  {
    filename: 'aurora-circuit.wav',
    durationSec: 26,
    bpm: 116,
    chords: [
      [47, 54, 59, 62],
      [43, 50, 55, 59],
      [50, 57, 62, 66],
      [45, 52, 57, 61],
    ],
    melody: [71, 74, 78, 83, 79, 76, 74, 71, 74, 78, 81, 86, 81, 78, 76, 73],
    style: 'pulse',
  },
  {
    filename: 'kasari.wav',
    durationSec: 28,
    bpm: 90,
    chords: [
      [45, 52, 57, 60],
      [41, 48, 53, 57],
      [48, 55, 60, 64],
      [43, 50, 55, 59],
    ],
    melody: [69, 72, 76, 74, 72, 69, 67, 69, 72, 76, 79, 76, 74, 72, 71, 69],
    style: 'ambient',
  },
];

for (const track of tracks) {
  synthesizeTrack(track);
}

console.log(`Generated ${tracks.length} audio tracks in ${OUT_DIR}`);
