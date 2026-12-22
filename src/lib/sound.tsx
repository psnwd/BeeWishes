import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DEFAULT_SOUND_VOLUME, getSoundSetting, getVolumeSetting, storeSoundSetting, storeVolumeSetting } from './storage';
import { setMusicAnalyser } from './musicAnalyser';
import type { MusicTrack } from '../types';

type Chime = 'tap' | 'success' | 'open' | 'error' | 'sparkle';

export interface MusicState {
  /** Tracks chosen for the current tree, in play order (max 3). */
  playlist: MusicTrack[];
  index: number;
  current: MusicTrack | null;
  playing: boolean;
  /** Set (or clear) the current tree's playlist. Called by the tree page. */
  setPlaylist: (tracks: MusicTrack[]) => void;
  /** Play / pause the playlist (turning sound on if needed). */
  toggle: () => void;
  next: () => void;
  prev: () => void;
}

interface SoundValue {
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  toggle: () => void;
  /** Master volume 0..1 shared by the music, the ambient pad and the chimes. */
  volume: number;
  setVolume: (volume: number) => void;
  play: (kind: Chime) => void;
  music: MusicState;
}

const SoundContext = createContext<SoundValue | null>(null);

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
/** Track transitions: fade-in after a change, fade-out over the last second, quick dip for manual skips. */
const MUSIC_FADE_IN = 0.5;
const MUSIC_END_FADE = 1.1;
const SWITCH_FADE_OUT = 0.22;

