import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isOwnerUser,
  OperationType,
} from './firebase';
import {
  CharacterProfile,
  DEFAULT_CHARACTERS,
  MemeSoundId,
} from '../game/constants';
import {
  loadCachedTrack,
  removeCachedTrack,
  saveCachedTrack,
} from '../game/storage';

// Limits mirrored verbatim from firebase-blueprint.json & firestore.rules
export const MAX_NAME_LEN = 18;
export const MAX_PHOTO_CHARS = 120_000;
export const MAX_TRACK_NAME_LEN = 80;
export const MAX_TRACK_BYTES = 7_900_000; // safely below 8.5 MB rule cap
export const RAW_CHUNK_BYTES = 330_000; // ~440,000 base64 chars, below 480,000 cap
export const MAX_CHUNKS = 24;

export type CloudTrackId =
  | 'bg-song'
  | 'meme-jump'
  | 'meme-dodge'
  | 'meme-milestone'
  | 'meme-closeCall'
  | 'meme-combo'
  | 'meme-gameOver';

export function memeIdToTrackId(id: MemeSoundId): CloudTrackId {
  return `meme-${id}` as CloudTrackId;
}

export function trackIdToMemeId(trackId: string): MemeSoundId | null {
  if (!trackId.startsWith('meme-')) return null;
  const suffix = trackId.slice(5) as MemeSoundId;
  if (
    suffix === 'jump' ||
    suffix === 'dodge' ||
    suffix === 'milestone' ||
    suffix === 'closeCall' ||
    suffix === 'combo' ||
    suffix === 'gameOver'
  ) {
    return suffix;
  }
  return null;
}

export interface CloudGameConfig {
  isPublic: boolean;
  rosterVersion: number;
  bgSongVersion: number;
  bgSongName: string;
  bgSongExternalUrl?: string;
}

export interface CloudCharacterSlot {
  id: string;
  slotIndex: number;
  name: string;
  photoDataUrl: string;
}

export interface CloudAudioTrackMeta {
  trackId: CloudTrackId;
  name: string;
  mimeType: string;
  externalUrl: string;
  chunkCount: number;
  totalBytes: number;
  version: number;
}

