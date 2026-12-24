/**
 * Haveli Rush: Bhool Bhulaiyaa Run — Pure 3-File Edition
 * Built 100% with HTML, CSS, and JavaScript.
 * Zero Firebase, zero frameworks, zero external SDKs, zero build step.
 *
 * Persistence:
 * - Names, portraits, selected character, lock state, mute & leaderboard -> localStorage
 * - Custom MP3 background song & meme sound effects -> IndexedDB
 */

// ==================== EASY-TO-EDIT CONFIG ====================

const DEFAULT_SONG_PATH = './theme.mp3';

const RUNNER_CONFIG = {
  LANE_WIDTH: 2.35,
  LANE_SWITCH_SPEED: 14.5,
  GRAVITY: 46,
  JUMP_VELOCITY: 16.5,
  FAST_FALL_VELOCITY: -26,
  BASE_SPEED: 22,
  MAX_SPEED: 52,
  SPEED_RAMP_PER_SECOND: 0.42,
  VISIBLE_DEPTH: 115,
  CAMERA_HEIGHT: 4.55,
  CAMERA_BACK: -7.6,
  PLAYER_Z: 0,
  MILESTONE_STEP: 500,
};

/**
 * Easy-to-edit Bollywood Meme Array!
 * Optional: place meme1.jpg .. meme6.jpg in the same folder if desired.
 */
const MEMES = [
  {
    id: 'aami-je-tomar',
    trigger: 'milestone',
    caption: 'Aami Je Tomar Mode ON!',
    subtext: 'Ghungroo unlocked. Even Manjulika is taking notes.',
    image: './meme1.jpg',
    emoji: '💃',
  },
  {
    id: 'one-man-army',
    trigger: 'milestone',
    caption: 'Meri Jung: One Man Army!',
    subtext: '500 more points and you still have not tripped on a diya.',
    image: './meme2.jpg',
    emoji: '🔥',
  },
  {
    id: 'bhoot-shock',
    trigger: 'milestone',
    caption: 'Pandit ji, yeh kaisa twist hai?',
    subtext: 'The palace corridors are speeding up. Brace yourself.',
    image: './meme3.jpg',
    emoji: '😱',
  },
  {
    id: 'close-call-1',
    trigger: 'closeCall',
    caption: 'Control Uday, Control!',
    subtext: 'Zero inches to spare. That dodge deserves an Oscar.',
    image: './meme4.jpg',
    emoji: '😎',
  },
  {
    id: 'close-call-2',
    trigger: 'closeCall',
    caption: 'Bacha liya bhai ne!',
    subtext: 'Heart rate spiked, aura doubled.',
    image: './meme5.jpg',
    emoji: '⚡',
  },
  {
    id: 'combo-streak',
    trigger: 'combo',
    caption: 'Paisa hi Paisa Hoga!',
    subtext: 'Stacking glowing laddoos like a palace landlord.',
    image: './meme6.jpg',
    emoji: '💰',
  },
  {
    id: 'roast-low',
    trigger: 'gameOver',
    caption: 'Abhi Maza Aayega Na Bhidu… nahi, khatam.',
    subtext: 'The haunted door barely moved and you surrendered.',
    image: './meme_gameover1.jpg',
    emoji: '🫠',
  },
  {
    id: 'roast-mid',
    trigger: 'gameOver',
    caption: '21 Din Mein Double? Pehle Door Se Bacho!',
    subtext: 'Solid sprint, tragic ending. The laddoo survived though.',
    image: './meme_gameover2.jpg',
    emoji: '😂',
  },
  {
    id: 'roast-high',
    trigger: 'gameOver',
    caption: 'Rooh Baba Approved Run!',
    subtext: 'Even the ghost stopped to clap before closing the door.',
    image: './meme_gameover3.jpg',
    emoji: '👑',
  },
];

/**
 * Easy-to-edit Meme Sound Effects Array!
 * Drop meme1.mp3 .. meme6.mp3 beside index.html OR upload clips in Sound Settings.
 */
const MEME_SOUNDS = [
  { id: 'jump', label: 'Jump', description: 'Plays when leaping over barriers', file: './meme1.mp3', defaultLabel: 'Cartoon Boing', volume: 0.72, cooldownMs: 140 },
  { id: 'dodge', label: 'Lane Dodge', description: 'Plays on left or right lane shift', file: './meme2.mp3', defaultLabel: 'Swoosh Zip', volume: 0.58, cooldownMs: 130 },
  { id: 'milestone', label: '500-pt Milestone', description: 'Plays every 500 points', file: './meme3.mp3', defaultLabel: 'Dramatic Boom + Fanfare', volume: 0.85, cooldownMs: 800 },
  { id: 'closeCall', label: 'Close Call', description: 'Plays on narrow dodges and jumps', file: './meme4.mp3', defaultLabel: 'Ghungroo Ding', volume: 0.78, cooldownMs: 650 },
  { id: 'combo', label: 'High Combo', description: 'Plays on big laddoo streaks', file: './meme5.mp3', defaultLabel: 'Paisa Arpeggio', volume: 0.78, cooldownMs: 900 },
  { id: 'gameOver', label: 'Game Over / Crash', description: 'Plays when hitting an obstacle', file: './meme6.mp3', defaultLabel: 'Boom + Sad Trombone', volume: 0.88, cooldownMs: 500 },
];

const DEFAULT_CHARACTERS = [
  {
    id: 'char-1', slotIndex: 1, name: 'Name 1', roleTitle: 'Rooh Runner',
    defaultImage: './char1.png', customPhoto: null,
    outfitPrimary: '#f59e0b', outfitSecondary: '#78350f', scarfColor: '#fb7185',
    skinTone: '#d99b6c', hairColor: '#1f1612', accessory: 'headband',
  },
  {
    id: 'char-2', slotIndex: 2, name: 'Name 2', roleTitle: 'Chhote Sprinter',
    defaultImage: './char2.png', customPhoto: null,
    outfitPrimary: '#ea580c', outfitSecondary: '#fef3c7', scarfColor: '#facc15',
    skinTone: '#c9885b', hairColor: '#1c1917', accessory: 'tilak',
  },
  {
    id: 'char-3', slotIndex: 3, name: 'Name 3', roleTitle: 'Ghungroo Ace',
    defaultImage: './char3.png', customPhoto: null,
    outfitPrimary: '#e11d48', outfitSecondary: '#fde68a', scarfColor: '#f43f5e',
    skinTone: '#e0ab82', hairColor: '#18100d', accessory: 'dupatta',
  },
  {
    id: 'char-4', slotIndex: 4, name: 'Name 4', roleTitle: 'Swagger Pro',
    defaultImage: './char4.png', customPhoto: null,
    outfitPrimary: '#0d9488', outfitSecondary: '#ccfbf1', scarfColor: '#fbbf24',
    skinTone: '#c07e52', hairColor: '#171717', accessory: 'shades',
  },
  {
    id: 'char-5', slotIndex: 5, name: 'Name 5', roleTitle: 'Palace Guard',
    defaultImage: './char5.png', customPhoto: null,
    outfitPrimary: '#7c3aed', outfitSecondary: '#ddd6fe', scarfColor: '#38bdf8',
    skinTone: '#d49468', hairColor: '#1c1410', accessory: 'turban',
  },
];

// ==================== LOCAL STORAGE & INDEXEDDB ====================

const STORAGE_KEYS = {
  CHARACTERS: 'haveli_rush_characters_v1',
  LEADERBOARD: 'haveli_rush_leaderboard_v1',
  SELECTED_ID: 'haveli_rush_selected_char_v1',
  MUTED: 'haveli_rush_muted_v1',
  EDIT_LOCKED: 'haveli_rush_edit_locked_v1',
  CUSTOM_SONG_NAME: 'haveli_rush_custom_song_name_v1',
};

const AUDIO_DB_NAME = 'haveli_rush_pure_audio_db';
const AUDIO_STORE_NAME = 'tracks';

function loadCharacters() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CHARACTERS);
    if (!raw) return DEFAULT_CHARACTERS.map((c) => ({ ...c }));
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return DEFAULT_CHARACTERS.map((c) => ({ ...c }));
    return DEFAULT_CHARACTERS.map((def) => {
      const m = saved.find((s) => s && s.id === def.id);
      if (!m) return { ...def };
      return {
        ...def,
        name: typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 18) : def.name,
        customPhoto: typeof m.customPhoto === 'string' && m.customPhoto ? m.customPhoto : null,
      };
    });
  } catch {
    return DEFAULT_CHARACTERS.map((c) => ({ ...c }));
  }
}

function saveCharactersLocal(chars) {
  try {
    localStorage.setItem(
      STORAGE_KEYS.CHARACTERS,
      JSON.stringify(chars.map((c) => ({ id: c.id, name: c.name, customPhoto: c.customPhoto })))
    );
    return true;
  } catch {
    return false;
  }
}

function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LEADERBOARD);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr)
      ? arr.filter((x) => typeof x?.score === 'number').sort((a, b) => b.score - a.score).slice(0, 8)
      : [];
  } catch {
    return [];
  }
}

function saveLeaderboardEntry(entry) {
  const existing = loadLeaderboard();
  const next = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
  };
  const merged = [...existing, next]
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((item, idx) => ({ ...item, avatarSnapshot: idx < 5 ? item.avatarSnapshot : null }));
  try {
    localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(merged));
  } catch {
    try {
      localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(merged.map((i) => ({ ...i, avatarSnapshot: null }))));
    } catch { /* ignore */ }
  }
  return merged;
}

function openAudioDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
    const req = indexedDB.open(AUDIO_DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        req.result.createObjectStore(AUDIO_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveLocalAudio(key, blob, name) {
  if (key === 'bg-song') {
    try { localStorage.setItem(STORAGE_KEYS.CUSTOM_SONG_NAME, name); } catch { /* ignore */ }
  }
  try {
    const db = await openAudioDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
      tx.objectStore(AUDIO_STORE_NAME).put({ blob, name }, key);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch { /* ignore */ }
}

async function loadLocalAudio(key) {
  try {
    const db = await openAudioDb();
    const rec = await new Promise((resolve) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
      const r = tx.objectStore(AUDIO_STORE_NAME).get(key);
      r.onsuccess = () => resolve(r.result || null);
      r.onerror = () => resolve(null);
    });
    db.close();
    return rec;
  } catch {
    return null;
  }
}

async function deleteLocalAudio(key) {
  if (key === 'bg-song') {
    try { localStorage.removeItem(STORAGE_KEYS.CUSTOM_SONG_NAME); } catch { /* ignore */ }
  }
  try {
    const db = await openAudioDb();
    await new Promise((resolve) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
      tx.objectStore(AUDIO_STORE_NAME).delete(key);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
    db.close();
  } catch { /* ignore */ }
}

// ==================== PHOTO COVER-CROP PROCESSOR ====================

function processFriendPhotoFile(file, width = 260, height = 300) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const targetRatio = width / height;
        const srcRatio = img.width / img.height;
        let sx = 0, sy = 0, sW = img.width, sH = img.height;
        if (srcRatio > targetRatio) {
          sW = img.height * targetRatio;
          sx = (img.width - sW) / 2;
        } else {
          sH = img.width / targetRatio;
          sy = Math.max(0, (img.height - sH) * 0.22);
        }
        ctx.drawImage(img, sx, sy, sW, sH, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// ==================== AUDIO ENGINE (WEB AUDIO + MP3) ====================

const audioEngine = {
  ctx: null,
  audioEl: null,
  customUrl: null,
  songName: 'Synth Beat (Built-in)',
  usingCustom: false,
  isMuted: localStorage.getItem(STORAGE_KEYS.MUTED) === 'true',
  isPlaying: false,
  synthTimer: null,
  step: 0,
  customMemes: new Map(),
  staticMemes: new Map(),
  probedStatic: false,
  lastPlayed: new Map(),

  ensureCtx() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  },

  setMuted(muted) {
    this.isMuted = muted;
    try { localStorage.setItem(STORAGE_KEYS.MUTED, muted ? 'true' : 'false'); } catch { /* ignore */ }
    if (this.audioEl) this.audioEl.muted = muted;
    if (muted) this.stopSynth();
    else if (this.isPlaying && !this.usingCustom) this.startSynth();
  },

  applySong(blob, name) {
    const url = URL.createObjectURL(blob);
    const wasPlaying = this.isPlaying;
    this.stopMusic();
    if (this.customUrl) URL.revokeObjectURL(this.customUrl);
    const el = new Audio(url);
    el.loop = true;
    el.volume = 0.5;
    el.muted = this.isMuted;
    this.audioEl = el;
    this.customUrl = url;
    this.usingCustom = true;
    this.songName = name;
    if (wasPlaying) {
      this.isPlaying = true;
      el.play().catch(() => { if (!this.isMuted) this.startSynth(); });
    }
  },

  applyMemeSound(id, blob, name) {
    const url = URL.createObjectURL(blob);
    const prev = this.customMemes.get(id);
    if (prev) URL.revokeObjectURL(prev.url);
    const def = MEME_SOUNDS.find((m) => m.id === id);
    const el = new Audio(url);
    el.preload = 'auto';
    el.volume = def?.volume ?? 0.75;
    this.customMemes.set(id, { url, name: name.slice(0, 26), audio: el });
  },

  resetMemeSound(id) {
    const prev = this.customMemes.get(id);
    if (prev) URL.revokeObjectURL(prev.url);
    this.customMemes.delete(id);
  },

  probeStaticMemesOnce() {
    if (this.probedStatic) return;
    this.probedStatic = true;
    for (const def of MEME_SOUNDS) {
      const audio = new Audio(def.file);
      audio.preload = 'auto';
      audio.volume = def.volume;
      audio.addEventListener('canplaythrough', () => {
        if (!this.customMemes.has(def.id)) this.staticMemes.set(def.id, audio);
      }, { once: true });
      audio.load();
    }
  },

  getStatuses() {
    return MEME_SOUNDS.map((d) => {
      const c = this.customMemes.get(d.id);
      const s = this.staticMemes.get(d.id);
      return {
        ...d,
        activeLabel: c ? c.name : s ? d.file.replace('./', '') : d.defaultLabel,
        isCustom: Boolean(c),
      };
    });
  },

  startMusic() {
    this.isPlaying = true;
    this.ensureCtx();
    this.probeStaticMemesOnce();
    if (this.usingCustom && this.audioEl) {
      this.stopSynth();
      this.audioEl.muted = this.isMuted;
      this.audioEl.play().catch(() => { if (!this.isMuted) this.startSynth(); });
      return;
    }
    if (!this.audioEl) {
      const probe = new Audio(DEFAULT_SONG_PATH);
      probe.loop = true;
      probe.volume = 0.5;
      probe.muted = this.isMuted;
      probe.addEventListener('canplaythrough', () => {
        if (!this.usingCustom) {
          this.audioEl = probe;
          this.usingCustom = true;
          this.songName = 'Theme Track';
          if (this.isPlaying) { this.stopSynth(); probe.play().catch(() => {}); }
        }
      }, { once: true });
      probe.load();
    }
    if (!this.isMuted) this.startSynth();
  },

  pauseMusic() {
    this.isPlaying = false;
    this.stopSynth();
    if (this.audioEl) this.audioEl.pause();
  },

  stopMusic() {
    this.isPlaying = false;
    this.stopSynth();
    if (this.audioEl) { this.audioEl.pause(); this.audioEl.currentTime = 0; }
  },

  playMeme(id, ignoreCooldown = false) {
    if (this.isMuted) return;
    const def = MEME_SOUNDS.find((m) => m.id === id);
    const nowMs = performance.now();
    const prev = this.lastPlayed.get(id) ?? -99999;
    if (!ignoreCooldown && nowMs - prev < (def?.cooldownMs ?? 120)) return;
    this.lastPlayed.set(id, nowMs);

    const custom = this.customMemes.get(id);
    if (custom) {
      custom.audio.currentTime = 0;
      custom.audio.play().catch(() => this.playBuiltin(id));
      return;
    }
    const stat = this.staticMemes.get(id);
    if (stat) {
      const clone = stat.cloneNode(true);
      clone.volume = def?.volume ?? 0.72;
      clone.play().catch(() => this.playBuiltin(id));
      return;
    }
    this.playBuiltin(id);
  },

  playCoin(combo = 1) {
    if (this.isMuted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const base = 740 + Math.min(combo, 12) * 32;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.15);
  },

  playShieldPickup() {
    if (this.isMuted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + i * 0.05;
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.31);
    });
  },

  playThud(ctx, now) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(now); osc.stop(now + 0.26);
  },

  playBuiltin(id) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (id === 'jump') {
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(175, now);
      o.frequency.exponentialRampToValueAtTime(520, now + 0.14);
      o.frequency.exponentialRampToValueAtTime(340, now + 0.28);
      lfo.frequency.setValueAtTime(22, now); lg.gain.setValueAtTime(42, now);
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.16, now + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.31);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); lfo.start(now); o.stop(now + 0.32); lfo.stop(now + 0.32);
    } else if (id === 'dodge') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(420, now); o.frequency.exponentialRampToValueAtTime(155, now + 0.085);
      g.gain.setValueAtTime(0.075, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.11);
    } else if (id === 'milestone') {
      const b = ctx.createOscillator(), bg = ctx.createGain();
      b.frequency.setValueAtTime(135, now); b.frequency.exponentialRampToValueAtTime(36, now + 0.42);
      bg.gain.setValueAtTime(0.28, now); bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
      b.connect(bg); bg.connect(ctx.destination); b.start(now); b.stop(now + 0.48);
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = now + 0.06 + i * 0.065;
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.3);
      });
    } else if (id === 'closeCall') {
      [880, 1318.5].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = now + i * 0.06;
        o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.14);
        g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.22);
      });
    } else if (id === 'combo') {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = now + i * 0.05;
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.095, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.25);
      });
    } else if (id === 'gameOver') {
      this.playThud(ctx, now);
      [
        { s: 293.66, e: 290, t: 0.16, d: 0.26 },
        { s: 277.18, e: 273, t: 0.44, d: 0.26 },
        { s: 261.63, e: 256, t: 0.72, d: 0.26 },
        { s: 246.94, e: 210, t: 1.0, d: 0.72 },
      ].forEach((n) => {
        const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(n.s, now + n.t); o.frequency.exponentialRampToValueAtTime(n.e, now + n.t + n.d);
        f.type = 'lowpass'; f.frequency.setValueAtTime(860, now + n.t); f.frequency.exponentialRampToValueAtTime(340, now + n.t + n.d);
        g.gain.setValueAtTime(0.0001, now + n.t); g.gain.linearRampToValueAtTime(0.13, now + n.t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        o.connect(f); f.connect(g); g.connect(ctx.destination);
        o.start(now + n.t); o.stop(now + n.t + n.d + 0.02);
      });
    }
  },

  startSynth() {
    if (this.synthTimer !== null) return;
    const melody = [
      293.66, 0, 311.13, 293.66, 369.99, 0, 349.23, 311.13,
      293.66, 0, 277.18, 293.66, 440.0, 0, 392.0, 369.99,
      349.23, 0, 311.13, 293.66, 277.18, 0, 293.66, 0,
      587.33, 0, 440.0, 392.0, 369.99, 349.23, 311.13, 293.66,
    ];
    const bass = [73.42, 0, 0, 73.42, 0, 0, 82.41, 0, 73.42, 0, 0, 69.3, 0, 0, 87.31, 0];

    this.synthTimer = window.setInterval(() => {
      if (this.isMuted || !this.isPlaying) return;
      const ctx = this.ensureCtx();
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const freq = melody[this.step % melody.length];
      if (freq > 0) {
        const o = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(freq, now);
        flt.type = 'bandpass'; flt.frequency.setValueAtTime(freq * 2.4, now); flt.Q.setValueAtTime(2.6, now);
        g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.045, now + 0.014); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        o.connect(flt); flt.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + 0.17);
      }
      const bFreq = bass[this.step % bass.length];
      if (bFreq > 0) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(bFreq, now);
        g.gain.setValueAtTime(0.1, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.29);
      }
      const beat = this.step % 8;
      if (beat === 0 || beat === 3 || beat === 6) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(145, now); o.frequency.exponentialRampToValueAtTime(58, now + 0.12);
        g.gain.setValueAtTime(beat === 0 ? 0.11 : 0.07, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.16);
      }
      this.step += 1;
    }, 175);
  },

  stopSynth() {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  },
};