export function SoundProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState<boolean>(() => getSoundSetting());
  const [volume, setVolumeState] = useState<number>(() => getVolumeSetting());
  const [playlist, setPlaylistState] = useState<MusicTrack[]>([]);
  const [trackIndex, setTrackIndex] = useState(0);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const ambientRef = useRef<{ stop: () => void } | null>(null);
  const timerRef = useRef<number | null>(null);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  // Last non-zero level, so unmuting after sliding to 0 restores a sensible volume.
  const lastVolumeRef = useRef(volume > 0.001 ? volume : DEFAULT_SOUND_VOLUME);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const playlistRef = useRef<MusicTrack[]>([]);
  const indexRef = useRef(0);
  const errorStreakRef = useRef(0);
  const stepTrackRef = useRef<(delta: number) => void>(() => {});
  const musicPlayingRef = useRef(false);
  musicPlayingRef.current = musicPlaying;
  // True when playback was paused only because the volume slider hit 0.
  const zeroPausedRef = useRef(false);
  // Smooth track transitions: end-of-song fade armed, pending crossfade switch, delayed pause.
  const endFadeArmedRef = useRef(false);
  const pendingSwitchRef = useRef<number | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  // Fade-in waits for the 'playing' event so it starts when the song is really
  // audible (even if CDN buffering delayed it), never before.
  const fadeInPendingRef = useRef(false);
  // Pending AudioContext suspend (cancel it if sound is turned back on quickly).
  const suspendTimerRef = useRef<number | null>(null);
  // Hidden preload of the next track so auto-next / skip switches start at once.
  const preloadRef = useRef<HTMLAudioElement | null>(null);

  const ensureContext = useCallback(() => {
    if (ctxRef.current) return ctxRef.current;
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0.0001;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 20;
    comp.ratio.value = 4;
    master.connect(comp);
    comp.connect(ctx.destination);
    ctxRef.current = ctx;
    masterRef.current = master;
    return ctx;
  }, []);

  const bell = useCallback((ctx: AudioContext, dest: AudioNode, freq: number, when: number, dur: number, gain: number) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.76, when);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, when);
    g2.gain.exponentialRampToValueAtTime(gain * 0.22, when + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + dur * 0.45);
    osc.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.05);
    osc2.start(when);
    osc2.stop(when + dur + 0.05);
  }, []);

  const startAmbient = useCallback(() => {
    const ctx = ensureContext();
    const master = masterRef.current;
    if (!ctx || !master || ambientRef.current) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    // Gentle fade-in to the user's master volume (never a full-blast jump).
    master.gain.exponentialRampToValueAtTime(Math.max(0.0001, volumeRef.current), now + 1.4);

    const bus = ctx.createGain();
    bus.gain.value = 0.5;
    bus.connect(master);

    // Warm, breathing pad.
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 520;
    padFilter.Q.value = 0.4;
    padFilter.connect(bus);

    const padGain = ctx.createGain();
    padGain.gain.value = 0.055;
    padGain.connect(padFilter);

    const padFreqs = [65.41, 98.0, 130.81, 196.0, 261.63];
    const oscs: OscillatorNode[] = [];
    padFreqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (i - 2) * 3.5;
      const g = ctx.createGain();
      g.gain.value = 0.22 / (i + 1);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.045 + i * 0.017;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.1;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      osc.connect(g);
      g.connect(padGain);
      osc.start();
      lfo.start();
      oscs.push(osc, lfo);
    });

    // Soft winter air.
    const noiseLen = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < noiseLen; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 640;
    band.Q.value = 0.55;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.09;
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(bus);
    noise.start();

    // Occasional distant bells.
    const scheduleBell = () => {
      const c = ctxRef.current;
      const m = masterRef.current;
      if (!c || !m || !enabledRef.current) return;
      const freq = PENTATONIC[Math.floor(Math.random() * 5)];
      bell(c, m, freq, c.currentTime + 0.04, 3.4, 0.028);
      if (Math.random() > 0.55) {
        const other = PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)];
        bell(c, m, other, c.currentTime + 0.52, 3.0, 0.018);
      }
      timerRef.current = window.setTimeout(scheduleBell, 2600 + Math.random() * 3800);
    };
    timerRef.current = window.setTimeout(scheduleBell, 1800);

    ambientRef.current = {
      stop: () => {
        if (timerRef.current) window.clearTimeout(timerRef.current);
        timerRef.current = null;
        const t = ctx.currentTime;
        master.gain.cancelScheduledValues(t);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
        master.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        window.setTimeout(() => {
          oscs.forEach((o) => {
            try {
              o.stop();
            } catch {
              /* ignore */
            }
          });
          try {
            noise.stop();
          } catch {
            /* ignore */
          }
          try {
            bus.disconnect();
          } catch {
            /* ignore */
          }
        }, 650);
      },
    };
  }, [bell, ensureContext]);

  const stopAmbient = useCallback(() => {
    ambientRef.current?.stop();
    ambientRef.current = null;
  }, []);

  /* ------------------------------- Music player ------------------------------ */

  const ensureAudio = useCallback(() => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.preload = 'none';
    // Needed so the CDN audio can be read by the Web Audio analyser (utfs.io sends ACAO: *).
    audio.crossOrigin = 'anonymous';
    audio.volume = 1;
    audio.addEventListener('playing', () => {
      errorStreakRef.current = 0;
      if (fadeInPendingRef.current) {
        fadeInPendingRef.current = false;
        const ctx = ctxRef.current;
        const gain = musicGainRef.current?.gain;
        if (ctx && gain) {
          const now = ctx.currentTime;
          gain.cancelScheduledValues(now);
          gain.setValueAtTime(0.0001, now);
          gain.linearRampToValueAtTime(Math.max(0.0001, volumeRef.current), now + MUSIC_FADE_IN);
        }
      }
      setMusicPlaying(true);
    });
    audio.addEventListener('play', () => {
      zeroPausedRef.current = false;
      endFadeArmedRef.current = false;
      setMusicPlaying(true);
    });
    audio.addEventListener('pause', () => setMusicPlaying(false));
    audio.addEventListener('ended', () => {
      endFadeArmedRef.current = false;
      if (enabledRef.current && playlistRef.current.length) stepTrackRef.current(1);
    });
    audio.addEventListener('error', () => {
      // Skip a broken track, but stop instead of looping forever if none work.
      errorStreakRef.current += 1;
      const len = playlistRef.current.length;
      if (enabledRef.current && len > 1 && errorStreakRef.current < len) stepTrackRef.current(1);
    });
    // Fade the current song out over its last moments so the switch to the next
    // track is a smooth dip instead of a hard cut at the file boundary.
    audio.addEventListener('timeupdate', () => {
      const ctx = ctxRef.current;
      const gain = musicGainRef.current?.gain;
      if (!ctx || !gain || audio.paused) return;
      const dur = audio.duration;
      if (!Number.isFinite(dur) || dur <= 0) return;
      const remaining = dur - audio.currentTime;
      const target = Math.max(0.0001, volumeRef.current);
      if (remaining > 0.05 && remaining <= MUSIC_END_FADE) {
        if (!endFadeArmedRef.current) {
          endFadeArmedRef.current = true;
          const now = ctx.currentTime;
          gain.cancelScheduledValues(now);
          gain.setValueAtTime(Math.max(0.0001, gain.value), now);
          gain.linearRampToValueAtTime(0.0001, now + remaining);
        }
      } else if (remaining > MUSIC_END_FADE + 0.25 && endFadeArmedRef.current) {
        // Seeking back near the start cancels the end fade.
        endFadeArmedRef.current = false;
        const now = ctx.currentTime;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(Math.max(0.0001, gain.value), now);
        gain.linearRampToValueAtTime(target, now + 0.15);
      }
    });

    // Route the song through an AnalyserNode so the sound box can follow the
    // real bass / mids / highs of the playing track. Falls back to plain audio
    // (element volume) if Web Audio is unavailable or CORS blocks the stream.
    try {
      const ctx = ensureContext();
      if (ctx) {
        const source = ctx.createMediaElementSource(audio);
        const gain = ctx.createGain();
        gain.gain.value = Math.max(0.0001, volumeRef.current);
        // Dynamics compressor evens out quiet and loud parts of songs, so the
        // bed stays comfortable even when a track is mastered loudly.
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 14;
        comp.ratio.value = 3.5;
        comp.attack.value = 0.005;
        comp.release.value = 0.25;
        const analyser = ctx.createAnalyser();
        // 2048-point FFT gives ~23 Hz bins, enough to resolve real bass notes
        // and kicks in the 35–160 Hz band instead of smearing bins 1–3 together.
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.55;
        // Analysis tap sits BEFORE the volume gain so the sound-box animation
        // follows the song itself, not the listening level.
        source.connect(analyser);
        analyser.connect(gain);
        gain.connect(comp);
        comp.connect(ctx.destination);
        musicGainRef.current = gain;
        analyserRef.current = analyser;
        setMusicAnalyser(analyser);
      } else {
        audio.volume = volumeRef.current;
      }
    } catch {
      audio.volume = volumeRef.current;
    }

    audioRef.current = audio;
    return audio;
  }, [ensureContext]);

  const pauseMusic = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  /** Warm the HTTP cache with the next playlist track (preload only, no playback). */
  const preloadNext = useCallback((index: number) => {
    const list = playlistRef.current;
    if (list.length < 2) return;
    const url = list[(index + 1) % list.length].url;
    if (!url || preloadRef.current?.src === url) return;
    try {
      const prev = preloadRef.current;
      if (prev) {
        prev.removeAttribute('src');
        prev.load();
      }
      const pre = new Audio();
      pre.preload = 'auto';
      pre.crossOrigin = 'anonymous';
      pre.src = url;
      preloadRef.current = pre;
    } catch {
      /* ignore */
    }
  }, []);

  const playIndex = useCallback(
    (index: number, opts?: { fade?: boolean }) => {
      const list = playlistRef.current;
      if (!list.length) return;
      if (pendingSwitchRef.current) {
        window.clearTimeout(pendingSwitchRef.current);
        pendingSwitchRef.current = null;
      }
      if (pauseTimerRef.current) {
        window.clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      if (suspendTimerRef.current) {
        window.clearTimeout(suspendTimerRef.current);
        suspendTimerRef.current = null;
      }
      const len = list.length;
      const idx = ((index % len) + len) % len;
      indexRef.current = idx;
      setTrackIndex(idx);
      zeroPausedRef.current = false;
      const audio = ensureAudio();
      const ctx = ctxRef.current;
      if (ctx && ctx.state === 'suspended') void ctx.resume();
      const src = list[idx].url;
      const gain = musicGainRef.current?.gain;

      const startTrack = () => {
        if (audio.src !== src) {
          audio.src = src;
          errorStreakRef.current = 0;
          endFadeArmedRef.current = false;
          // Start silent; the 'playing' handler fades the new song in softly as
          // soon as it is really audible, so a new track never jolts the visitor.
          if (ctx && gain) {
            const now = ctx.currentTime;
            gain.cancelScheduledValues(now);
            gain.setValueAtTime(0.0001, now);
          }
          fadeInPendingRef.current = true;
        } else {
          // Same track again (resume after pause, or looping a single song).
          fadeInPendingRef.current = false;
          if (ctx && gain) {
            const target = Math.max(0.0001, volumeRef.current);
            if (gain.value < target - 0.01) {
              const now = ctx.currentTime;
              gain.cancelScheduledValues(now);
              gain.setValueAtTime(Math.max(0.0001, gain.value), now);
              gain.linearRampToValueAtTime(target, now + (audio.ended ? MUSIC_FADE_IN : 0.25));
            }
          }
        }
        // Warm the next track while this one plays: auto-next and skips then
        // switch instantly instead of waiting for the CDN.
        preloadNext(idx);
        void audio.play().catch(() => {
          /* Autoplay blocked: the gesture listener in the effect retries. */
        });
      };

      // Manual skip while a song is audible: dip the current song out, then swap
      // and fade the next one in. (End-of-song skips are already faded out.)
      if (opts?.fade && ctx && gain && !audio.paused && !audio.ended && audio.src !== src) {
        endFadeArmedRef.current = false;
        const now = ctx.currentTime;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(Math.max(0.0001, gain.value), now);
        gain.linearRampToValueAtTime(0.0001, now + SWITCH_FADE_OUT);
        pendingSwitchRef.current = window.setTimeout(() => {
          pendingSwitchRef.current = null;
          startTrack();
        }, SWITCH_FADE_OUT * 1000 + 10);
        return;
      }
      startTrack();
    },
    [ensureAudio, preloadNext],
  );

  /** Push the master volume to whichever audio nodes currently exist. */
  const applyVolume = useCallback((v: number, immediate = false) => {
    const ctx = ctxRef.current;
    const level = Math.max(0.0001, v);
    const gain = musicGainRef.current?.gain;
    if (gain && ctx) {
      if (immediate) {
        gain.value = level;
      } else {
        gain.cancelScheduledValues(ctx.currentTime);
        gain.setTargetAtTime(level, ctx.currentTime, 0.05);
        // If an end-of-song fade was scheduled, let timeupdate arm it again
        // with the new target level.
        endFadeArmedRef.current = false;
      }
    }
    const audio = audioRef.current;
    if (audio && !musicGainRef.current) audio.volume = v;
    const master = masterRef.current?.gain;
    if (master && ctx && ambientRef.current) {
      if (immediate) {
        master.value = level;
      } else {
        master.cancelScheduledValues(ctx.currentTime);
        master.setTargetAtTime(level, ctx.currentTime, 0.06);
      }
    }
  }, []);

  const setEnabled = useCallback(
    (on: boolean) => {
      setEnabledState(on);
      storeSoundSetting(on);
      enabledRef.current = on;
      const hasMusic = playlistRef.current.length > 0;
      if (on) {
        // Cancel a pending "suspend after mute" so quick mute → unmute keeps audio running.
        if (suspendTimerRef.current) {
          window.clearTimeout(suspendTimerRef.current);
          suspendTimerRef.current = null;
        }
        // If the slider is at 0, unmuting restores the last comfortable level
        // instead of coming back silent.
        if (volumeRef.current <= 0.001) {
          const restored = Math.max(0.05, Math.min(1, lastVolumeRef.current || DEFAULT_SOUND_VOLUME));
          volumeRef.current = restored;
          setVolumeState(restored);
          storeVolumeSetting(restored);
          applyVolume(restored, true);
        }
        const ctx = ensureContext();
        if (ctx?.state === 'suspended') void ctx.resume();
        if (hasMusic) {
          // A tree's chosen music replaces the ambient pad.
          stopAmbient();
          playIndex(indexRef.current);
          return;
        }
        startAmbient();
        // Little opening flourish.
        const c = ctxRef.current;
        const m = masterRef.current;
        if (c && m) {
          const t = c.currentTime + 0.05;
          bell(c, m, 783.99, t, 1.6, 0.07);
          bell(c, m, 1046.5, t + 0.09, 1.8, 0.055);
        }
      } else {
        stopAmbient();
        pauseMusic();
        const ctx = ctxRef.current;
        if (ctx && ctx.state === 'running') {
          if (suspendTimerRef.current) window.clearTimeout(suspendTimerRef.current);
          suspendTimerRef.current = window.setTimeout(() => {
            suspendTimerRef.current = null;
            if (!enabledRef.current) void ctxRef.current?.suspend();
          }, 700);
        }
      }
    },
    [bell, ensureContext, startAmbient, stopAmbient, playIndex, pauseMusic, applyVolume],
  );

  const setVolume = useCallback(
    (raw: number) => {
      const v = Math.max(0, Math.min(1, Math.round((Number.isFinite(raw) ? raw : 0) * 100) / 100));
      volumeRef.current = v;
      if (v > 0.001) lastVolumeRef.current = v;
      setVolumeState(v);
      storeVolumeSetting(v);
      applyVolume(v);
      const audio = audioRef.current;
      if (v <= 0.001) {
        // At zero, stop the stream instead of playing silent audio; raising the
        // slider later resumes exactly where it left off.
        if (enabledRef.current && audio && !audio.paused) {
          audio.pause();
          zeroPausedRef.current = true;
        }
      } else if (!enabledRef.current) {
        // Raising the slider while muted is an explicit "I want to hear it".
        setEnabled(true);
      } else if (zeroPausedRef.current) {
        zeroPausedRef.current = false;
        if (playlistRef.current.length) playIndex(indexRef.current);
      }
    },
    [applyVolume, setEnabled, playIndex],
  );

  /** Move to another playlist track; starts playback (and sound) if needed. */
  const stepTrack = useCallback(
    (delta: number) => {
      const list = playlistRef.current;
      if (!list.length) return;
      const len = list.length;
      const idx = (((indexRef.current + delta) % len) + len) % len;
      if (!enabledRef.current || volumeRef.current <= 0.001) {
        indexRef.current = idx;
        setTrackIndex(idx);
        setEnabled(true);
      } else {
        playIndex(idx, { fade: true });
      }
    },
    [playIndex, setEnabled],
  );
  stepTrackRef.current = stepTrack;

  const setPlaylist = useCallback(
    (tracks: MusicTrack[]) => {
      const next = Array.isArray(tracks) ? tracks : [];
      const prev = playlistRef.current;
      const same = prev.length === next.length && prev.every((t, i) => t.id === next[i].id && t.url === next[i].url);
      if (same) return;
      playlistRef.current = next;
      setPlaylistState(next);
      indexRef.current = 0;
      setTrackIndex(0);
      errorStreakRef.current = 0;
      zeroPausedRef.current = false;
      endFadeArmedRef.current = false;
      fadeInPendingRef.current = false;
      if (pendingSwitchRef.current) {
        window.clearTimeout(pendingSwitchRef.current);
        pendingSwitchRef.current = null;
      }
      if (pauseTimerRef.current) {
        window.clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      const audio = audioRef.current;
      if (!next.length) {
        if (audio) {
          audio.pause();
          audio.removeAttribute('src');
          audio.load();
        }
        if (preloadRef.current) {
          preloadRef.current.removeAttribute('src');
          preloadRef.current.load();
          preloadRef.current = null;
        }
        setMusicPlaying(false);
        return;
      }
      if (enabledRef.current) {
        // A playlist replaces the ambient pad (it may have started before the
        // library finished loading).
        stopAmbient();
        playIndex(0);
      } else {
        audio?.pause();
      }
    },
    [playIndex, stopAmbient],
  );

  const toggleMusic = useCallback(() => {
    if (!playlistRef.current.length) return;
    if (enabledRef.current && volumeRef.current <= 0.001) {
      // Dock play at volume 0 restores a comfortable level instead of staying silent.
      setVolume(lastVolumeRef.current || DEFAULT_SOUND_VOLUME);
      return;
    }
    const audio = audioRef.current;
    if (enabledRef.current && audio && !audio.paused) {
      endFadeArmedRef.current = false;
      const ctx = ctxRef.current;
      const gain = musicGainRef.current?.gain;
      if (ctx && gain) {
        // Short fade before pausing so the stop feels soft, not chopped.
        const now = ctx.currentTime;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(Math.max(0.0001, gain.value), now);
        gain.linearRampToValueAtTime(0.0001, now + 0.16);
        if (pauseTimerRef.current) window.clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = window.setTimeout(() => {
          pauseTimerRef.current = null;
          audioRef.current?.pause();
        }, 170);
      } else {
        audio.pause();
      }
      return;
    }
    if (!enabledRef.current) {
      setEnabled(true);
      return;
    }
    playIndex(indexRef.current);
  }, [setEnabled, playIndex, setVolume]);

  const nextTrack = useCallback(() => stepTrack(1), [stepTrack]);
  const prevTrack = useCallback(() => stepTrack(-1), [stepTrack]);

  const toggle = useCallback(() => {
    const audible = enabledRef.current && volumeRef.current > 0.001;
    if (audible) {
      setEnabled(false);
    } else if (!enabledRef.current) {
      setEnabled(true);
    } else {
      // Sound is on but the slider sits at 0: restore the last comfortable level.
      setVolume(lastVolumeRef.current || DEFAULT_SOUND_VOLUME);
    }
  }, [setEnabled, setVolume]);

  const play = useCallback(
    (kind: Chime) => {
      if (!enabledRef.current) return;
      const ctx = ensureContext();
      const master = masterRef.current;
      if (!ctx || !master) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const t = ctx.currentTime + 0.02;
      if (kind === 'tap') {
        bell(ctx, master, 880, t, 0.7, 0.05);
      } else if (kind === 'success') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(ctx, master, f, t + i * 0.075, 1.8, 0.075));
      } else if (kind === 'sparkle') {
        [783.99, 987.77, 1318.51].forEach((f, i) => bell(ctx, master, f, t + i * 0.06, 1.4, 0.05));
      } else if (kind === 'open') {
        [659.25, 783.99, 987.77, 1318.51, 1567.98].forEach((f, i) => bell(ctx, master, f, t + i * 0.085, 2.6, 0.08));
      } else if (kind === 'error') {
        bell(ctx, master, 196, t, 0.35, 0.06);
        bell(ctx, master, 220, t + 0.06, 0.35, 0.04);
      }
    },
    [bell, ensureContext],
  );

  // If sound was saved as on, resume on the first gesture (browser autoplay rules).
  // With a tree playlist, the chosen music plays; otherwise the ambient pad does.
  useEffect(() => {
    if (!enabled) return;
    if (playlist.length > 0) {
      const audio = ensureAudio();
      const attempt = () => {
        if (enabledRef.current && playlistRef.current.length) playIndex(indexRef.current);
      };
      if (audio.paused) attempt();
      const wake = () => {
        attempt();
        window.removeEventListener('pointerdown', wake, true);
        window.removeEventListener('keydown', wake, true);
      };
      window.addEventListener('pointerdown', wake, true);
      window.addEventListener('keydown', wake, true);
      return () => {
        window.removeEventListener('pointerdown', wake, true);
        window.removeEventListener('keydown', wake, true);
      };
    }
    const c = ensureContext();
    if (c?.state === 'running') {
      startAmbient();
      return;
    }
    const wake = () => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      void ctx.resume().then(() => {
        if (enabledRef.current && playlistRef.current.length === 0) startAmbient();
      });
      window.removeEventListener('pointerdown', wake, true);
      window.removeEventListener('keydown', wake, true);
    };
    window.addEventListener('pointerdown', wake, true);
    window.addEventListener('keydown', wake, true);
    return () => {
      window.removeEventListener('pointerdown', wake, true);
      window.removeEventListener('keydown', wake, true);
    };
  }, [enabled, playlist, ensureAudio, ensureContext, startAmbient, playIndex]);

  useEffect(
    () => () => {
      stopAmbient();
      if (pendingSwitchRef.current) window.clearTimeout(pendingSwitchRef.current);
      if (pauseTimerRef.current) window.clearTimeout(pauseTimerRef.current);
      if (suspendTimerRef.current) window.clearTimeout(suspendTimerRef.current);
      pendingSwitchRef.current = null;
      pauseTimerRef.current = null;
      suspendTimerRef.current = null;
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      }
      if (preloadRef.current) {
        preloadRef.current.removeAttribute('src');
        preloadRef.current.load();
        preloadRef.current = null;
      }
      setMusicAnalyser(null);
      analyserRef.current = null;
      musicGainRef.current = null;
      try {
        void ctxRef.current?.close();
      } catch {
        /* ignore */
      }
      ctxRef.current = null;
      masterRef.current = null;
    },
    [stopAmbient],
  );

  const music = useMemo<MusicState>(
    () => ({
      playlist,
      index: trackIndex,
      current: playlist[trackIndex] ?? playlist[0] ?? null,
      playing: musicPlaying,
      setPlaylist,
      toggle: toggleMusic,
      next: nextTrack,
      prev: prevTrack,
    }),
    [playlist, trackIndex, musicPlaying, setPlaylist, toggleMusic, nextTrack, prevTrack],
  );

  const value = useMemo<SoundValue>(
    () => ({ enabled, setEnabled, toggle, volume, setVolume, play, music }),
    [enabled, setEnabled, toggle, volume, setVolume, play, music],
  );
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound(): SoundValue {
  const ctx = useContext(SoundContext);
  if (!ctx) throw new Error('useSound must be used inside SoundProvider');
  return ctx;
}
