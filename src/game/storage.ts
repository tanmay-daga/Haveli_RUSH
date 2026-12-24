import { CharacterProfile, DEFAULT_CHARACTERS, LeaderboardEntry } from './constants';

const STORAGE_KEYS = {
  CHARACTERS: 'haveli_rush_characters_v1',
  LEADERBOARD: 'haveli_rush_leaderboard_v1',
  SELECTED_ID: 'haveli_rush_selected_char_v1',
  MUTED: 'haveli_rush_muted_v1',
  EDIT_LOCKED: 'haveli_rush_edit_locked_v1',
  CUSTOM_SONG_NAME: 'haveli_rush_custom_song_name_v1',
};

const AUDIO_DB_NAME = 'haveli_rush_audio_db';
const AUDIO_STORE_NAME = 'tracks';
const CUSTOM_SONG_KEY = 'custom_bg_song';

// ==================== CHARACTERS & PREFERENCES ====================

export function loadCharacters(): CharacterProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CHARACTERS);
    if (!raw) return DEFAULT_CHARACTERS;
    const saved = JSON.parse(raw) as Partial<CharacterProfile>[];
    if (!Array.isArray(saved)) return DEFAULT_CHARACTERS;

    return DEFAULT_CHARACTERS.map((def) => {
      const match = saved.find((s) => s.id === def.id);
      if (!match) return def;
      return {
        ...def,
        name:
          typeof match.name === 'string' && match.name.trim()
            ? match.name.trim().slice(0, 18)
            : def.name,
        customPhoto: typeof match.customPhoto === 'string' ? match.customPhoto : null,
      };
    });
  } catch {
    return DEFAULT_CHARACTERS;
  }
}

export function saveCharacters(characters: CharacterProfile[]): boolean {
  try {
    const payload = characters.map((c) => ({
      id: c.id,
      name: c.name,
      customPhoto: c.customPhoto,
    }));
    localStorage.setItem(STORAGE_KEYS.CHARACTERS, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function loadSelectedCharacterId(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.SELECTED_ID) || DEFAULT_CHARACTERS[0].id;
  } catch {
    return DEFAULT_CHARACTERS[0].id;
  }
}

export function saveSelectedCharacterId(id: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SELECTED_ID, id);
  } catch {
    // ignore
  }
}

export function loadEditLocked(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.EDIT_LOCKED) === 'true';
  } catch {
    return false;
  }
}

export function saveEditLocked(locked: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.EDIT_LOCKED, locked ? 'true' : 'false');
  } catch {
    // ignore
  }
}

export function loadMutePreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.MUTED) === 'true';
  } catch {
    return false;
  }
}

export function saveMutePreference(muted: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.MUTED, muted ? 'true' : 'false');
  } catch {
    // ignore
  }
}

// ==================== LEADERBOARD ====================

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LEADERBOARD);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LeaderboardEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => typeof entry?.score === 'number' && Number.isFinite(entry.score))
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  } catch {
    return [];
  }
}

export function saveScoreToLeaderboard(
  entry: Omit<LeaderboardEntry, 'id' | 'createdAt'>
): LeaderboardEntry[] {
  const existing = loadLeaderboard();
  const nextEntry: LeaderboardEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
  };

  const merged = [...existing, nextEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((item, idx) => ({
      ...item,
      avatarSnapshot: idx < 5 ? item.avatarSnapshot : null,
    }));

  try {
    localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(merged));
  } catch {
    const lightweight = merged.map((item) => ({ ...item, avatarSnapshot: null }));
    try {
      localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(lightweight));
    } catch {
      // ignore
    }
  }
  return merged;
}

export function clearLeaderboard(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.LEADERBOARD);
  } catch {
    // ignore
  }
}

// ==================== PHOTO COVER-CROP PROCESSING ====================

export function processFriendPhotoFile(
  file: File,
  width = 240,
  height = 278,
  maxDataUrlChars = 110_000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        // True cover-scaling crop centered with gentle upper bias so faces aren't cropped
        const targetRatio = width / height;
        const srcRatio = img.width / img.height;
        let sx = 0;
        let sy = 0;
        let sWidth = img.width;
        let sHeight = img.height;

        if (srcRatio > targetRatio) {
          sWidth = img.height * targetRatio;
          sx = (img.width - sWidth) / 2;
        } else {
          sHeight = img.width / targetRatio;
          sy = Math.max(0, (img.height - sHeight) * 0.22);
        }

        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, width, height);

        // Adaptive JPEG quality ensures portraits stay crisp and well under the cloud size cap
        const qualities = [0.82, 0.72, 0.62, 0.5];
        for (const q of qualities) {
          const encoded = canvas.toDataURL('image/jpeg', q);
          if (encoded.length <= maxDataUrlChars) {
            resolve(encoded);
            return;
          }
        }
        resolve(canvas.toDataURL('image/jpeg', 0.42));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// ==================== PERSISTED AUDIO CACHE (IndexedDB + localStorage name) ====================

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(AUDIO_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        db.createObjectStore(AUDIO_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB error'));
  });
}

export interface CachedAudioRecord {
  blob: Blob;
  name: string;
  version: number;
}

export async function saveCachedTrack(
  key: string,
  blob: Blob,
  name: string,
  version: number
): Promise<void> {
  if (key === 'bg-song' || key === CUSTOM_SONG_KEY) {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_SONG_NAME, name);
    } catch {
      // ignore
    }
  }
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
      tx.objectStore(AUDIO_STORE_NAME).put({ blob, name, version }, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Gracefully stay session-only if IndexedDB is blocked
  }
}

export async function loadCachedTrack(key: string): Promise<CachedAudioRecord | null> {
  try {
    const db = await openAudioDb();
    const record = await new Promise<CachedAudioRecord | null>((resolve) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
      const req = tx.objectStore(AUDIO_STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as CachedAudioRecord) || null);
      req.onerror = () => resolve(null);
    });
    db.close();
    return record;
  } catch {
    return null;
  }
}

export async function removeCachedTrack(key: string): Promise<void> {
  if (key === 'bg-song' || key === CUSTOM_SONG_KEY) {
    try {
      localStorage.removeItem(STORAGE_KEYS.CUSTOM_SONG_NAME);
    } catch {
      // ignore
    }
  }
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
      tx.objectStore(AUDIO_STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function saveCustomSong(file: File): Promise<void> {
  const cleanName = file.name.replace(/\.[^/.]+$/, '');
  await saveCachedTrack(CUSTOM_SONG_KEY, file, cleanName, Date.now());
}

export async function loadSavedCustomSong(): Promise<{ blob: Blob; name: string } | null> {
  const cloudCached = await loadCachedTrack('bg-song');
  if (cloudCached?.blob) return cloudCached;
  return loadCachedTrack(CUSTOM_SONG_KEY);
}

export function loadSavedSongName(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.CUSTOM_SONG_NAME);
  } catch {
    return null;
  }
}