// ==================== SVG AVATAR FALLBACK BUILDER ====================

function createSvgAvatarElement(char) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  svg.innerHTML = `<rect width="100" height="100" fill="#171230"/>
    <path d="M16 102 C18 74, 82 74, 84 102 Z" fill="${char.outfitPrimary}"/>
    <path d="M24 84 Q50 96 76 84" fill="none" stroke="${char.scarfColor}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="50" cy="48" r="24" fill="${char.skinTone}"/>
    <path d="M26 46 C26 20, 74 20, 74 46 C70 33, 30 33, 26 46 Z" fill="${char.hairColor}"/>
    ${char.accessory === 'turban' ? '<ellipse cx="50" cy="24" rx="26" ry="12" fill="#f97316"/>' : ''}
    ${char.accessory === 'headband' ? '<rect x="26" y="31" width="48" height="6" rx="3" fill="#ef4444"/>' : ''}
    ${char.accessory === 'tilak' ? '<rect x="48" y="34" width="4" height="9" rx="2" fill="#ef4444"/>' : ''}
    ${char.accessory === 'shades'
      ? '<rect x="33" y="42" width="15" height="9" rx="3" fill="#09090b"/><rect x="52" y="42" width="15" height="9" rx="3" fill="#09090b"/><rect x="47" y="45" width="6" height="2" fill="#09090b"/>'
      : '<circle cx="42" cy="47" r="2.8" fill="#1c1917"/><circle cx="58" cy="47" r="2.8" fill="#1c1917"/>'}
    <path d="M41 58 Q50 65 59 58" fill="none" stroke="#7c2d12" stroke-width="2.8" stroke-linecap="round"/>`;
  return svg;
}

function renderAvatarInto(container, char) {
  container.replaceChildren();
  const src = char.customPhoto || char.defaultImage;
  if (src) {
    const img = document.createElement('img');
    img.src = src;
    img.alt = `${char.name} portrait`;
    img.onerror = () => container.replaceChildren(createSvgAvatarElement(char));
    container.appendChild(img);
  } else {
    container.appendChild(createSvgAvatarElement(char));
  }
}

// ==================== 3D-PERSPECTIVE CANVAS RUNNER ENGINE ====================

