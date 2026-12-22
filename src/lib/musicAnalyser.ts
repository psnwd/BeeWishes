/**
 * Real-time spectrum bridge between the playing tree music and the 3D scene.
 *
 * The tree's `<audio>` element is routed through a Web Audio AnalyserNode in
 * `sound.tsx` BEFORE the volume gain, so the analysis follows the song itself
 * (not the listening level). `readMusicAnalysis()` returns band energies
 * (bass / mid / treble), an overall loudness level, a bass "punch" envelope
 * derived from low-band spectral flux (kick / bass-note attacks) and six
 * log-spaced spectrum bars. One object is reused every frame — no allocations.
 */

export const MUSIC_BAND_COUNT = 6;

const analysis = {
  active: false,
  level: 0,
  bass: 0,
  mid: 0,
  treble: 0,
  /** 0..1 transient envelope: spikes on bass hits / kicks, decays smoothly. */
  punch: 0,
  bars: new Float32Array(MUSIC_BAND_COUNT),
};

let analyser: AnalyserNode | null = null;
let freqData: Uint8Array | null = null;
let timeData: Float32Array | null = null;
let prevBass = 0;
let lastTime = 0;
let punch = 0;

export type MusicAnalysis = typeof analysis;

function reset() {
  analysis.active = false;
  analysis.level = 0;
  analysis.bass = 0;
  analysis.mid = 0;
  analysis.treble = 0;
  analysis.punch = 0;
  analysis.bars.fill(0);
  prevBass = 0;
  punch = 0;
  lastTime = 0;
}

/** Install (or clear) the analyser created with the tree's music audio graph. */
export function setMusicAnalyser(node: AnalyserNode | null) {
  analyser = node;
  freqData = node ? new Uint8Array(node.frequencyBinCount) : null;
  timeData = node ? new Float32Array(node.fftSize) : null;
  reset();
}

export function hasMusicAnalyser(): boolean {
  return analyser !== null;
}

/** Read the current audio spectrum (values 0..1). Safe to call every frame. */
export function readMusicAnalysis(): MusicAnalysis {
  const a = analyser;
  const data = freqData;
  const wave = timeData;
  if (!a || !data || !wave) {
    reset();
    return analysis;
  }
  a.getByteFrequencyData(data as any);
  a.getFloatTimeDomainData(wave as any);

  const nyq = a.context.sampleRate / 2;
  const binHz = nyq / data.length;

  // RMS of the FFT magnitudes across a frequency band (0..1). Using RMS
  // instead of a plain average keeps the energy of the strongest bins visible
  // and makes kick attacks stand out clearly.
  const band = (f0: number, f1: number): number => {
    const b0 = Math.max(1, Math.min(data.length - 1, Math.round(f0 / binHz)));
    const b1 = Math.max(b0, Math.min(data.length - 1, Math.round(f1 / binHz)));
    let sum = 0;
    for (let i = b0; i <= b1; i += 1) {
      const v = data[i] / 255;
      sum += v * v;
    }
    return Math.sqrt(sum / (b1 - b0 + 1));
  };

  // Instantaneous waveform RMS: the true loudness envelope of the track.
  let sumSq = 0;
  for (let i = 0; i < wave.length; i += 1) sumSq += wave[i] * wave[i];
  const rms = Math.sqrt(sumSq / wave.length);

  // 35–160 Hz covers bass notes and kick drums; with fftSize 2048 (~21–23 Hz
  // bins) this is ~6–7 bins, enough to really follow bass lines.
  const bass = band(35, 160);
  const mid = band(160, 1600);
  const treble = band(1600, 10000);

  // Bass punch: positive flux of the low band with fast attack / slow decay.
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const dt = lastTime ? Math.min(0.1, Math.max(0.001, (nowMs - lastTime) / 1000)) : 0.016;
  lastTime = nowMs;
  const flux = bass - prevBass;
  prevBass = bass;
  punch *= Math.exp(-dt * 7.5);
  if (flux > 0) punch = Math.max(punch, Math.min(1, flux * 7.5));
  if (punch < 0.002) punch = 0;

  // Six log-spaced bands from 35 Hz to 12 kHz: bar 0 follows the bass,
  // bar 5 follows the highs, mirroring how an equalizer display reads a song.
  const fMin = 35;
  const fMax = 12000;
  const ratio = fMax / fMin;
  for (let i = 0; i < MUSIC_BAND_COUNT; i += 1) {
    const f0 = fMin * Math.pow(ratio, i / MUSIC_BAND_COUNT);
    const f1 = fMin * Math.pow(ratio, (i + 1) / MUSIC_BAND_COUNT);
    analysis.bars[i] = band(f0, f1);
  }

  analysis.bass = bass;
  analysis.mid = mid;
  analysis.treble = treble;
  analysis.punch = punch;
  analysis.level = Math.min(1, rms * 2.4);
  analysis.active = rms > 0.004 || bass > 0.012 || mid > 0.012;
  return analysis;
}
