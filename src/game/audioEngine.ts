import { DEFAULT_SONG_PATH, MEME_SOUNDS, MemeSoundId } from './constants';
import { loadSavedCustomSong, saveCustomSong } from './storage';

interface CustomMemeSound {
  objectUrl: string;
  fileName: string;
  audio: HTMLAudioElement;
}

export interface MemeSoundStatus {
  id: MemeSoundId;
  label: string;
  description: string;
  defaultLabel: string;
  activeLabel: string;
  isCustom: boolean;
}

/**
 * Audio engine combining:
 * 1. Persisted uploaded MP3 background song (IndexedDB) or `/theme.mp3` in `/public/`.
 * 2. Built-in Web Audio API spooky-Bollywood synth beat (Raag Bhairavi + tabla) fallback.
 * 3. Per-event `MEME_SOUNDS` slots supporting custom uploaded MP3s, static `/memeN.mp3`
 *    files, and energetic built-in defaults (boing, swoosh, boom, ghungroo, sad trombone).
 */
class HaveliAudioEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private songName = 'Synth Beat (Built-in)';
  private usingCustomTrack = false;
  private isMuted = false;
  private isPlayingMusic = false;
  private synthTimer: number | null = null;
  private step = 0;

  private customMemeSounds = new Map<MemeSoundId, CustomMemeSound>();
  private staticMemeAudio = new Map<MemeSoundId, HTMLAudioElement>();
  private probedLocalIds = new Set<MemeSoundId>();
  private lastPlayedAt = new Map<MemeSoundId, number>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getSongName(): string {
    return this.songName;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.audioEl) {
      this.audioEl.muted = muted;
    }
    if (muted) {
      this.stopSynthLoop();
    } else if (this.isPlayingMusic && !this.usingCustomTrack) {
      this.startSynthLoop();
    }
  }

  /**
   * Restore previously uploaded background song from IndexedDB on boot.
   */
  public async hydrateSavedSong(): Promise<string | null> {
    if (this.usingCustomTrack) return this.songName;
    const saved = await loadSavedCustomSong();
    if (!saved?.blob) return null;

    try {
      const objectUrl = URL.createObjectURL(saved.blob);
      const el = new Audio(objectUrl);
      el.loop = true;
      el.volume = 0.5;
      el.muted = this.isMuted;
      this.audioEl = el;
      this.customObjectUrl = objectUrl;
      this.usingCustomTrack = true;
      this.songName = saved.name || 'Custom Song';
      return this.songName;
    } catch {
      return null;
    }
  }

  public loadCustomSong(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const el = new Audio(objectUrl);
      el.loop = true;
      el.volume = 0.5;
      el.muted = this.isMuted;

      el.addEventListener(
        'canplaythrough',
        () => {
          this.stopMusic();
          if (this.customObjectUrl) {
            URL.revokeObjectURL(this.customObjectUrl);
          }
          this.audioEl = el;
          this.customObjectUrl = objectUrl;
          this.usingCustomTrack = true;
          this.songName = file.name.replace(/\.[^/.]+$/, '');
          void saveCustomSong(file);
          if (this.isPlayingMusic) {
            this.audioEl.play().catch(() => {});
          }
          resolve(this.songName);
        },
        { once: true }
      );

      el.addEventListener(
        'error',
        () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Could not play that audio file. Try an MP3 or WAV.'));
        },
        { once: true }
      );

      el.load();
    });
  }

  public applyCloudSong(
    source: { blob?: Blob; externalUrl?: string; name: string }
  ): void {
    const url = source.blob
      ? URL.createObjectURL(source.blob)
      : source.externalUrl || '';
    if (!url) return;

    const wasPlaying = this.isPlayingMusic;
    this.stopMusic();
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }

    const el = new Audio(url);
    el.loop = true;
    el.volume = 0.5;
    el.muted = this.isMuted;

    this.audioEl = el;
    if (source.blob) {
      this.customObjectUrl = url;
    }
    this.usingCustomTrack = true;
    this.songName = source.name;

    if (wasPlaying) {
      this.isPlayingMusic = true;
      el.play().catch(() => {
        if (!this.isMuted) this.startSynthLoop();
      });
    }
  }

  public applyCloudMemeSound(
    id: MemeSoundId,
    source: { blob?: Blob; externalUrl?: string; name: string }
  ): void {
    const url = source.blob
      ? URL.createObjectURL(source.blob)
      : source.externalUrl || '';
    if (!url) return;

    const prev = this.customMemeSounds.get(id);
    if (prev) {
      prev.audio.pause();
      if (prev.objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(prev.objectUrl);
      }
    }

    const def = MEME_SOUNDS.find((m) => m.id === id);
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.volume = def?.volume ?? 0.72;
    this.customMemeSounds.set(id, {
      objectUrl: url,
      fileName: source.name.slice(0, 28),
      audio,
    });
  }

  public startMusic(): void {
    this.isPlayingMusic = true;
    this.ensureContext();
    this.probeStaticMemeSoundsOnce();

    if (this.usingCustomTrack && this.audioEl) {
      this.stopSynthLoop();
      this.audioEl.muted = this.isMuted;
      this.audioEl.play().catch(() => {
        if (!this.isMuted) this.startSynthLoop();
      });
      return;
    }

    if (!this.audioEl) {
      const probe = new Audio(DEFAULT_SONG_PATH);
      probe.loop = true;
      probe.volume = 0.5;
      probe.muted = this.isMuted;

      probe.addEventListener(
        'canplaythrough',
        () => {
          if (!this.usingCustomTrack) {
            this.audioEl = probe;
            this.usingCustomTrack = true;
            this.songName = 'Theme Track';
            if (this.isPlayingMusic) {
              this.stopSynthLoop();
              probe.play().catch(() => {});
            }
          }
        },
        { once: true }
      );

      probe.addEventListener(
        'error',
        () => {
          if (this.isPlayingMusic && !this.isMuted && !this.usingCustomTrack) {
            this.startSynthLoop();
          }
        },
        { once: true }
      );

      if (!this.isMuted) {
        this.startSynthLoop();
      }
      probe.load();
    } else if (!this.isMuted) {
      this.startSynthLoop();
    }
  }

  public pauseMusic(): void {
    this.isPlayingMusic = false;
    this.stopSynthLoop();
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    this.stopSynthLoop();
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }
  }

  // ==================== MEME SOUNDS REGISTRY ====================

  private probeStaticMemeSoundsOnce(): void {
    for (const def of MEME_SOUNDS) {
      if (!def.file || this.probedLocalIds.has(def.id)) continue;
      this.probedLocalIds.add(def.id);
      const audio = new Audio(def.file);
      audio.preload = 'auto';
      audio.volume = def.volume;
      audio.addEventListener(
        'canplaythrough',
        () => {
          if (!this.customMemeSounds.has(def.id)) {
            this.staticMemeAudio.set(def.id, audio);
          }
        },
        { once: true }
      );
      audio.addEventListener('error', () => {
        // Silent fallback to built-in Web Audio meme SFX
      }, { once: true });
      audio.load();
    }
  }

  public getMemeSoundStatuses(): MemeSoundStatus[] {
    return MEME_SOUNDS.map((def) => {
      const custom = this.customMemeSounds.get(def.id);
      return {
        id: def.id,
        label: def.label,
        description: def.description,
        defaultLabel: def.defaultLabel,
        activeLabel: custom
          ? custom.fileName
          : this.staticMemeAudio.has(def.id)
            ? def.file.replace(/^\//, '')
            : def.defaultLabel,
        isCustom: Boolean(custom),
      };
    });
  }

  public uploadMemeSound(id: MemeSoundId, file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('audio/') && !/\.(mp3|wav|ogg|m4a)$/i.test(file.name)) {
        reject(new Error('Please choose an audio file (MP3, WAV, OGG, or M4A).'));
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const audio = new Audio(objectUrl);
      const def = MEME_SOUNDS.find((m) => m.id === id);
      audio.volume = def?.volume ?? 0.72;
      audio.preload = 'auto';

      audio.addEventListener(
        'canplaythrough',
        () => {
          const prev = this.customMemeSounds.get(id);
          if (prev) {
            prev.audio.pause();
            URL.revokeObjectURL(prev.objectUrl);
          }
          const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 28);
          this.customMemeSounds.set(id, { objectUrl, fileName: cleanName, audio });
          resolve(cleanName);
        },
        { once: true }
      );

      audio.addEventListener(
        'error',
        () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Could not decode that audio file. Try an MP3 or WAV.'));
        },
        { once: true }
      );

      audio.load();
    });
  }

  public resetMemeSound(id: MemeSoundId): void {
    const prev = this.customMemeSounds.get(id);
    if (prev) {
      prev.audio.pause();
      URL.revokeObjectURL(prev.objectUrl);
      this.customMemeSounds.delete(id);
    }
  }

  public previewMemeSound(id: MemeSoundId): void {
    if (this.isMuted) return;
    this.ensureContext();
    this.triggerMemeSoundInternal(id, true);
  }

  public playMemeSound(id: MemeSoundId): void {
    if (this.isMuted) return;
    this.triggerMemeSoundInternal(id, false);
  }

  private triggerMemeSoundInternal(id: MemeSoundId, ignoreCooldown: boolean): void {
    const def = MEME_SOUNDS.find((m) => m.id === id);
    const nowMs = performance.now();
    const cooldown = def?.cooldownMs ?? 120;
    const prevTime = this.lastPlayedAt.get(id) ?? -99999;

    if (!ignoreCooldown && nowMs - prevTime < cooldown) return;
    this.lastPlayedAt.set(id, nowMs);

    const custom = this.customMemeSounds.get(id);
    if (custom) {
      try {
        custom.audio.currentTime = 0;
        custom.audio.play().catch(() => this.playBuiltinMemeSynth(id));
        return;
      } catch {
        // fall through
      }
    }

    const staticAudio = this.staticMemeAudio.get(id);
    if (staticAudio) {
      try {
        const clone = staticAudio.cloneNode(true) as HTMLAudioElement;
        clone.volume = def?.volume ?? 0.72;
        clone.play().catch(() => this.playBuiltinMemeSynth(id));
        return;
      } catch {
        // fall through
      }
    }

    this.playBuiltinMemeSynth(id);
  }

  private playBuiltinMemeSynth(id: MemeSoundId): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (id) {
      case 'jump': {
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(175, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.28);

        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(22, now);
        lfoGain.gain.setValueAtTime(42, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        lfo.start(now);
        osc.stop(now + 0.32);
        lfo.stop(now + 0.32);
        break;
      }

      case 'dodge': {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(155, now + 0.085);
        gain.gain.setValueAtTime(0.075, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.11);
        break;
      }

      case 'milestone': {
        const boom = ctx.createOscillator();
        const boomGain = ctx.createGain();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(135, now);
        boom.frequency.exponentialRampToValueAtTime(36, now + 0.42);
        boomGain.gain.setValueAtTime(0.28, now);
        boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
        boom.connect(boomGain);
        boomGain.connect(ctx.destination);
        boom.start(now);
        boom.stop(now + 0.48);

        const notes = [587.33, 739.99, 880, 1174.66];
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const t = now + 0.06 + i * 0.065;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.11, t + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.3);
        });
        break;
      }

      case 'closeCall': {
        [880, 1318.5].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const t = now + i * 0.06;
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          osc.frequency.exponentialRampToValueAtTime(freq * 1.12, t + 0.14);
          g.gain.setValueAtTime(0.11, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.22);
        });
        break;
      }

      case 'combo': {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          const t = now + i * 0.05;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(0.095, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(t);
          osc.stop(t + 0.25);
        });
        break;
      }

      case 'gameOver': {
        this.playDoorImpactThud(ctx, now);

        const tromboneNotes = [
          { fStart: 293.66, fEnd: 290, start: 0.16, dur: 0.26 },
          { fStart: 277.18, fEnd: 273, start: 0.44, dur: 0.26 },
          { fStart: 261.63, fEnd: 256, start: 0.72, dur: 0.26 },
          { fStart: 246.94, fEnd: 210, start: 1.0, dur: 0.72 },
        ];

        tromboneNotes.forEach((n, i) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const g = ctx.createGain();

          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(n.fStart, now + n.start);
          osc.frequency.exponentialRampToValueAtTime(n.fEnd, now + n.start + n.dur);

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(i === 3 ? 680 : 920, now + n.start);
          filter.frequency.exponentialRampToValueAtTime(340, now + n.start + n.dur);

          g.gain.setValueAtTime(0.0001, now + n.start);
          g.gain.linearRampToValueAtTime(0.13, now + n.start + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

          osc.connect(filter);
          filter.connect(g);
          g.connect(ctx.destination);
          osc.start(now + n.start);
          osc.stop(now + n.start + n.dur + 0.02);
        });
        break;
      }
    }
  }

  private playDoorImpactThud(ctx: AudioContext, now: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);

    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.15, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  // ==================== FALLBACK BOLLYWOOD SYNTH BEAT ====================

  private startSynthLoop(): void {
    if (this.synthTimer !== null) return;
    const stepMs = 175;

    const melody = [
      293.66, 0, 311.13, 293.66, 369.99, 0, 349.23, 311.13,
      293.66, 0, 277.18, 293.66, 440.0, 0, 392.0, 369.99,
      349.23, 0, 311.13, 293.66, 277.18, 0, 293.66, 0,
      587.33, 0, 440.0, 392.0, 369.99, 349.23, 311.13, 293.66,
    ];

    const bass = [73.42, 0, 0, 73.42, 0, 0, 82.41, 0, 73.42, 0, 0, 69.3, 0, 0, 87.31, 0];

    this.synthTimer = window.setInterval(() => {
      if (this.isMuted || !this.isPlayingMusic) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const idx = this.step % melody.length;

      const freq = melody[idx];
      if (freq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        if (idx % 8 === 2) {
          osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.14);
        }
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(freq * 2.4, now);
        filter.Q.setValueAtTime(2.6, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.048, now + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
      }

      const bFreq = bass[this.step % bass.length];
      if (bFreq > 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bFreq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.105, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.29);
      }

      const beat = this.step % 8;
      if (beat === 0 || beat === 3 || beat === 6) {
        this.playTablaBayan(ctx, now, beat === 0 ? 0.115 : 0.072);
      } else if (beat === 2 || beat === 4 || beat === 7) {
        this.playTablaDayan(ctx, now, 0.052);
      }

      this.step += 1;
    }, stepMs);
  }

  private stopSynthLoop(): void {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private playTablaBayan(ctx: AudioContext, now: number, volume: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + 0.12);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private playTablaDayan(ctx: AudioContext, now: number, volume: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // ---- Direct Gameplay SFX ----

  public playCoin(combo = 1): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 740 + Math.min(combo, 12) * 32;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playJump(): void {
    this.playMemeSound('jump');
  }

  public playLaneShift(): void {
    this.playMemeSound('dodge');
  }

  public playCloseCall(): void {
    this.playMemeSound('closeCall');
  }

  public playCombo(): void {
    this.playMemeSound('combo');
  }

  public playMilestone(): void {
    this.playMemeSound('milestone');
  }

  public playShieldPickup(): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [523.25, 659.25, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.31);
    });
  }

  public playCrash(): void {
    this.playMemeSound('gameOver');
  }

  public playShieldBreak(): void {
    if (this.isMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playDoorImpactThud(ctx, ctx.currentTime);
  }
}

export const audioEngine = new HaveliAudioEngine();