class HaveliRunnerEngine {
  constructor(canvas, initialChar, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;
    this.character = initialChar;
    this.avatarImg = null;
    this.avatarLoaded = false;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isRunning = false;
    this.isPaused = false;
    this.isAttractMode = true;

    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isJumping = false;
    this.runPhase = 0;
    this.squashTimer = 0;
    this.invulnerableTimer = 0;
    this.hasShield = false;
    this.laneTilt = 0;
    this.headBob = 0;
    this.headTilt = 0;
    this.headReaction = 'normal';
    this.dodgeTimer = 0;
    this.lastStepSign = 1;

    this.speed = RUNNER_CONFIG.BASE_SPEED;
    this.scrollDistance = 0;
    this.score = 0;
    this.coins = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.nextMilestone = 500;
    this.elapsedTime = 0;
    this.spawnTimer = 0.7;
    this.hudTimer = 0;
    this.nextId = 1;
    this.screenShake = 0;
    this.flashAlpha = 0;
    this.flashColor = '#fbbf24';
    this.lastMemeTime = -10;
    this.comboMemeCooldown = 0;

    this.obstacles = [];
    this.collectibles = [];
    this.particles = [];
    this.callouts = [];
    this.scarfTrail = [];
    this.neonL = [];
    this.neonR = [];
    this.embers = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(), y: Math.random() * 0.72,
      speedY: 0.015 + Math.random() * 0.03,
      size: 1.4 + Math.random() * 2.6, phase: i * 0.7,
      color: i % 3 === 0 ? '#5eead4' : '#fbbf24',
    }));

    this.setCharacter(initialChar);
    this.resize();
    this.lastTs = performance.now();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  setCharacter(char) {
    this.character = char;
    this.avatarLoaded = false;
    this.avatarImg = null;
    const src = char.customPhoto || char.defaultImage;
    if (!src) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (this.character.id === char.id) {
        this.avatarImg = img;
        this.avatarLoaded = true;
      }
    };
    img.src = src;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  startGame() {
    this.isAttractMode = false;
    this.isRunning = true;
    this.isPaused = false;
    this.targetLane = 0; this.playerX = 0; this.playerY = 0; this.playerVy = 0;
    this.isJumping = false; this.runPhase = 0; this.squashTimer = 0;
    this.invulnerableTimer = 0; this.hasShield = false; this.laneTilt = 0;
    this.headBob = 0; this.headTilt = 0; this.headReaction = 'normal';
    this.speed = RUNNER_CONFIG.BASE_SPEED; this.scrollDistance = 0;
    this.score = 0; this.coins = 0; this.combo = 0; this.comboTimer = 0;
    this.nextMilestone = 500; this.elapsedTime = 0; this.spawnTimer = 0.8;
    this.screenShake = 0; this.flashAlpha = 0; this.lastMemeTime = -10;
    this.obstacles = []; this.collectibles = []; this.particles = [];
    this.callouts = []; this.scarfTrail = []; this.neonL = []; this.neonR = [];

    for (let i = 0; i < 6; i += 1) {
      this.collectibles.push({
        id: this.nextId++, lane: 0, z: 24 + i * 5.2, y: 0.75,
        kind: 'laddoo', collected: false, spinPhase: i * 0.6,
      });
    }
    audioEngine.startMusic();
    this.emitHud();
  }

  returnToSelect() {
    this.isRunning = false; this.isPaused = false; this.isAttractMode = true;
    this.obstacles = []; this.collectibles = []; this.particles = []; this.callouts = [];
    this.targetLane = 0; this.playerX = 0; this.playerY = 0;
    audioEngine.pauseMusic();
  }

  togglePause() {
    if (!this.isRunning) return false;
    this.isPaused = !this.isPaused;
    if (this.isPaused) audioEngine.pauseMusic();
    else audioEngine.startMusic();
    return this.isPaused;
  }

  moveLeft() {
    if (!this.isRunning || this.isPaused || this.targetLane <= -1) return;
    this.targetLane -= 1; this.dodgeTimer = 0.28; audioEngine.playMeme('dodge');
  }

  moveRight() {
    if (!this.isRunning || this.isPaused || this.targetLane >= 1) return;
    this.targetLane += 1; this.dodgeTimer = 0.28; audioEngine.playMeme('dodge');
  }

  setLane(lane) {
    if (!this.isRunning || this.isPaused || this.targetLane === lane) return;
    this.targetLane = lane; this.dodgeTimer = 0.28; audioEngine.playMeme('dodge');
  }

  jump() {
    if (!this.isRunning || this.isPaused || this.isJumping || this.playerY > 0.08) return;
    this.isJumping = true; this.playerVy = RUNNER_CONFIG.JUMP_VELOCITY;
    this.headReaction = 'jump'; audioEngine.playMeme('jump');
    const g = this.project(this.playerX, 0, 0);
    if (g.visible) { this.burst(g.sx, g.sy, '#fde68a', 9); this.burst(g.sx, g.sy, '#5eead4', 6); }
  }

  fastFall() {
    if (this.isRunning && !this.isPaused && this.isJumping) {
      this.playerVy = RUNNER_CONFIG.FAST_FALL_VELOCITY;
    }
  }

  handleTap(x, y) {
    if (!this.isRunning || this.isPaused) return;
    const rx = x / this.width, ry = y / this.height;
    if (ry < 0.34) return this.jump();
    const lane = rx < 0.36 ? -1 : rx > 0.64 ? 1 : 0;
    if (lane === this.targetLane) this.jump(); else this.setLane(lane);
  }

  project(x, y, z) {
    const relZ = z - RUNNER_CONFIG.CAMERA_BACK;
    if (relZ <= 0.35) return { sx: 0, sy: 0, scale: 0, visible: false };
    const horizonY = this.height * 0.36;
    const fov = Math.min(this.width, this.height * 1.45) * 0.86;
    const scale = fov / relZ;
    return {
      sx: this.width * 0.5 + (x - this.playerX * 0.28) * scale,
      sy: horizonY + (RUNNER_CONFIG.CAMERA_HEIGHT - y) * scale,
      scale,
      visible: true,
    };
  }

  loop(now) {
    const dt = Math.min((now - this.lastTs) / 1000, 0.05);
    this.lastTs = now;
    this.update(dt);
    this.render();
    requestAnimationFrame(this.loop);
  }

  update(dt) {
    for (const e of this.embers) {
      e.y -= e.speedY * dt; e.phase += dt * 1.6;
      if (e.y < -0.04) { e.y = 0.72; e.x = Math.random(); }
    }
    if (this.isAttractMode) {
      this.elapsedTime += dt; this.scrollDistance += 11 * dt;
      this.runPhase += dt * 5; this.headBob = Math.sin(this.runPhase * 2) * 2;
      return;
    }
    if (!this.isRunning || this.isPaused) return;

    this.elapsedTime += dt;
    this.speed = Math.min(RUNNER_CONFIG.MAX_SPEED, RUNNER_CONFIG.BASE_SPEED + this.elapsedTime * RUNNER_CONFIG.SPEED_RAMP_PER_SECOND);
    const dz = this.speed * dt;
    this.scrollDistance += dz; this.score += dz * 1.45;

    const targetX = this.targetLane * RUNNER_CONFIG.LANE_WIDTH;
    const dx = targetX - this.playerX;
    this.playerX += dx * Math.min(1, dt * RUNNER_CONFIG.LANE_SWITCH_SPEED);
    this.laneTilt += (Math.max(-0.24, Math.min(0.24, dx * 0.095)) - this.laneTilt) * Math.min(1, dt * 15);

    if (this.isJumping || this.playerY > 0) {
      this.playerY += this.playerVy * dt; this.playerVy -= RUNNER_CONFIG.GRAVITY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0; this.playerVy = 0; this.isJumping = false; this.squashTimer = 0.16;
      }
    }

    this.squashTimer = Math.max(0, this.squashTimer - dt);
    this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    this.screenShake = Math.max(0, this.screenShake - dt * 2.8);
    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2.2);
    this.comboMemeCooldown = Math.max(0, this.comboMemeCooldown - dt);
    if (this.comboTimer > 0) { this.comboTimer -= dt; if (this.comboTimer <= 0) this.combo = 0; }

    this.headReaction = this.isJumping ? 'jump' : this.dodgeTimer > 0 ? 'dodge' : 'normal';
    this.runPhase += dt * (this.speed * 0.45);
    const sign = Math.sin(this.runPhase) >= 0 ? 1 : -1;
    if (!this.isJumping && sign !== this.lastStepSign) {
      this.lastStepSign = sign;
      const fp = this.project(this.playerX + sign * 0.28, 0.05, 0);
      if (fp.visible) this.particles.push({ x: fp.sx, y: fp.sy, vx: (Math.random() - 0.5) * 44, vy: -48, life: 0.24, maxLife: 0.24, size: 2.8, color: sign > 0 ? '#fde68a' : '#5eead4' });
    }
    this.headBob += ((this.isJumping ? -this.playerVy * 0.2 : Math.sin(this.runPhase * 2 - 0.5) * 3.5) - this.headBob) * Math.min(1, dt * 16);
    this.headTilt += ((this.laneTilt * 0.72) - this.headTilt) * Math.min(1, dt * 14);

    if (this.score >= this.nextMilestone) {
      this.nextMilestone += 500; this.flashColor = '#fbbf24'; this.flashAlpha = 0.2;
      audioEngine.playMeme('milestone');
      this.callout(`${Math.floor(this.score / 500) * 500} pts!`, this.width * 0.5, this.height * 0.32, '#fde047');
      this.lastMemeTime = this.elapsedTime;
      this.callbacks.onMeme('milestone', Math.floor(this.score));
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnWave();
      this.spawnTimer = Math.max(0.58, 1.32 - (this.speed - 22) * 0.02) + Math.random() * 0.26;
    }

    for (const o of this.obstacles) {
      o.z -= dz; o.swayPhase += dt * 3.4;
      const ox = o.lane * RUNNER_CONFIG.LANE_WIDTH;
      const laneHit = Math.abs(this.playerX - ox) < RUNNER_CONFIG.LANE_WIDTH * 0.52;
      const zHit = o.z < 0.95 && o.z > -0.75;
      const cleared = o.kind === 'barrier' && this.playerY > 1.28;
      if (!o.passed && laneHit && zHit && !cleared && this.invulnerableTimer <= 0) {
        if (this.hasShield) {
          this.hasShield = false; this.invulnerableTimer = 1.2; o.passed = true;
          this.screenShake = 0.6; this.flashColor = '#5eead4'; this.flashAlpha = 0.28;
          this.callout('Shield Saved You!', this.width * 0.5, this.height * 0.45, '#5eead4');
          const p = this.project(ox, 1.2, Math.max(0.5, o.z));
          if (p.visible) this.burst(p.sx, p.sy, '#5eead4', 22);
        } else {
          this.isRunning = false; this.headReaction = 'crash';
          this.screenShake = 1; this.flashColor = '#ef4444'; this.flashAlpha = 0.38;
          audioEngine.playMeme('gameOver'); audioEngine.pauseMusic();
          const p = this.project(this.playerX, this.playerY + 1.2, 0);
          if (p.visible) this.burst(p.sx, p.sy, '#f97316', 24);
          this.callbacks.onGameOver({ score: Math.floor(this.score), coins: this.coins, distance: Math.floor(this.scrollDistance) });
          return;
        }
      }
      if (!o.closeCall && o.z < -0.65) {
        o.closeCall = true;
        const near = Math.abs(this.playerX - ox) < RUNNER_CONFIG.LANE_WIDTH * 1.18;
        const jumped = o.kind === 'barrier' && laneHit && this.playerY > 0.6;
        if (jumped || (near && !laneHit && Math.random() < 0.42)) {
          this.score += 50; this.combo += 1; this.comboTimer = 4;
          audioEngine.playMeme('closeCall');
          this.callout('CLOSE CALL +50', this.width * 0.5, this.height * 0.54, '#5eead4');
          if (this.elapsedTime - this.lastMemeTime > 5.5) {
            this.lastMemeTime = this.elapsedTime;
            this.callbacks.onMeme('closeCall', Math.floor(this.score));
          }
        }
      }
    }

    for (const c of this.collectibles) {
      c.z -= dz; c.spinPhase += dt * 4.5;
      if (c.collected) continue;
      const cx = c.lane * RUNNER_CONFIG.LANE_WIDTH;
      if (Math.abs(this.playerX - cx) < 1.12 && Math.abs(c.z) < 1.55 && Math.abs(this.playerY + 1 - c.y) < 1.65) {
        c.collected = true;
        const p = this.project(cx, c.y, Math.max(0.5, c.z));
        if (c.kind === 'shield') {
          this.hasShield = true; audioEngine.playShieldPickup();
          this.callout('DIYA SHIELD!', this.width * 0.5, this.height * 0.48, '#5eead4');
          if (p.visible) this.burst(p.sx, p.sy, '#5eead4', 16);
        } else {
          this.coins += 1; this.combo += 1; this.comboTimer = 3.5;
          this.score += 10 + Math.min(this.combo, 10) * 2;
          audioEngine.playCoin(this.combo);
          if (p.visible) this.burst(p.sx, p.sy, '#fbbf24', 9);
          if (this.combo >= 12 && this.comboMemeCooldown <= 0 && this.elapsedTime - this.lastMemeTime > 5.5) {
            this.comboMemeCooldown = 14; this.lastMemeTime = this.elapsedTime;
            audioEngine.playMeme('combo'); this.callbacks.onMeme('combo', Math.floor(this.score));
          }
        }
      }
    }

    this.obstacles = this.obstacles.filter((o) => o.z > -8 && !o.passed);
    this.collectibles = this.collectibles.filter((c) => c.z > -6 && !c.collected);
    this.particles = this.particles.filter((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt; return p.life > 0; });
    this.callouts = this.callouts.filter((c) => { c.y -= 48 * dt; c.life -= dt; return c.life > 0; });

    const sp = this.project(this.playerX, this.playerY + 1.85, 0);
    if (sp.visible) { this.scarfTrail.unshift({ x: sp.sx, y: sp.sy }); if (this.scarfTrail.length > 12) this.scarfTrail.pop(); }
    const fl = this.project(this.playerX - 0.3, this.playerY + 0.16, 0);
    const fr = this.project(this.playerX + 0.3, this.playerY + 0.16, 0);
    if (fl.visible && fr.visible) {
      this.neonL.unshift({ x: fl.sx, y: fl.sy }); this.neonR.unshift({ x: fr.sx, y: fr.sy });
      if (this.neonL.length > 9) this.neonL.pop(); if (this.neonR.length > 9) this.neonR.pop();
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.065) { this.hudTimer = 0; this.emitHud(); }
  }

  spawnWave() {
    const lanes = [-1, 0, 1];
    for (let i = 2; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [lanes[i], lanes[j]] = [lanes[j], lanes[i]]; }
    const count = this.speed > 31 && Math.random() < 0.68 ? 2 : 1;
    const blocked = lanes.slice(0, count);
    const open = lanes[count] ?? 0;
    const z = RUNNER_CONFIG.VISIBLE_DEPTH;

    for (const lane of blocked) {
      const r = Math.random();
      const kind = r < 0.36 ? 'door' : r < 0.66 ? 'ghost' : 'barrier';
      this.obstacles.push({
        id: this.nextId++, lane, z, kind,
        width: kind === 'barrier' ? 1.95 : 1.72,
        height: kind === 'barrier' ? 1.2 : kind === 'ghost' ? 2.55 : 3.25,
        passed: false, closeCall: false, swayPhase: Math.random() * 6,
      });
      if (kind === 'barrier' && Math.random() < 0.65) {
        for (let k = -2; k <= 2; k += 1) {
          this.collectibles.push({ id: this.nextId++, lane, z: z + k * 2.4, y: 2.65 - Math.abs(k) * 0.45, kind: 'laddoo', collected: false, spinPhase: k * 0.5 });
        }
      }
    }
    if (Math.random() < 0.85) {
      const len = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < len; i += 1) {
        this.collectibles.push({ id: this.nextId++, lane: open, z: z - 6 + i * 4.4, y: 0.82, kind: 'laddoo', collected: false, spinPhase: i * 0.4 });
      }
    }
    if (!this.hasShield && Math.random() < 0.085) {
      this.collectibles.push({ id: this.nextId++, lane: open, z: z + 12, y: 1.25, kind: 'shield', collected: false, spinPhase: 0 });
    }
  }

  burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 90 + Math.random() * 200;
      this.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 80, life: 0.45 + Math.random() * 0.3, maxLife: 0.75, size: 3 + Math.random() * 4, color });
    }
  }

  callout(text, x, y, color) {
    this.callouts.push({ text, x, y, life: 0.95, maxLife: 0.95, color });
  }

  emitHud() {
    this.callbacks.onHud({
      score: Math.floor(this.score),
      coins: this.coins,
      combo: this.combo,
      hasShield: this.hasShield,
      distance: Math.floor(this.scrollDistance),
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.screenShake > 0.01) {
      const mag = this.screenShake * 10;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    this.drawSkyAndPalace(ctx);
    this.drawTrack(ctx);
    this.drawArches(ctx);
    this.drawEntities(ctx);
    this.drawSpeedLines(ctx);
    this.drawFx(ctx);
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = this.flashColor; ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, this.width, this.height); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawSkyAndPalace(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, this.height);
    g.addColorStop(0, '#070615'); g.addColorStop(0.36, '#151031'); g.addColorStop(0.48, '#1a1438'); g.addColorStop(1, '#080614');
    ctx.fillStyle = g; ctx.fillRect(0, 0, this.width, this.height);

    const mx = this.width * 0.5 - this.playerX * 6;
    const my = this.height * 0.16;
    const glow = ctx.createRadialGradient(mx, my, 12, mx, my, this.width * 0.42);
    glow.addColorStop(0, 'rgba(254, 249, 195, 0.25)');
    glow.addColorStop(0.35, 'rgba(94, 234, 212, 0.1)');
    glow.addColorStop(1, 'rgba(13, 10, 29, 0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(mx, my, this.width * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(mx, my, 28, 0, Math.PI * 2); ctx.fill();

    const baseY = this.height * 0.37;
    const shift = -this.playerX * 10;
    ctx.fillStyle = '#0e0a24';
    ctx.beginPath();
    ctx.moveTo(0, baseY + 30);
    for (const frac of [0.1, 0.24, 0.36, 0.5, 0.64, 0.76, 0.9]) {
      const px = frac * this.width + shift;
      const h = frac === 0.5 ? 110 : frac === 0.36 || frac === 0.64 ? 82 : 60;
      ctx.lineTo(px - 36, baseY);
      ctx.lineTo(px - 24, baseY - h * 0.55);
      ctx.quadraticCurveTo(px, baseY - h, px + 24, baseY - h * 0.55);
      ctx.lineTo(px + 36, baseY);
    }
    ctx.lineTo(this.width, baseY + 30);
    ctx.closePath(); ctx.fill();

    for (const e of this.embers) {
      const ex = (e.x * this.width - this.playerX * 12 + Math.sin(e.phase) * 18 + this.width * 2) % this.width;
      ctx.save(); ctx.globalAlpha = 0.25 + Math.sin(e.phase * 1.6) * 0.2;
      ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(ex, e.y * this.height, e.size, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  drawTrack(ctx) {
    const hw = RUNNER_CONFIG.LANE_WIDTH * 1.64;
    const pNL = this.project(-hw, 0, -4.5), pNR = this.project(hw, 0, -4.5);
    const pFL = this.project(-hw, 0, RUNNER_CONFIG.VISIBLE_DEPTH), pFR = this.project(hw, 0, RUNNER_CONFIG.VISIBLE_DEPTH);
    if (!pNL.visible || !pFL.visible) return;

    const fg = ctx.createLinearGradient(0, pFL.sy, 0, this.height);
    fg.addColorStop(0, '#0d0a20'); fg.addColorStop(0.5, '#191338'); fg.addColorStop(1, '#0e0a21');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(pFL.sx, pFL.sy); ctx.lineTo(pFR.sx, pFR.sy); ctx.lineTo(pNR.sx, pNR.sy); ctx.lineTo(pNL.sx, pNL.sy); ctx.closePath(); ctx.fill();

    const spacing = 5.5, offset = this.scrollDistance % spacing;
    const baseIdx = Math.floor(this.scrollDistance / spacing);
    let r = 0;
    for (let z = RUNNER_CONFIG.VISIBLE_DEPTH - offset; z >= -4.5; z -= spacing) {
      const parity = (baseIdx - r++) % 2 === 0;
      const a = Math.max(0.06, Math.min(0.45, 1.05 - z / RUNNER_CONFIG.VISIBLE_DEPTH));
      const l = this.project(-hw, 0, z), ri = this.project(hw, 0, z);
      if (l.visible && ri.visible) {
        ctx.strokeStyle = parity ? `rgba(251,191,36,${a * 0.62})` : `rgba(94,234,212,${a * 0.36})`;
        ctx.lineWidth = Math.max(0.8, l.scale * 0.055);
        ctx.beginPath(); ctx.moveTo(l.sx, l.sy); ctx.lineTo(ri.sx, ri.sy); ctx.stroke();
      }
    }

    for (const lx of [-RUNNER_CONFIG.LANE_WIDTH * 0.5, RUNNER_CONFIG.LANE_WIDTH * 0.5]) {
      const p1 = this.project(lx, 0.02, -4.5), p2 = this.project(lx, 0.02, RUNNER_CONFIG.VISIBLE_DEPTH);
      ctx.strokeStyle = 'rgba(245,158,11,0.62)'; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.moveTo(p2.sx, p2.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
      ctx.strokeStyle = 'rgba(254,249,195,0.88)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(p2.sx, p2.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
    }

    for (const bx of [-hw, hw]) {
      const p1 = this.project(bx, 0.1, -4.5), p2 = this.project(bx, 0.1, RUNNER_CONFIG.VISIBLE_DEPTH);
      const cg = ctx.createLinearGradient(0, p2.sy, 0, p1.sy);
      cg.addColorStop(0, 'rgba(94,234,212,0.18)'); cg.addColorStop(0.55, 'rgba(45,212,191,0.88)'); cg.addColorStop(1, 'rgba(253,224,71,0.98)');
      ctx.strokeStyle = cg; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(p2.sx, p2.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
    }
  }

  drawArches(ctx) {
    const hw = RUNNER_CONFIG.LANE_WIDTH * 1.92;
    const spacing = 14, offset = this.scrollDistance % spacing;
    for (let z = RUNNER_CONFIG.VISIBLE_DEPTH - offset; z >= 2; z -= spacing) {
      const fade = Math.max(0.1, Math.min(1, 1.05 - z / RUNNER_CONFIG.VISIBLE_DEPTH));
      const pL = this.project(-hw, 0, z), pLT = this.project(-hw, 6.5, z);
      const pR = this.project(hw, 0, z), pRT = this.project(hw, 6.5, z);
      if (!pL.visible || !pR.visible) continue;
      const pw = Math.max(5, pL.scale * 0.72), ph = pL.sy - pLT.sy;
      ctx.save(); ctx.globalAlpha = fade;
      ctx.fillStyle = '#22183c';
      ctx.fillRect(pL.sx - pw * 0.9, pLT.sy, pw, ph);
      ctx.fillRect(pR.sx - pw * 0.1, pRT.sy, pw, ph);
      ctx.fillStyle = 'rgba(251,191,36,0.75)';
      ctx.fillRect(pL.sx, pLT.sy, Math.max(1.2, pw * 0.1), ph);
      ctx.fillRect(pR.sx - pw * 0.1, pRT.sy, Math.max(1.2, pw * 0.1), ph);

      ctx.strokeStyle = 'rgba(94,234,212,0.22)'; ctx.lineWidth = Math.max(2.4, pL.scale * 0.3);
      ctx.beginPath(); ctx.moveTo(pL.sx, pLT.sy + pL.scale * 0.65); ctx.quadraticCurveTo((pL.sx + pR.sx) / 2, pLT.sy - pL.scale * 1.5, pR.sx, pRT.sy + pR.scale * 0.65); ctx.stroke();
      ctx.strokeStyle = 'rgba(251,191,36,0.55)'; ctx.lineWidth = Math.max(1.2, pL.scale * 0.11);
      ctx.beginPath(); ctx.moveTo(pL.sx, pLT.sy + pL.scale * 0.65); ctx.quadraticCurveTo((pL.sx + pR.sx) / 2, pLT.sy - pL.scale * 1.5, pR.sx, pRT.sy + pR.scale * 0.65); ctx.stroke();
      ctx.restore();
    }
  }

  drawEntities(ctx) {
    const q = [];
    for (const o of this.obstacles) if (o.z > -3) q.push({ z: o.z, draw: () => this.drawObstacle(ctx, o) });
    for (const c of this.collectibles) if (!c.collected && c.z > -2) q.push({ z: c.z, draw: () => this.drawCollectible(ctx, c) });
    q.push({ z: 0, draw: () => this.drawPlayer(ctx) });
    q.sort((a, b) => b.z - a.z);
    for (const item of q) item.draw();
  }

  drawObstacle(ctx, o) {
    const x = o.lane * RUNNER_CONFIG.LANE_WIDTH;
    const b = this.project(x, 0, o.z);
    if (!b.visible) return;
    const w = o.width * b.scale, h = o.height * b.scale;
    ctx.save(); ctx.globalAlpha = Math.max(0.2, Math.min(1, 1.15 - o.z / RUNNER_CONFIG.VISIBLE_DEPTH));
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(b.sx, b.sy, w * 0.55, Math.max(3, b.scale * 0.24), 0, 0, Math.PI * 2); ctx.fill();

    if (o.kind === 'door') {
      const left = b.sx - w * 0.5, top = b.sy - h;
      ctx.fillStyle = '#4c0519'; ctx.fillRect(left, top, w, h);
      ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = Math.max(1.5, b.scale * 0.08); ctx.strokeRect(left, top, w, h);
      ctx.fillStyle = '#fef08a'; ctx.beginPath();
      ctx.arc(b.sx - w * 0.16, top + h * 0.25, Math.max(2, w * 0.065), 0, Math.PI * 2);
      ctx.arc(b.sx + w * 0.16, top + h * 0.25, Math.max(2, w * 0.065), 0, Math.PI * 2); ctx.fill();
    } else if (o.kind === 'ghost') {
      const top = this.project(x, o.height + Math.sin(o.swayPhase) * 0.28, o.z);
      const gw = w * 0.88;
      ctx.fillStyle = '#5eead4'; ctx.beginPath();
      ctx.arc(b.sx, top.sy + gw * 0.42, gw * 0.42, Math.PI, 0);
      ctx.lineTo(b.sx + gw * 0.46, b.sy - h * 0.1); ctx.lineTo(b.sx - gw * 0.46, b.sy - h * 0.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#082f49'; ctx.beginPath();
      ctx.ellipse(b.sx - gw * 0.15, top.sy + gw * 0.42, gw * 0.075, gw * 0.1, 0, 0, Math.PI * 2);
      ctx.ellipse(b.sx + gw * 0.15, top.sy + gw * 0.42, gw * 0.075, gw * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      const left = b.sx - w * 0.5, top = b.sy - h;
      ctx.fillStyle = '#92400e'; ctx.fillRect(left, top, w * 0.12, h); ctx.fillRect(left + w * 0.88, top, w * 0.12, h);
      ctx.fillStyle = '#f59e0b'; ctx.fillRect(left, top + h * 0.12, w, h * 0.34);
      ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = Math.max(1.2, b.scale * 0.06); ctx.strokeRect(left, top + h * 0.12, w, h * 0.34);
      const cueY = top - h * 0.3;
      ctx.strokeStyle = '#fef08a'; ctx.beginPath(); ctx.moveTo(b.sx - w * 0.14, cueY + h * 0.12); ctx.lineTo(b.sx, cueY); ctx.lineTo(b.sx + w * 0.14, cueY + h * 0.12); ctx.stroke();
    }
    ctx.restore();
  }

  drawCollectible(ctx, c) {
    const x = c.lane * RUNNER_CONFIG.LANE_WIDTH;
    const p = this.project(x, c.y + Math.sin(c.spinPhase) * 0.18, c.z);
    if (!p.visible) return;
    const r = Math.max(3, p.scale * (c.kind === 'shield' ? 0.54 : 0.42));
    if (c.kind === 'shield') {
      ctx.strokeStyle = '#5eead4'; ctx.lineWidth = Math.max(2, r * 0.18);
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.85, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 0.32, 0, Math.PI * 2); ctx.fill();
      return;
    }
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(p.sx - r * 0.25, p.sy - r * 0.25, r * 0.2, 0, Math.PI * 2); ctx.fill();
  }

  drawPlayer(ctx) {
    const ground = this.project(this.playerX, 0, 0);
    const body = this.project(this.playerX, this.playerY, 0);
    if (!ground.visible || !body.visible) return;
    const s = body.scale;
    const stride = this.isJumping ? 0.85 : Math.sin(this.runPhase);
    const counter = this.isJumping ? -0.6 : Math.sin(this.runPhase + Math.PI);
    const bounce = this.isJumping ? 0 : Math.abs(Math.cos(this.runPhase)) * 0.14 * s;
    const shadowScale = Math.max(0.32, 1 - this.playerY * 0.16);

    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, s * 0.9 * shadowScale, s * 0.26 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = this.hasShield ? 'rgba(94,234,212,0.5)' : 'rgba(251,191,36,0.32)';
    ctx.lineWidth = Math.max(1.4, s * 0.045); ctx.beginPath();
    ctx.ellipse(ground.sx, ground.sy, s * 0.78 * shadowScale, s * 0.22 * shadowScale, 0, 0, Math.PI * 2); ctx.stroke();

    if (this.isRunning && this.neonL.length > 2) {
      for (const [pts, col] of [[this.neonL, '#fbbf24'], [this.neonR, '#5eead4']]) {
        ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round';
        for (let i = 0; i < pts.length - 1; i += 1) {
          const r = 1 - i / pts.length;
          ctx.globalAlpha = r * 0.45; ctx.lineWidth = Math.max(1.5, s * 0.14 * r);
          ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y + i * 2.5); ctx.lineTo(pts[i + 1].x, pts[i + 1].y + (i + 1) * 2.5); ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (this.isRunning && this.scarfTrail.length > 2) {
      ctx.save(); ctx.strokeStyle = this.character.scarfColor; ctx.lineCap = 'round';
      for (let i = 0; i < this.scarfTrail.length - 1; i += 1) {
        const r = 1 - i / this.scarfTrail.length;
        ctx.globalAlpha = r * 0.7; ctx.lineWidth = Math.max(2, s * 0.2 * r);
        ctx.beginPath(); ctx.moveTo(this.scarfTrail[i].x, this.scarfTrail[i].y + i * 2); ctx.lineTo(this.scarfTrail[i + 1].x, this.scarfTrail[i + 1].y + (i + 1) * 2); ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(body.sx, body.sy - bounce);
    ctx.rotate(this.laneTilt);
    ctx.scale(this.squashTimer > 0 ? 1.16 : 1, this.squashTimer > 0 ? 0.86 : 1);

    if (this.hasShield) {
      ctx.strokeStyle = 'rgba(94,234,212,0.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -s * 1.55, s * 1.75, 0, Math.PI * 2); ctx.stroke();
    }

    const drawLeg = (hx, pv, back) => {
      const hy = -s * 0.92, ky = hy + s * (0.42 - Math.max(0, pv) * 0.18), fy = -s * 0.12 - Math.max(0, pv) * s * 0.24;
      ctx.strokeStyle = back ? '#1c1230' : this.character.outfitSecondary; ctx.lineWidth = s * 0.25; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + (back ? -0.04 : 0.04) * s, ky); ctx.lineTo(hx + pv * s * 0.08, fy); ctx.stroke();
      ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.ellipse(hx + pv * s * 0.08, fy + s * 0.04, s * 0.18, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    };
    drawLeg(-s * 0.22, stride, stride < 0); drawLeg(s * 0.22, counter, counter < 0);

    ctx.fillStyle = this.character.outfitPrimary;
    ctx.beginPath(); ctx.roundRect(-s * 0.48, -s * 1.96, s * 0.96, s * 1.18, s * 0.28); ctx.fill();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(1.4, s * 0.05); ctx.stroke();

    ctx.save();
    ctx.translate(0, -s * 1.94 + this.headBob * 0.35);
    ctx.rotate(this.headTilt);
    ctx.fillStyle = this.character.skinTone;
    ctx.beginPath(); ctx.roundRect(-s * 0.2, -s * 0.26, s * 0.4, s * 0.32, s * 0.12); ctx.fill();
    ctx.fillStyle = this.character.scarfColor; ctx.beginPath(); ctx.ellipse(0, s * 0.01, s * 0.52, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = Math.max(2, s * 0.06); ctx.beginPath(); ctx.ellipse(0, s * 0.01, s * 0.44, s * 0.12, 0, 0.15, Math.PI - 0.15); ctx.stroke();

    const hY = -s * 0.64, rx = s * 0.52, ry = s * 0.62;
    ctx.fillStyle = this.headReaction === 'jump' ? '#5eead4' : '#fbbf24';
    ctx.beginPath(); ctx.ellipse(0, hY, rx + s * 0.06, ry + s * 0.06, 0, 0, Math.PI * 2); ctx.fill();

    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, hY, rx, ry, 0, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    if (this.avatarLoaded && this.avatarImg) {
      const img = this.avatarImg, sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
      const tr = rx / ry, sr = sw / Math.max(1, sh);
      let sx = 0, sy = 0, cw = sw, ch = sh;
      if (sr > tr) { cw = sh * tr; sx = (sw - cw) * 0.5; }
      else { ch = sw / tr; sy = Math.max(0, (sh - ch) * 0.22); }
      ctx.drawImage(img, sx, sy, cw, ch, -rx, hY - ry, rx * 2, ry * 2);
    } else {
      ctx.fillStyle = this.character.skinTone; ctx.fillRect(-rx, hY - ry, rx * 2, ry * 2);
      ctx.fillStyle = this.character.hairColor; ctx.beginPath(); ctx.ellipse(0, hY - ry * 0.24, rx * 0.98, ry * 0.72, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#1c1917'; ctx.beginPath();
      ctx.arc(-rx * 0.3, hY + ry * 0.04, rx * 0.1, 0, Math.PI * 2);
      ctx.arc(rx * 0.3, hY + ry * 0.04, rx * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = Math.max(1.5, rx * 0.08);
      ctx.beginPath(); ctx.arc(0, hY + ry * 0.2, rx * 0.26, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(2, s * 0.055);
    ctx.beginPath(); ctx.ellipse(0, hY, rx + s * 0.015, ry + s * 0.015, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  drawSpeedLines(ctx) {
    if (!this.isRunning) return;
    const ratio = (this.speed - 25) / (RUNNER_CONFIG.MAX_SPEED - 25);
    if (ratio <= 0.04) return;
    ctx.save();
    const cx = this.width * 0.5, cy = this.height * 0.36;
    const count = Math.floor(10 + ratio * 16);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const r1 = this.width * (0.33 + ((this.elapsedTime * 2 + i * 0.37) % 0.24));
      const r2 = r1 + 45 + ratio * 80;
      ctx.strokeStyle = i % 2 === 0 ? `rgba(253,224,71,${ratio * 0.28})` : `rgba(94,234,212,${ratio * 0.24})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.72);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2 * 0.72); ctx.stroke();
    }
    ctx.restore();
  }

  drawFx(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * ctx.globalAlpha, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const c of this.callouts) {
      ctx.save(); ctx.globalAlpha = Math.max(0, c.life / c.maxLife);
      ctx.font = '700 22px "Fraunces", Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#090713'; ctx.fillText(c.text, c.x + 2, c.y + 2);
      ctx.fillStyle = c.color; ctx.fillText(c.text, c.x, c.y); ctx.restore();
    }
  }
}

// ==================== APP CONTROLLER ====================

const el = (id) => document.getElementById(id);

const state = {
  characters: loadCharacters(),
  selectedId: localStorage.getItem(STORAGE_KEYS.SELECTED_ID) || DEFAULT_CHARACTERS[0].id,
  leaderboard: loadLeaderboard(),
  isEditLocked: localStorage.getItem(STORAGE_KEYS.EDIT_LOCKED) === 'true',
  gameState: 'SELECT',
  memeTimers: [],
  memeIdx: {},
  touchStart: null,
};

function getSelectedChar() {
  return state.characters.find((c) => c.id === state.selectedId) || state.characters[0];
}

function setError(msg) {
  const errEl = el('uploadError');
  if (!msg) { errEl.classList.add('hidden'); errEl.textContent = ''; }
  else { errEl.textContent = msg; errEl.classList.remove('hidden'); }
}

function renderLockUi() {
  const btn = el('lockToggleBtn');
  const icon = el('lockIcon');
  const label = el('lockLabel');
  if (state.isEditLocked) {
    btn.className = 'lock-toggle is-locked';
    btn.title = 'Unlock edit mode';
    icon.textContent = '🔒';
    label.classList.add('hidden');
  } else {
    btn.className = 'lock-toggle is-unlocked';
    btn.title = 'Lock edit mode';
    icon.textContent = '🔓';
    label.classList.remove('hidden');
  }
}

function renderHeaderMeta() {
  const best = state.leaderboard[0]?.score ?? 0;
  const parts = [best > 0 ? `Best Run: ${best.toLocaleString()} pts` : 'Ready to set the first record'];
  if (!state.isEditLocked) {
    parts.push(`Track: ${audioEngine.songName}`);
  }
  el('heroMeta').textContent = parts.join(' · ');
  el('heroSubtitle').textContent = state.isEditLocked
    ? 'Pick your runner and outrun the haunted palace corridor.'
    : 'Customize your 5 characters, upload face photos & music, then lock edit mode.';

  el('uploadSongBtn').classList.toggle('hidden', state.isEditLocked);
  el('soundSettingsBtn').classList.toggle('hidden', state.isEditLocked);
  el('settingsSongName').textContent = audioEngine.songName;

  const sel = getSelectedChar();
  el('startBtnText').textContent = `Play as ${sel.name}`;
  const muteChar = audioEngine.isMuted ? '🔇' : '🔊';
  el('muteIcon').textContent = muteChar;
  el('hudMuteBtn').textContent = muteChar;
  el('settingsMuteBtn').textContent = audioEngine.isMuted ? 'Muted' : 'Audio On';
}

function renderCharacters() {
  const grid = el('characterGrid');
  grid.replaceChildren();

  state.characters.forEach((char) => {
    const isSel = char.id === state.selectedId;
    const card = document.createElement('div');
    card.className = `char-card${isSel ? ' is-selected' : ''}`;
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', isSel ? 'true' : 'false');
    card.tabIndex = 0;

    card.addEventListener('click', () => {
      state.selectedId = char.id;
      try { localStorage.setItem(STORAGE_KEYS.SELECTED_ID, char.id); } catch { /* ignore */ }
      engine.setCharacter(getSelectedChar());
      renderCharacters();
      renderHeaderMeta();
    });

    const avatarWrap = document.createElement('div');
    avatarWrap.className = 'avatar-wrap';
    const avatar = document.createElement('div');
    avatar.className = 'avatar-circle';
    renderAvatarInto(avatar, char);
    avatarWrap.appendChild(avatar);

    if (!state.isEditLocked && char.customPhoto) {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'reset-photo-btn';
      resetBtn.title = 'Reset photo';
      resetBtn.textContent = '↺';
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        char.customPhoto = null;
        saveCharactersLocal(state.characters);
        engine.setCharacter(getSelectedChar());
        renderCharacters();
      });
      avatarWrap.appendChild(resetBtn);
    }
    card.appendChild(avatarWrap);

    if (state.isEditLocked) {
      const nm = document.createElement('span');
      nm.className = 'char-name-static';
      nm.textContent = char.name;
      card.appendChild(nm);
    } else {
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 18;
      input.value = char.name;
      input.className = 'char-name-input';
      input.addEventListener('click', (e) => e.stopPropagation());
      input.addEventListener('input', (e) => {
        char.name = e.target.value;
        saveCharactersLocal(state.characters);
        el('startBtnText').textContent = `Play as ${getSelectedChar().name}`;
      });
      card.appendChild(input);
    }

    const role = document.createElement('p');
    role.className = 'char-role';
    role.textContent = char.roleTitle;
    card.appendChild(role);

    if (!state.isEditLocked) {
      const fInput = document.createElement('input');
      fInput.type = 'file';
      fInput.accept = 'image/*';
      fInput.className = 'hidden';
      fInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';
        await handlePhotoUpload(char, file);
      });

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upload-photo-btn';
      btn.textContent = 'Upload Photo';
      btn.addEventListener('click', (e) => { e.stopPropagation(); fInput.click(); });
      card.appendChild(fInput);
      card.appendChild(btn);

      card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('is-dragging'); });
      card.addEventListener('dragleave', () => card.classList.remove('is-dragging'));
      card.addEventListener('drop', async (e) => {
        e.preventDefault(); card.classList.remove('is-dragging');
        const file = e.dataTransfer?.files?.[0];
        if (file && file.type.startsWith('image/')) await handlePhotoUpload(char, file);
      });
    }

    grid.appendChild(card);
  });
}

async function handlePhotoUpload(char, file) {
  setError(null);
  try {
    const dataUrl = await processFriendPhotoFile(file);
    char.customPhoto = dataUrl;
    const saved = saveCharactersLocal(state.characters);
    if (!saved) setError('Photo applied for this session (browser storage is full).');
    engine.setCharacter(getSelectedChar());
    renderCharacters();
  } catch (err) {
    setError(err.message || 'Could not upload photo.');
  }
}

function showMemePopup(trigger, score) {
  state.memeTimers.forEach(clearTimeout);
  const pool = MEMES.filter((m) => m.trigger === trigger);
  const idx = ((state.memeIdx[trigger] ?? -1) + 1) % pool.length;
  state.memeIdx[trigger] = idx;
  const meme = pool[idx];

  const box = el('memeOverlay');
  el('memeTag').textContent = trigger === 'milestone' ? `Milestone · ${score} pts` : trigger === 'closeCall' ? 'Close Call' : 'Combo Streak';
  el('memeCaption').textContent = meme.caption;
  el('memeSubtext').textContent = meme.subtext;
  el('memeEmoji').textContent = meme.emoji;

  const img = el('memeImg');
  img.classList.add('hidden');
  el('memeEmoji').classList.remove('hidden');
  img.onload = () => { img.classList.remove('hidden'); el('memeEmoji').classList.add('hidden'); };
  img.onerror = () => { img.classList.add('hidden'); el('memeEmoji').classList.remove('hidden'); };
  img.src = meme.image;

  box.classList.remove('hidden', 'is-exiting');
  state.memeTimers = [
    setTimeout(() => box.classList.add('is-exiting'), 2500),
    setTimeout(() => { box.classList.add('hidden'); box.classList.remove('is-exiting'); }, 2780),
  ];
}

function renderLeaderboard() {
  const body = el('leaderboardBody');
  body.replaceChildren();
  el('clearScoresBtn').classList.toggle('hidden', state.leaderboard.length === 0);
  el('scoresFootHint').classList.toggle('hidden', state.leaderboard.length > 0);

  if (state.leaderboard.length === 0) {
    const p = document.createElement('p');
    p.style.cssText = 'text-align:center;color:rgba(254,243,199,.68);padding:28px 0;font-size:14px;';
    p.textContent = 'No palace runs recorded yet. Start running to claim the top spot.';
    body.appendChild(p);
    return;
  }

  const ol = document.createElement('ol');
  ol.className = 'board-list';
  state.leaderboard.forEach((entry, i) => {
    const row = document.createElement('li'); row.className = 'board-row';
    const rank = document.createElement('span'); rank.className = 'board-rank font-mono-num'; rank.textContent = `${i + 1}.`;
    const base = state.characters.find((c) => c.id === entry.characterId) || state.characters[0];
    const av = document.createElement('div'); av.className = 'avatar-circle avatar-xs';
    renderAvatarInto(av, entry.avatarSnapshot ? { ...base, customPhoto: entry.avatarSnapshot } : base);

    const info = document.createElement('div'); info.className = 'board-info';
    const nm = document.createElement('p'); nm.className = 'board-name'; nm.textContent = entry.name;
    const sub = document.createElement('p'); sub.className = 'board-sub font-mono-num';
    sub.textContent = `${entry.coins} laddoos · ${entry.distance}m · ${entry.createdAt}`;
    info.append(nm, sub);

    const sc = document.createElement('span'); sc.className = 'board-score font-mono-num'; sc.textContent = entry.score.toLocaleString();
    row.append(rank, av, info, sc);
    ol.appendChild(row);
  });
  body.appendChild(ol);
}

function renderSoundSettings() {
  const list = el('memeSoundList');
  list.replaceChildren();
  audioEngine.getStatuses().forEach((slot) => {
    const row = document.createElement('div'); row.className = 'sound-row';
    const meta = document.createElement('div'); meta.className = 'sound-meta';
    const nm = document.createElement('p'); nm.className = 'sound-name'; nm.textContent = slot.label;
    if (slot.isCustom) {
      const tag = document.createElement('span'); tag.className = 'tag-custom'; tag.textContent = '· Custom';
      nm.appendChild(tag);
    }
    const ds = document.createElement('p'); ds.className = 'sound-desc';
    ds.textContent = `${slot.description} · ${slot.activeLabel}`;
    meta.append(nm, ds);

    const ctrls = document.createElement('div'); ctrls.className = 'sound-controls';
    const prev = document.createElement('button'); prev.type = 'button'; prev.className = 'btn-glass btn-sm'; prev.textContent = '▶';
    prev.addEventListener('click', () => audioEngine.playMeme(slot.id, true));

    const fIn = document.createElement('input'); fIn.type = 'file'; fIn.accept = 'audio/*,.mp3,.wav,.m4a,.ogg'; fIn.className = 'hidden';
    const up = document.createElement('button'); up.type = 'button'; up.className = 'btn-soft btn-sm'; up.textContent = 'Upload MP3';
    up.addEventListener('click', () => fIn.click());
    fIn.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      e.target.value = '';
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      audioEngine.applyMemeSound(slot.id, file, cleanName);
      await saveLocalAudio(`meme-${slot.id}`, file, cleanName);
      renderSoundSettings();
    });

    ctrls.append(prev, fIn, up);
    if (slot.isCustom) {
      const rst = document.createElement('button'); rst.type = 'button'; rst.className = 'btn-glass btn-sm'; rst.textContent = '↺';
      rst.addEventListener('click', async () => {
        audioEngine.resetMemeSound(slot.id);
        await deleteLocalAudio(`meme-${slot.id}`);
        renderSoundSettings();
      });
      ctrls.appendChild(rst);
    }

    row.append(meta, ctrls);
    list.appendChild(row);
  });
}

function setScreen(next) {
  state.gameState = next;
  const canvas = el('gameCanvas');
  canvas.classList.toggle('is-active', next === 'PLAYING');
  el('selectScreen').classList.toggle('hidden', next !== 'SELECT');
  el('selectBackdrop').classList.toggle('hidden', next !== 'SELECT');
  el('gameHud').classList.toggle('hidden', next !== 'PLAYING' && next !== 'PAUSED');
  el('hudSoundBtn').classList.toggle('hidden', state.isEditLocked);
  el('pauseModal').classList.toggle('hidden', next !== 'PAUSED');
  el('gameOverModal').classList.toggle('hidden', next !== 'GAME_OVER');
  el('runHint').classList.toggle('hidden', next !== 'PLAYING');
  if (next !== 'PLAYING') el('memeOverlay').classList.add('hidden');
}

// ==================== BOOTSTRAP & EVENT WIRING ====================

const engine = new HaveliRunnerEngine(el('gameCanvas'), getSelectedChar(), {
  onHud: (hud) => {
    el('hudScore').textContent = hud.score.toLocaleString();
    el('hudCoins').textContent = String(hud.coins);
    el('hudComboWrap').classList.toggle('hidden', hud.combo <= 2);
    el('hudCombo').textContent = `${hud.combo}x`;
    el('hudShieldWrap').classList.toggle('hidden', !hud.hasShield);
    el('runHint').classList.toggle('hidden', hud.distance >= 35 || state.gameState !== 'PLAYING');
    el('pauseMeta').textContent = `${hud.score.toLocaleString()} pts · ${hud.coins} laddoos · ${hud.distance}m`;
  },
  onMeme: showMemePopup,
  onGameOver: (stats) => {
    state.memeTimers.forEach(clearTimeout);
    const prevBest = state.leaderboard[0]?.score ?? 0;
    const isNewBest = stats.score > prevBest && stats.score > 0;
    const active = getSelectedChar();
    state.leaderboard = saveLeaderboardEntry({
      name: active.name, characterId: active.id,
      score: stats.score, coins: stats.coins, distance: stats.distance,
      avatarSnapshot: active.customPhoto,
    });

    const roastId = stats.score >= 1800 ? 'roast-high' : stats.score >= 600 ? 'roast-mid' : 'roast-low';
    const roast = MEMES.find((m) => m.id === roastId) || MEMES[6];
    el('roastCaption').textContent = roast.caption;
    el('roastSubtext').textContent = roast.subtext;
    el('roastEmoji').textContent = roast.emoji;
    const rImg = el('roastImg');
    rImg.classList.add('hidden');
    rImg.onload = () => { rImg.classList.remove('hidden'); el('roastEmoji').classList.add('hidden'); };
    rImg.onerror = () => { rImg.classList.add('hidden'); el('roastEmoji').classList.remove('hidden'); };
    rImg.src = roast.image;

    renderAvatarInto(el('gameoverAvatar'), active);
    el('gameoverEyebrow').textContent = `Game Over · ${active.name}${isNewBest ? ' · New Best' : ''}`;
    el('gameoverScore').textContent = stats.score.toLocaleString();
    el('gameoverCoins').textContent = String(stats.coins);
    el('gameoverDistance').textContent = `${stats.distance}m`;
    el('gameoverBest').textContent = (state.leaderboard[0]?.score ?? stats.score).toLocaleString();

    const topWrap = el('gameoverTopWrap');
    const topList = el('gameoverTopList');
    topList.replaceChildren();
    if (state.leaderboard.length > 0) {
      topWrap.classList.remove('hidden');
      state.leaderboard.slice(0, 3).forEach((entry, i) => {
        const li = document.createElement('li');
        const left = document.createElement('span'); left.textContent = `${i + 1}. ${entry.name}`;
        const right = document.createElement('strong'); right.className = 'font-mono-num'; right.textContent = entry.score.toLocaleString();
        li.append(left, right); topList.appendChild(li);
      });
    } else topWrap.classList.add('hidden');

    renderHeaderMeta();
    setScreen('GAME_OVER');
  },
});

el('startBtn').addEventListener('click', () => { setError(null); setScreen('PLAYING'); engine.startGame(); });
el('playAgainBtn').addEventListener('click', () => { setScreen('PLAYING'); engine.startGame(); });
el('restartBtn').addEventListener('click', () => { setScreen('PLAYING'); engine.startGame(); });
el('gameoverSelectBtn').addEventListener('click', () => { engine.returnToSelect(); setScreen('SELECT'); renderCharacters(); });
el('pauseSelectBtn').addEventListener('click', () => { engine.returnToSelect(); setScreen('SELECT'); renderCharacters(); });
el('resumeBtn').addEventListener('click', () => { engine.togglePause(); setScreen('PLAYING'); });
el('hudPauseBtn').addEventListener('click', () => setScreen(engine.togglePause() ? 'PAUSED' : 'PLAYING'));

const toggleMute = () => { audioEngine.setMuted(!audioEngine.isMuted); renderHeaderMeta(); };
el('muteBtn').addEventListener('click', toggleMute);
el('hudMuteBtn').addEventListener('click', toggleMute);
el('settingsMuteBtn').addEventListener('click', toggleMute);

el('scoresBtn').addEventListener('click', () => { renderLeaderboard(); el('leaderboardModal').classList.remove('hidden'); });
el('gameoverBoardBtn').addEventListener('click', () => { renderLeaderboard(); el('leaderboardModal').classList.remove('hidden'); });
el('closeLeaderboardBtn').addEventListener('click', () => el('leaderboardModal').classList.add('hidden'));
el('doneLeaderboardBtn').addEventListener('click', () => el('leaderboardModal').classList.add('hidden'));
el('clearScoresBtn').addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEYS.LEADERBOARD);
  state.leaderboard = []; renderLeaderboard(); renderHeaderMeta();
});

const openSettings = () => {
  if (state.isEditLocked) return;
  if (state.gameState === 'PLAYING') { engine.togglePause(); setScreen('PAUSED'); }
  renderSoundSettings(); renderHeaderMeta();
  el('soundSettingsModal').classList.remove('hidden');
};
el('soundSettingsBtn').addEventListener('click', openSettings);
el('hudSoundBtn').addEventListener('click', openSettings);
el('closeSoundSettingsBtn').addEventListener('click', () => el('soundSettingsModal').classList.add('hidden'));
el('doneSoundSettingsBtn').addEventListener('click', () => el('soundSettingsModal').classList.add('hidden'));

el('uploadSongBtn').addEventListener('click', () => el('songFileInput').click());
el('settingsUploadSongBtn').addEventListener('click', () => el('songFileInput').click());
el('songFileInput').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  e.target.value = '';
  setError(null);
  const cleanName = file.name.replace(/\.[^/.]+$/, '');
  audioEngine.applySong(file, cleanName);
  await saveLocalAudio('bg-song', file, cleanName);
  if (audioEngine.isMuted) audioEngine.setMuted(false);
  renderHeaderMeta();
});

el('lockToggleBtn').addEventListener('click', () => {
  state.isEditLocked = !state.isEditLocked;
  try { localStorage.setItem(STORAGE_KEYS.EDIT_LOCKED, state.isEditLocked ? 'true' : 'false'); } catch { /* ignore */ }
  if (state.isEditLocked) {
    setError(null);
    el('soundSettingsModal').classList.add('hidden');
  }
  renderLockUi();
  renderCharacters();
  renderHeaderMeta();
});

window.addEventListener('resize', () => engine.resize());
window.addEventListener('keydown', (e) => {
  if (e.target?.tagName === 'INPUT') return;
  if (state.gameState === 'PLAYING') {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); engine.moveLeft(); }
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); engine.moveRight(); }
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') { e.preventDefault(); engine.jump(); }
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); engine.fastFall(); }
    else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { e.preventDefault(); setScreen(engine.togglePause() ? 'PAUSED' : 'PLAYING'); }
  } else if (state.gameState === 'PAUSED' && (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === ' ')) {
    e.preventDefault(); engine.togglePause(); setScreen('PLAYING');
  } else if (state.gameState === 'GAME_OVER' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); setScreen('PLAYING'); engine.startGame();
  }
});

el('gameCanvas').addEventListener('pointerdown', (e) => {
  if (state.gameState === 'PLAYING') state.touchStart = { x: e.clientX, y: e.clientY };
});
el('gameCanvas').addEventListener('pointerup', (e) => {
  if (state.gameState !== 'PLAYING' || !state.touchStart) return;
  const dx = e.clientX - state.touchStart.x, dy = e.clientY - state.touchStart.y;
  state.touchStart = null;
  if (Math.hypot(dx, dy) > 34) {
    if (Math.abs(dx) > Math.abs(dy)) dx < 0 ? engine.moveLeft() : engine.moveRight();
    else dy < 0 ? engine.jump() : engine.fastFall();
  } else {
    engine.handleTap(e.clientX, e.clientY);
  }
});

// Initial render & hydrate locally saved song / meme SFX from IndexedDB
renderLockUi();
renderCharacters();
renderHeaderMeta();

(async () => {
  const savedSong = await loadLocalAudio('bg-song');
  if (savedSong?.blob) {
    audioEngine.applySong(savedSong.blob, savedSong.name);
    renderHeaderMeta();
  }
  for (const def of MEME_SOUNDS) {
    const saved = await loadLocalAudio(`meme-${def.id}`);
    if (saved?.blob) {
      audioEngine.applyMemeSound(def.id, saved.blob, saved.name);
    }
  }
})();