export interface CloudGameSnapshot {
  config: CloudGameConfig | null;
  characters: CloudCharacterSlot[];
  audioTracks: CloudAudioTrackMeta[];
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function requireOwnerUid(): string {
  const user = auth.currentUser;
  if (!user || !isOwnerUser(user)) {
    throw new Error('Sign in with the owner Google account to save shared changes.');
  }
  return user.uid;
}

function safeMimeType(file: File): string {
  const raw = (file.type || '').trim();
  if (/^audio\/[a-zA-Z0-9.+\-]+$/.test(raw) && raw.length <= 64) {
    return raw;
  }
  if (/\.wav$/i.test(file.name)) return 'audio/wav';
  if (/\.ogg$/i.test(file.name)) return 'audio/ogg';
  if (/\.m4a$/i.test(file.name)) return 'audio/mp4';
  return 'audio/mpeg';
}

function cleanTrackName(rawName: string): string {
  const stripped = rawName.replace(/\.[^/.]+$/, '').trim();
  return (stripped || 'Custom Track').slice(0, MAX_TRACK_NAME_LEN);
}

// ==================== PUBLIC READS (ALL PLAYERS) ====================

export async function fetchCloudGameSnapshot(): Promise<CloudGameSnapshot> {
  let config: CloudGameConfig | null = null;
  const characters: CloudCharacterSlot[] = [];
  const audioTracks: CloudAudioTrackMeta[] = [];

  try {
    const configSnap = await getDoc(doc(db, 'gameConfig', 'main'));
    if (configSnap.exists()) {
      const data = configSnap.data();
      config = {
        isPublic: Boolean(data.isPublic),
        rosterVersion: Number(data.rosterVersion || 0),
        bgSongVersion: Number(data.bgSongVersion || 0),
        bgSongName: String(data.bgSongName || 'Synth Beat (Built-in)'),
        bgSongExternalUrl:
          typeof data.bgSongExternalUrl === 'string' ? data.bgSongExternalUrl : '',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'gameConfig/main');
  }

  try {
    const charsQ = query(
      collection(db, 'characters'),
      where('isPublic', '==', true),
      limit(10)
    );
    const charsSnap = await getDocs(charsQ);
    charsSnap.forEach((docSnap) => {
      const data = docSnap.data();
      characters.push({
        id: docSnap.id,
        slotIndex: Number(data.slotIndex || 1),
        name: String(data.name || ''),
        photoDataUrl: typeof data.photoDataUrl === 'string' ? data.photoDataUrl : '',
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'characters');
  }

  try {
    const tracksQ = query(
      collection(db, 'audioTracks'),
      where('isPublic', '==', true),
      limit(10)
    );
    const tracksSnap = await getDocs(tracksQ);
    tracksSnap.forEach((docSnap) => {
      const data = docSnap.data();
      audioTracks.push({
        trackId: docSnap.id as CloudTrackId,
        name: String(data.name || 'Custom Track'),
        mimeType: String(data.mimeType || 'audio/mpeg'),
        externalUrl: typeof data.externalUrl === 'string' ? data.externalUrl : '',
        chunkCount: Number(data.chunkCount || 0),
        totalBytes: Number(data.totalBytes || 0),
        version: Number(data.version || 1),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'audioTracks');
  }

  return { config, characters, audioTracks };
}

export function mergeCloudCharacters(
  base: CharacterProfile[],
  cloudSlots: CloudCharacterSlot[]
): CharacterProfile[] {
  if (cloudSlots.length === 0) return base;
  return DEFAULT_CHARACTERS.map((def) => {
    const cloud = cloudSlots.find((s) => s.id === def.id);
    if (!cloud) {
      return base.find((b) => b.id === def.id) || def;
    }
    return {
      ...def,
      name: cloud.name.trim() ? cloud.name.trim().slice(0, MAX_NAME_LEN) : def.name,
      customPhoto: cloud.photoDataUrl ? cloud.photoDataUrl : null,
    };
  });
}

export async function fetchCloudAudioTrack(
  meta: CloudAudioTrackMeta
): Promise<{ blob?: Blob; externalUrl?: string; name: string; version: number } | null> {
  if (meta.externalUrl) {
    return { externalUrl: meta.externalUrl, name: meta.name, version: meta.version };
  }

  if (meta.chunkCount <= 0) return null;

  // Serve directly from IndexedDB when cached version matches cloud version
  const cached = await loadCachedTrack(meta.trackId);
  if (cached && cached.version === meta.version && cached.blob.size > 0) {
    return { blob: cached.blob, name: meta.name, version: meta.version };
  }

  try {
    const path = `audioTracks/${meta.trackId}/chunks`;
    const chunksQ = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(MAX_CHUNKS)
    );
    const snap = await getDocs(chunksQ);
    const parts: { index: number; bytes: Uint8Array }[] = [];

    snap.forEach((docSnap) => {
      const data = docSnap.data();
      const idx = Number(data.index);
      const b64 = String(data.data || '');
      if (Number.isInteger(idx) && idx >= 0 && idx < meta.chunkCount && b64) {
        parts.push({ index: idx, bytes: base64ToUint8(b64) });
      }
    });

    if (parts.length < meta.chunkCount) {
      return null;
    }

    parts.sort((a, b) => a.index - b.index);
    const blob = new Blob(
      parts.map((p) => p.bytes.buffer.slice(p.bytes.byteOffset, p.bytes.byteOffset + p.bytes.byteLength) as ArrayBuffer),
      { type: meta.mimeType || 'audio/mpeg' }
    );

    await saveCachedTrack(meta.trackId, blob, meta.name, meta.version);
    return { blob, name: meta.name, version: meta.version };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `audioTracks/${meta.trackId}/chunks`);
  }
}

// ==================== OWNER WRITES (VERIFIED ADMIN ONLY) ====================

async function ensureGameConfigExists(uid: string): Promise<CloudGameConfig> {
  const ref = doc(db, 'gameConfig', 'main');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        isPublic: true,
        rosterVersion: Number(data.rosterVersion || 0),
        bgSongVersion: Number(data.bgSongVersion || 0),
        bgSongName: String(data.bgSongName || 'Synth Beat (Built-in)'),
        bgSongExternalUrl:
          typeof data.bgSongExternalUrl === 'string' ? data.bgSongExternalUrl : '',
      };
    }

    const initial = {
      isPublic: true,
      rosterVersion: 0,
      bgSongVersion: 0,
      bgSongName: 'Synth Beat (Built-in)',
      bgSongExternalUrl: '',
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    };
    await setDoc(ref, initial);
    return {
      isPublic: true,
      rosterVersion: 0,
      bgSongVersion: 0,
      bgSongName: 'Synth Beat (Built-in)',
      bgSongExternalUrl: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'gameConfig/main');
  }
}

export async function saveCharacterSlotToCloud(
  character: CharacterProfile
): Promise<void> {
  const uid = requireOwnerUid();
  const safeName = (character.name.trim() || `Name ${character.slotIndex}`).slice(
    0,
    MAX_NAME_LEN
  );
  const photoDataUrl = character.customPhoto || '';

  if (photoDataUrl.length > MAX_PHOTO_CHARS) {
    throw new Error('Photo is too large to save to cloud. Try another image.');
  }

  const ref = doc(db, 'characters', character.id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: safeName,
        photoDataUrl,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    } else {
      await setDoc(ref, {
        isPublic: true,
        slotIndex: character.slotIndex,
        name: safeName,
        photoDataUrl,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }

    const config = await ensureGameConfigExists(uid);
    await updateDoc(doc(db, 'gameConfig', 'main'), {
      rosterVersion: Math.min(config.rosterVersion + 1, 999_999),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `characters/${character.id}`);
  }
}

export async function saveAllCharactersToCloud(
  characters: CharacterProfile[]
): Promise<void> {
  const uid = requireOwnerUid();
  for (const char of characters) {
    const safeName = (char.name.trim() || `Name ${char.slotIndex}`).slice(0, MAX_NAME_LEN);
    const photoDataUrl = char.customPhoto || '';
    if (photoDataUrl.length > MAX_PHOTO_CHARS) {
      throw new Error(`${safeName}'s photo is too large. Please re-upload it.`);
    }
    const ref = doc(db, 'characters', char.id);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          name: safeName,
          photoDataUrl,
          updatedAt: serverTimestamp(),
          updatedBy: uid,
        });
      } else {
        await setDoc(ref, {
          isPublic: true,
          slotIndex: char.slotIndex,
          name: safeName,
          photoDataUrl,
          updatedAt: serverTimestamp(),
          updatedBy: uid,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `characters/${char.id}`);
    }
  }

  const config = await ensureGameConfigExists(uid);
  try {
    await updateDoc(doc(db, 'gameConfig', 'main'), {
      rosterVersion: Math.min(config.rosterVersion + 1, 999_999),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'gameConfig/main');
  }
}

export async function uploadAudioTrackToCloud(
  trackId: CloudTrackId,
  file: File,
  onProgress?: (percent: number) => void
): Promise<CloudAudioTrackMeta> {
  const uid = requireOwnerUid();

  if (file.size > MAX_TRACK_BYTES) {
    throw new Error(
      'Audio file is over 7.5 MB. Trim/compress the MP3 slightly (e.g. 128 kbps) and try again.'
    );
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const totalBytes = bytes.byteLength;
  const chunkCount = Math.ceil(totalBytes / RAW_CHUNK_BYTES);

  if (chunkCount === 0 || chunkCount > MAX_CHUNKS) {
    throw new Error('Audio file is empty or exceeds the maximum chunk limit.');
  }

  const mimeType = safeMimeType(file);
  const name = cleanTrackName(file.name);
  const trackRef = doc(db, 'audioTracks', trackId);

  let oldChunkCount = 0;
  let nextVersion = 1;
  let parentExists = false;

  try {
    const existingSnap = await getDoc(trackRef);
    if (existingSnap.exists()) {
      parentExists = true;
      const data = existingSnap.data();
      oldChunkCount = Number(data.chunkCount || 0);
      nextVersion = Math.min(Number(data.version || 0) + 1, 999_999);
    } else {
      // Create parent doc first so Master Gate `exists()` passes for chunk writes
      await setDoc(trackRef, {
        isPublic: true,
        trackId,
        name,
        mimeType,
        externalUrl: '',
        chunkCount: 0,
        totalBytes: 0,
        version: 1,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
      parentExists = true;
      nextVersion = 1;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `audioTracks/${trackId}`);
  }

  // Write chunks sequentially for steady progress and low memory spikes
  for (let i = 0; i < chunkCount; i += 1) {
    const start = i * RAW_CHUNK_BYTES;
    const end = Math.min(start + RAW_CHUNK_BYTES, totalBytes);
    const b64 = uint8ToBase64(bytes.subarray(start, end));
    const chunkRef = doc(db, 'audioTracks', trackId, 'chunks', String(i));

    try {
      const chunkSnap = await getDoc(chunkRef);
      if (chunkSnap.exists()) {
        await updateDoc(chunkRef, {
          version: nextVersion,
          data: b64,
          updatedAt: serverTimestamp(),
          updatedBy: uid,
        });
      } else {
        await setDoc(chunkRef, {
          isPublic: true,
          trackId,
          index: i,
          version: nextVersion,
          data: b64,
          updatedAt: serverTimestamp(),
          updatedBy: uid,
        });
      }
      onProgress?.(Math.round(((i + 1) / chunkCount) * 100));
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `audioTracks/${trackId}/chunks/${i}`);
    }
  }

  // Flip parent metadata to the new version only AFTER all chunks succeeded
  if (parentExists) {
    try {
      await updateDoc(trackRef, {
        name,
        mimeType,
        externalUrl: '',
        chunkCount,
        totalBytes,
        version: nextVersion,
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `audioTracks/${trackId}`);
    }
  }

  // Clean up stale leftover chunks if new audio is shorter than previous upload
  for (let i = chunkCount; i < oldChunkCount; i += 1) {
    try {
      await deleteDoc(doc(db, 'audioTracks', trackId, 'chunks', String(i)));
    } catch {
      // Non-fatal cleanup
    }
  }

  if (trackId === 'bg-song') {
    const config = await ensureGameConfigExists(uid);
    try {
      await updateDoc(doc(db, 'gameConfig', 'main'), {
        bgSongVersion: nextVersion,
        bgSongName: name,
        bgSongExternalUrl: '',
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'gameConfig/main');
    }
    void config;
  }

  await saveCachedTrack(trackId, new Blob([bytes], { type: mimeType }), name, nextVersion);

  return {
    trackId,
    name,
    mimeType,
    externalUrl: '',
    chunkCount,
    totalBytes,
    version: nextVersion,
  };
}

export async function deleteAudioTrackFromCloud(trackId: CloudTrackId): Promise<void> {
  const uid = requireOwnerUid();
  const trackRef = doc(db, 'audioTracks', trackId);

  try {
    const snap = await getDoc(trackRef);
    if (snap.exists()) {
      const chunkCount = Number(snap.data().chunkCount || 0);
      for (let i = 0; i < chunkCount; i += 1) {
        try {
          await deleteDoc(doc(db, 'audioTracks', trackId, 'chunks', String(i)));
        } catch {
          // ignore missing chunks
        }
      }
      await deleteDoc(trackRef);
    }

    if (trackId === 'bg-song') {
      const config = await ensureGameConfigExists(uid);
      await updateDoc(doc(db, 'gameConfig', 'main'), {
        bgSongVersion: Math.min(config.bgSongVersion + 1, 999_999),
        bgSongName: 'Synth Beat (Built-in)',
        bgSongExternalUrl: '',
        updatedAt: serverTimestamp(),
        updatedBy: uid,
      });
    }

    await removeCachedTrack(trackId);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `audioTracks/${trackId}`);
  }
}
