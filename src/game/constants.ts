/**
 * Central configuration for Haveli Rush: Bhool Bhulaiyaa Run.
 *
 * All 5 character names, uploaded photos, custom song, and lock state persist locally
 * so you can configure everything in Edit Mode, then lock it before sharing.
 *
 * Optional static defaults inside `/public/`:
 * - Friend portraits: `/char1.png` .. `/char5.png`
 * - Background music: `/theme.mp3`
 * - Meme sound effects: `/meme1.mp3` .. `/meme6.mp3`
 * - Meme popup images: `/meme1.jpg` .. `/meme6.jpg`, `/meme_gameover1.jpg` .. `/meme_gameover3.jpg`
 */

import palaceBackdropImg from '../assets/images/haveli_palace_backdrop_1798138401921.jpg';
import memeDanceModeImg from '../assets/images/meme_dance_mode_1798138400361.jpg';
import memeGhostShockImg from '../assets/images/meme_ghost_shock_1798138402361.jpg';
import memeRoastGameoverImg from '../assets/images/meme_roast_gameover_1798138407838.jpg';
import memeSwaggerDodgeImg from '../assets/images/meme_swagger_dodge_1798138400777.jpg';

export const PALACE_BACKDROP_SRC = palaceBackdropImg;
export const DEFAULT_SONG_PATH = '/theme.mp3';

export type GameState = 'SELECT' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type MemeTrigger = 'milestone' | 'closeCall' | 'combo' | 'gameOver';

export interface MemeEntry {
  id: string;
  trigger: MemeTrigger;
  caption: string;
  subtext: string;
  /** Primary image URL or static local file path (e.g., '/meme1.jpg'). */
  image: string;
  /** Built-in illustrated fallback if local meme file isn't present. */
  fallbackImage: string;
  accentColor: string;
}

/**
 * Easy-to-edit Bollywood Meme Array!
 * Replace `image` with your own '/meme1.jpg', '/meme2.jpg', etc. in `/public/`.
 */
export const MEMES: MemeEntry[] = [
  {
    id: 'aami-je-tomar',
    trigger: 'milestone',
    caption: 'Aami Je Tomar Mode ON!',
    subtext: 'Ghungroo unlocked. Even Manjulika is taking notes.',
    image: '/meme1.jpg',
    fallbackImage: memeDanceModeImg,
    accentColor: '#f59e0b',
  },
  {
    id: 'one-man-army',
    trigger: 'milestone',
    caption: 'Meri Jung: One Man Army!',
    subtext: '500 more points and you still haven’t tripped on a diya.',
    image: '/meme2.jpg',
    fallbackImage: memeSwaggerDodgeImg,
    accentColor: '#14b8a6',
  },
  {
    id: 'bhoot-shock',
    trigger: 'milestone',
    caption: 'Pandit ji, yeh kaisa twist hai?',
    subtext: 'The palace corridors are speeding up. Brace yourself.',
    image: '/meme3.jpg',
    fallbackImage: memeGhostShockImg,
    accentColor: '#f97316',
  },
  {
    id: 'close-call-1',
    trigger: 'closeCall',
    caption: 'Control Uday, Control!',
    subtext: 'Zero inches to spare. That dodge deserves an Oscar.',
    image: '/meme4.jpg',
    fallbackImage: memeSwaggerDodgeImg,
    accentColor: '#22c55e',
  },
  {
    id: 'close-call-2',
    trigger: 'closeCall',
    caption: 'Bacha liya bhai ne!',
    subtext: 'Heart rate spiked, aura doubled.',
    image: '/meme5.jpg',
    fallbackImage: memeGhostShockImg,
    accentColor: '#38bdf8',
  },
  {
    id: 'combo-streak',
    trigger: 'combo',
    caption: 'Paisa hi Paisa Hoga!',
    subtext: 'Stacking glowing laddoos like a palace landlord.',
    image: '/meme6.jpg',
    fallbackImage: memeDanceModeImg,
    accentColor: '#fbbf24',
  },
  {
    id: 'roast-low',
    trigger: 'gameOver',
    caption: 'Abhi Maza Aayega Na Bhidu… nahi, khatam.',
    subtext: 'The haunted door barely moved and you surrendered.',
    image: '/meme_gameover1.jpg',
    fallbackImage: memeRoastGameoverImg,
    accentColor: '#ef4444',
  },
  {
    id: 'roast-mid',
    trigger: 'gameOver',
    caption: '21 Din Mein Double? Pehle Door Se Bacho!',
    subtext: 'Solid sprint, tragic ending. The laddoo survived though.',
    image: '/meme_gameover2.jpg',
    fallbackImage: memeGhostShockImg,
    accentColor: '#f97316',
  },
  {
    id: 'roast-high',
    trigger: 'gameOver',
    caption: 'Rooh Baba Approved Run!',
    subtext: 'Even the ghost stopped to clap before closing the door.',
    image: '/meme_gameover3.jpg',
    fallbackImage: memeDanceModeImg,
    accentColor: '#f59e0b',
  },
];

export interface CharacterProfile {
  id: string;
  slotIndex: number;
  name: string;
  roleTitle: string;
  /** Static portrait file inside `/public/` (`/char1.png` .. `/char5.png`). */
  defaultImage: string;
  /** Uploaded data URL saved in localStorage (takes priority over defaultImage). */
  customPhoto: string | null;
  /** Runner outfit accent colors rendered on the 3D-perspective canvas avatar. */
  outfitPrimary: string;
  outfitSecondary: string;
  scarfColor: string;
  skinTone: string;
  hairColor: string;
  accessory: 'headband' | 'tilak' | 'shades' | 'dupatta' | 'turban';
}

export const DEFAULT_CHARACTERS: CharacterProfile[] = [
  {
    id: 'char-1',
    slotIndex: 1,
    name: 'Name 1',
    roleTitle: 'Rooh Runner',
    defaultImage: '/char1.png',
    customPhoto: null,
    outfitPrimary: '#f59e0b',
    outfitSecondary: '#78350f',
    scarfColor: '#fb7185',
    skinTone: '#d99b6c',
    hairColor: '#1f1612',
    accessory: 'headband',
  },
  {
    id: 'char-2',
    slotIndex: 2,
    name: 'Name 2',
    roleTitle: 'Chhote Sprinter',
    defaultImage: '/char2.png',
    customPhoto: null,
    outfitPrimary: '#ea580c',
    outfitSecondary: '#fef3c7',
    scarfColor: '#facc15',
    skinTone: '#c9885b',
    hairColor: '#1c1917',
    accessory: 'tilak',
  },
  {
    id: 'char-3',
    slotIndex: 3,
    name: 'Name 3',
    roleTitle: 'Ghungroo Ace',
    defaultImage: '/char3.png',
    customPhoto: null,
    outfitPrimary: '#e11d48',
    outfitSecondary: '#fde68a',
    scarfColor: '#f43f5e',
    skinTone: '#e0ab82',
    hairColor: '#18100d',
    accessory: 'dupatta',
  },
  {
    id: 'char-4',
    slotIndex: 4,
    name: 'Name 4',
    roleTitle: 'Swagger Pro',
    defaultImage: '/char4.png',
    customPhoto: null,
    outfitPrimary: '#0d9488',
    outfitSecondary: '#ccfbf1',
    scarfColor: '#fbbf24',
    skinTone: '#c07e52',
    hairColor: '#171717',
    accessory: 'shades',
  },
  {
    id: 'char-5',
    slotIndex: 5,
    name: 'Name 5',
    roleTitle: 'Palace Guard',
    defaultImage: '/char5.png',
    customPhoto: null,
    outfitPrimary: '#7c3aed',
    outfitSecondary: '#ddd6fe',
    scarfColor: '#38bdf8',
    skinTone: '#d49468',
    hairColor: '#1c1410',
    accessory: 'turban',
  },
];

export interface LeaderboardEntry {
  id: string;
  name: string;
  characterId: string;
  score: number;
  coins: number;
  distance: number;
  createdAt: string;
  avatarSnapshot?: string | null;
}

export interface HudSnapshot {
  score: number;
  coins: number;
  distance: number;
  combo: number;
  speedPercent: number;
  hasShield: boolean;
  highScore: number;
  isMuted: boolean;
  songName: string;
}

/** Physics & perspective tuning constants */
export const RUNNER_CONFIG = {
  LANE_WIDTH: 2.35, // world units between lane centers
  LANE_SWITCH_SPEED: 14.5, // snappiness of lane interpolation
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
  CLOSE_CALL_MARGIN_Z: 2.4,
  MILESTONE_STEP: 500,
};

export type MemeSoundId =
  | 'jump'
  | 'dodge'
  | 'milestone'
  | 'closeCall'
  | 'combo'
  | 'gameOver';

export interface MemeSoundEntry {
  id: MemeSoundId;
  label: string;
  description: string;
  /** Optional static MP3 path in `/public/`. */
  file: string;
  /** Name of the built-in Web Audio API fallback sound effect. */
  defaultLabel: string;
  /** Playback volume (0..1). */
  volume: number;
  /** Minimum delay (ms) between consecutive triggers to keep audio crisp. */
  cooldownMs: number;
}

/**
 * Easy-to-edit Meme Sound Effects Array!
 * Drop `/meme1.mp3` .. `/meme6.mp3` into `/public/`, OR upload custom clips
 * inside the Sound Settings panel while Edit Mode is unlocked.
 */
export const MEME_SOUNDS: MemeSoundEntry[] = [
  {
    id: 'jump',
    label: 'Jump',
    description: 'Plays when leaping over barriers',
    file: '/meme1.mp3',
    defaultLabel: 'Cartoon Boing',
    volume: 0.72,
    cooldownMs: 140,
  },
  {
    id: 'dodge',
    label: 'Lane Dodge',
    description: 'Plays on left or right lane shift',
    file: '/meme2.mp3',
    defaultLabel: 'Swoosh Zip',
    volume: 0.58,
    cooldownMs: 130,
  },
  {
    id: 'milestone',
    label: '500-pt Milestone',
    description: 'Plays every 500 points',
    file: '/meme3.mp3',
    defaultLabel: 'Dramatic Boom + Fanfare',
    volume: 0.85,
    cooldownMs: 800,
  },
  {
    id: 'closeCall',
    label: 'Close Call',
    description: 'Plays on narrow dodges and jumps',
    file: '/meme4.mp3',
    defaultLabel: 'Ghungroo Ding',
    volume: 0.78,
    cooldownMs: 650,
  },
  {
    id: 'combo',
    label: 'High Combo',
    description: 'Plays on big laddoo streaks',
    file: '/meme5.mp3',
    defaultLabel: 'Paisa Arpeggio',
    volume: 0.78,
    cooldownMs: 900,
  },
  {
    id: 'gameOver',
    label: 'Game Over / Crash',
    description: 'Plays when hitting an obstacle',
    file: '/meme6.mp3',
    defaultLabel: 'Boom + Sad Trombone',
    volume: 0.88,
    cooldownMs: 500,
  },
];
