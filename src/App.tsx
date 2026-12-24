import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  Pause,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CharacterProfile,
  GameState,
  HudSnapshot,
  LeaderboardEntry,
  MEMES,
  MemeEntry,
  MemeSoundId,
  MemeTrigger,
} from './game/constants';
import {
  clearLeaderboard,
  loadCharacters,
  loadLeaderboard,
  loadMutePreference,
  loadSavedSongName,
  loadSelectedCharacterId,
  processFriendPhotoFile,
  saveCharacters,
  saveMutePreference,
  saveScoreToLeaderboard,
  saveSelectedCharacterId,
} from './game/storage';
import { audioEngine, MemeSoundStatus } from './game/audioEngine';
import { HaveliRunnerEngine } from './game/runnerEngine';
import { auth, googleProvider, isOwnerUser } from './firebase/firebase';
import {
  deleteAudioTrackFromCloud,
  fetchCloudAudioTrack,
  fetchCloudGameSnapshot,
  memeIdToTrackId,
  mergeCloudCharacters,
  saveCharacterSlotToCloud,
  trackIdToMemeId,
  uploadAudioTrackToCloud,
} from './firebase/cloudStore';
import { CharacterSelect } from './components/CharacterSelect';
import { MemeOverlay } from './components/MemeOverlay';
import { GameOverModal } from './components/GameOverModal';
import { LeaderboardDrawer } from './components/LeaderboardDrawer';
import { SoundSettingsModal } from './components/SoundSettingsModal';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HaveliRunnerEngine | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const memeTimersRef = useRef<number[]>([]);
  const lastMemeIdxRef = useRef<Record<string, number>>({});
  const renameTimersRef = useRef<Record<string, number>>({});

  // Persistent roster (hydrated from Firebase for all players, cached locally)
  const [characters, setCharacters] = useState<CharacterProfile[]>(() => loadCharacters());
  const [selectedId, setSelectedId] = useState<string>(() => loadSelectedCharacterId());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    const m = loadMutePreference();
    audioEngine.setMuted(m);
    return m;
  });

  // Owner auth & Edit Mode lock state (public visitors always start cleanly locked)
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isEditLocked, setIsEditLocked] = useState<boolean>(true);
  const [isAuthBusy, setIsAuthBusy] = useState<boolean>(false);
  const [cloudStatus, setCloudStatus] = useState<string | null>(null);
  const [songUploadProgress, setSongUploadProgress] = useState<number | null>(null);

  // UI & game flow state
  const [gameState, setGameState] = useState<GameState>('SELECT');
  const [songName, setSongName] = useState<string>(
    () => loadSavedSongName() || audioEngine.getSongName()
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [soundSettingsOpen, setSoundSettingsOpen] = useState(false);
  const [memeSoundStatuses, setMemeSoundStatuses] = useState<MemeSoundStatus[]>(() =>
    audioEngine.getMemeSoundStatuses()
  );

  // Active HUD snapshot (throttled ~15Hz from engine)
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    coins: 0,
    distance: 0,
    combo: 0,
    speedPercent: 0,
    hasShield: false,
    highScore: loadLeaderboard()[0]?.score ?? 0,
    isMuted: loadMutePreference(),
    songName: loadSavedSongName() || audioEngine.getSongName(),
  });

  // Non-blocking meme popup state
  const [activeMeme, setActiveMeme] = useState<{ entry: MemeEntry; score: number } | null>(null);
  const [memeExiting, setMemeExiting] = useState(false);

  // End-of-run summary state
  const [gameOverStats, setGameOverStats] = useState<{
    score: number;
    coins: number;
    distance: number;
    isNewBest: boolean;
    roastMeme: MemeEntry;
  } | null>(null);

  const isOwner = isOwnerUser(authUser);
  const selectedCharacter =
    characters.find((c) => c.id === selectedId) || characters[0];

  const charactersRef = useRef(characters);
  charactersRef.current = characters;

  // Track owner Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (!isOwnerUser(user)) {
        setIsEditLocked(true);
        setSoundSettingsOpen(false);
      }
    });
    return unsubscribe;
  }, []);

  // Hydrate cached local song first, then pull canonical shared roster & audio from Firebase
  useEffect(() => {
    let active = true;

    async function hydrateGameData() {
      const localSongName = await audioEngine.hydrateSavedSong();
      if (active && localSongName) {
        setSongName(localSongName);
      }

      try {
        const snapshot = await fetchCloudGameSnapshot();
        if (!active) return;

        if (snapshot.characters.length > 0) {
          const merged = mergeCloudCharacters(charactersRef.current, snapshot.characters);
          setCharacters(merged);
          saveCharacters(merged);
        }

        // Load shared background music and meme sound effects (IndexedDB version-cached)
        for (const meta of snapshot.audioTracks) {
          try {
            const loaded = await fetchCloudAudioTrack(meta);
            if (!active || !loaded) continue;

            if (meta.trackId === 'bg-song') {
              audioEngine.applyCloudSong(loaded);
              setSongName(loaded.name);
            } else {
              const memeId = trackIdToMemeId(meta.trackId);
              if (memeId) {
                audioEngine.applyCloudMemeSound(memeId, loaded);
              }
            }
          } catch {
            // Gracefully fall back to cached or built-in audio if one clip fails
          }
        }

        if (active) {
          setMemeSoundStatuses(audioEngine.getMemeSoundStatuses());
        }
      } catch {
        // Offline or initial empty database: keep local defaults smoothly
      }
    }

    void hydrateGameData();
    return () => {
      active = false;
    };
  }, []);

  const clearMemeTimers = useCallback(() => {
    memeTimersRef.current.forEach((id) => window.clearTimeout(id));
    memeTimersRef.current = [];
  }, []);

  const pickMeme = useCallback((trigger: MemeTrigger, score: number): MemeEntry => {
    const pool = MEMES.filter((m) => m.trigger === trigger);
    if (pool.length === 0) return MEMES[0];

    if (trigger === 'gameOver') {
      if (score >= 1800) return pool.find((m) => m.id === 'roast-high') || pool[0];
      if (score >= 600) return pool.find((m) => m.id === 'roast-mid') || pool[0];
      return pool.find((m) => m.id === 'roast-low') || pool[0];
    }

    const prev = lastMemeIdxRef.current[trigger] ?? -1;
    const nextIdx = (prev + 1) % pool.length;
    lastMemeIdxRef.current[trigger] = nextIdx;
    return pool[nextIdx];
  }, []);

  const showMemePopup = useCallback(
    (trigger: MemeTrigger, score: number) => {
      clearMemeTimers();
      const entry = pickMeme(trigger, score);
      setMemeExiting(false);
      setActiveMeme({ entry, score });

      const exitTimer = window.setTimeout(() => setMemeExiting(true), 2550);
      const hideTimer = window.setTimeout(() => {
        setActiveMeme(null);
        setMemeExiting(false);
      }, 2800);
      memeTimersRef.current = [exitTimer, hideTimer];
    },
    [clearMemeTimers, pickMeme]
  );

  const selectedCharRef = useRef(selectedCharacter);
  selectedCharRef.current = selectedCharacter;
  const leaderboardRef = useRef(leaderboard);
  leaderboardRef.current = leaderboard;

  // Boot the 60fps 3D-perspective canvas engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new HaveliRunnerEngine(
      canvas,
      selectedCharRef.current,
      leaderboardRef.current[0]?.score ?? 0,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
          setSongName(snapshot.songName);
        },
        onMemeTrigger: (trigger, score) => showMemePopup(trigger, score),
        onGameOver: (stats) => {
          clearMemeTimers();
          setActiveMeme(null);
          const prevBest = leaderboardRef.current[0]?.score ?? 0;
          const isNewBest = stats.score > prevBest && stats.score > 0;
          const activeChar = selectedCharRef.current;
          const nextBoard = saveScoreToLeaderboard({
            name: activeChar.name,
            characterId: activeChar.id,
            score: stats.score,
            coins: stats.coins,
            distance: stats.distance,
            avatarSnapshot: activeChar.customPhoto,
          });
          setLeaderboard(nextBoard);
          engine.setHighScore(nextBoard[0]?.score ?? stats.score);

          setGameOverStats({
            ...stats,
            isNewBest,
            roastMeme: pickMeme('gameOver', stats.score),
          });
          setGameState('GAME_OVER');
        },
      }
    );

    engineRef.current = engine;

    const onResize = () => engine.resize();
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      clearMemeTimers();
      Object.values(renameTimersRef.current).forEach((t) => window.clearTimeout(t));
      engine.destroy();
      engineRef.current = null;
    };
  }, [clearMemeTimers, pickMeme, showMemePopup]);

  useEffect(() => {
    engineRef.current?.setCharacter(selectedCharacter);
  }, [selectedCharacter]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const engine = engineRef.current;
      if (!engine) return;

      if (gameState === 'PLAYING') {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          engine.moveLeft();
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          engine.moveRight();
        } else if (
          e.key === 'ArrowUp' ||
          e.key === 'w' ||
          e.key === 'W' ||
          e.key === ' '
        ) {
          e.preventDefault();
          engine.jump();
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          e.preventDefault();
          engine.fastFall();
        } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          const paused = engine.togglePause();
          setGameState(paused ? 'PAUSED' : 'PLAYING');
        }
      } else if (gameState === 'PAUSED') {
        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === ' ') {
          e.preventDefault();
          const paused = engine.togglePause();
          setGameState(paused ? 'PAUSED' : 'PLAYING');
        }
      } else if (gameState === 'GAME_OVER' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStartGame();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Helper to commit a character slot cleanly to Firebase
  const persistCharacterSlotToCloud = useCallback(async (slot: CharacterProfile) => {
    setCloudStatus('Saving…');
    try {
      await saveCharacterSlotToCloud(slot);
      setCloudStatus('Saved for all players');
    } catch (err) {
      setCloudStatus(null);
      setUploadError(
        err instanceof Error ? err.message : 'Could not save changes to cloud.'
      );
    }
  }, []);

  // Character & Lock handlers
  const handleSelectCharacter = (id: string) => {
    setSelectedId(id);
    saveSelectedCharacterId(id);
    setUploadError(null);
  };

  const handleRenameCharacter = (id: string, name: string) => {
    if (isEditLocked || !isOwner) return;
    setUploadError(null);
    let updatedSlot: CharacterProfile | null = null;
    setCharacters((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== id) return c;
        updatedSlot = { ...c, name };
        return updatedSlot;
      });
      saveCharacters(updated);
      return updated;
    });

    // Debounce cloud writes (>= 1s) so typing never spams Firestore
    if (renameTimersRef.current[id]) {
      window.clearTimeout(renameTimersRef.current[id]);
    }
    setCloudStatus('Unsaved');
    renameTimersRef.current[id] = window.setTimeout(() => {
      const latest = charactersRef.current.find((c) => c.id === id);
      if (latest) {
        void persistCharacterSlotToCloud(latest);
      }
    }, 1000);
  };

  const handleRenameCommit = (id: string) => {
    if (isEditLocked || !isOwner) return;
    if (renameTimersRef.current[id]) {
      window.clearTimeout(renameTimersRef.current[id]);
      delete renameTimersRef.current[id];
    }
    const latest = charactersRef.current.find((c) => c.id === id);
    if (latest) {
      void persistCharacterSlotToCloud(latest);
    }
  };

  const handleUploadPhoto = async (id: string, file: File) => {
    if (isEditLocked || !isOwner) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload an image file (PNG, JPG, or WebP).');
      return;
    }
    try {
      const dataUrl = await processFriendPhotoFile(file, 240, 278, 110_000);
      let updatedSlot: CharacterProfile | null = null;
      setCharacters((prev) => {
        const updated = prev.map((c) => {
          if (c.id !== id) return c;
          updatedSlot = { ...c, customPhoto: dataUrl };
          return updatedSlot;
        });
        saveCharacters(updated);
        return updated;
      });
      if (updatedSlot) {
        await persistCharacterSlotToCloud(updatedSlot);
      }
    } catch {
      setUploadError('Could not read that image. Try another photo.');
    }
  };

  const handleResetPhoto = async (id: string) => {
    if (isEditLocked || !isOwner) return;
    setUploadError(null);
    let updatedSlot: CharacterProfile | null = null;
    setCharacters((prev) => {
      const updated = prev.map((c) => {
        if (c.id !== id) return c;
        updatedSlot = { ...c, customPhoto: null };
        return updatedSlot;
      });
      saveCharacters(updated);
      return updated;
    });
    if (updatedSlot) {
      await persistCharacterSlotToCloud(updatedSlot);
    }
  };

  const handleUploadSong = async (file: File) => {
    if (isEditLocked || !isOwner) return;
    setUploadError(null);
    setSongUploadProgress(1);
    setCloudStatus('Uploading song…');
    try {
      const loadedName = await audioEngine.loadCustomSong(file);
      setSongName(loadedName);
      if (isMuted) {
        setIsMuted(false);
        audioEngine.setMuted(false);
        saveMutePreference(false);
      }
      await uploadAudioTrackToCloud('bg-song', file, (pct) => {
        setSongUploadProgress(pct);
      });
      setCloudStatus('Saved for all players');
    } catch (err) {
      setCloudStatus(null);
      setUploadError(err instanceof Error ? err.message : 'Could not save song to cloud.');
    } finally {
      setSongUploadProgress(null);
    }
  };

  const handleToggleEditLock = async () => {
    setUploadError(null);

    if (!isEditLocked) {
      // Lock back down cleanly
      setIsEditLocked(true);
      setSoundSettingsOpen(false);
      setCloudStatus(null);
      return;
    }

    // Unlocking requires verified owner Google Sign-In
    if (isOwner) {
      setIsEditLocked(false);
      setCloudStatus('Ready to edit');
      return;
    }

    setIsAuthBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!isOwnerUser(result.user)) {
        await signOut(auth);
        setUploadError('Only the game owner account can edit the shared lineup.');
        return;
      }
      setIsEditLocked(false);
      setCloudStatus('Ready to edit');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setUploadError('Could not sign in with Google. Allow pop-ups and try again.');
      }
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      saveMutePreference(next);
      return next;
    });
  };

  const handleOpenSoundSettings = () => {
    if (isEditLocked || !isOwner) return;
    if (gameState === 'PLAYING' && engineRef.current) {
      engineRef.current.togglePause();
      setGameState('PAUSED');
    }
    setMemeSoundStatuses(audioEngine.getMemeSoundStatuses());
    setSoundSettingsOpen(true);
  };

  const handleUploadMemeSound = async (id: MemeSoundId, file: File) => {
    if (isEditLocked || !isOwner) return;
    setCloudStatus('Uploading SFX…');
    try {
      await audioEngine.uploadMemeSound(id, file);
      await uploadAudioTrackToCloud(memeIdToTrackId(id), file);
      setMemeSoundStatuses(audioEngine.getMemeSoundStatuses());
      setCloudStatus('Saved for all players');
    } catch (err) {
      setCloudStatus(null);
      throw err;
    }
  };

  const handleResetMemeSound = async (id: MemeSoundId) => {
    if (isEditLocked || !isOwner) return;
    audioEngine.resetMemeSound(id);
    setMemeSoundStatuses(audioEngine.getMemeSoundStatuses());
    setCloudStatus('Removing SFX…');
    try {
      await deleteAudioTrackFromCloud(memeIdToTrackId(id));
      setCloudStatus('Saved for all players');
    } catch {
      setCloudStatus(null);
    }
  };

  const handlePreviewMemeSound = (id: MemeSoundId) => {
    audioEngine.previewMemeSound(id);
  };

  const handleStartGame = () => {
    clearMemeTimers();
    setActiveMeme(null);
    setGameOverStats(null);
    setLeaderboardOpen(false);
    setSoundSettingsOpen(false);
    setUploadError(null);
    setGameState('PLAYING');
    engineRef.current?.startGame();
  };

  const handleReturnToSelect = () => {
    clearMemeTimers();
    setActiveMeme(null);
    setGameOverStats(null);
    setGameState('SELECT');
    engineRef.current?.returnToSelect();
  };

  const handleTogglePause = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const paused = engine.togglePause();
    setGameState(paused ? 'PAUSED' : 'PLAYING');
  };

  const handleClearScores = () => {
    clearLeaderboard();
    setLeaderboard([]);
    engineRef.current?.setHighScore(0);
    setHud((prev) => ({ ...prev, highScore: 0 }));
  };

  // Pointer / touch swipe handlers for the 3-lane track canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    touchStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 34) {
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) engineRef.current?.moveLeft();
        else engineRef.current?.moveRight();
      } else {
        if (dy < 0) engineRef.current?.jump();
        else engineRef.current?.fastFall();
      }
    } else {
      engineRef.current?.handleLaneTap(e.clientX, e.clientY);
    }
  };

  const wheelCooldownRef = useRef(0);
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (gameState !== 'PLAYING') return;
    const now = performance.now();
    if (now - wheelCooldownRef.current < 190) return;
    if (Math.abs(e.deltaX) > 28 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      wheelCooldownRef.current = now;
      if (e.deltaX < 0) engineRef.current?.moveLeft();
      else engineRef.current?.moveRight();
    } else if (e.deltaY < -35) {
      wheelCooldownRef.current = now;
      engineRef.current?.jump();
    }
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#090814] select-none">
      {/* Full-viewport 60fps 3D-perspective Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className={`fixed inset-0 w-full h-full touch-none ${
          gameState === 'PLAYING' ? 'cursor-pointer' : 'pointer-events-none'
        }`}
      />

      {/* Dim backdrop vignette while selecting character */}
      {gameState === 'SELECT' && (
        <div
          className="fixed inset-0 z-10 bg-gradient-to-b from-[#090717]/72 via-[#0c0820]/62 to-[#090713]/85 pointer-events-none"
          aria-hidden="true"
        />
      )}

      {/* Character Selection Screen (clean read-only for all players, owner-editable when unlocked) */}
      {gameState === 'SELECT' && (
        <div className="fixed inset-0 z-20 overflow-y-auto palace-scroll">
          <CharacterSelect
            characters={characters}
            selectedId={selectedId}
            highScore={leaderboard[0]?.score ?? 0}
            songName={songName}
            isMuted={isMuted}
            isEditLocked={isEditLocked}
            isAuthBusy={isAuthBusy}
            cloudStatus={cloudStatus}
            songUploadProgress={songUploadProgress}
            uploadError={uploadError}
            onSelect={handleSelectCharacter}
            onRename={handleRenameCharacter}
            onRenameCommit={handleRenameCommit}
            onUploadPhoto={handleUploadPhoto}
            onResetPhoto={handleResetPhoto}
            onUploadSong={handleUploadSong}
            onToggleMute={handleToggleMute}
            onToggleEditLock={handleToggleEditLock}
            onOpenLeaderboard={() => setLeaderboardOpen(true)}
            onOpenSoundSettings={handleOpenSoundSettings}
            onStart={handleStartGame}
          />
        </div>
      )}

      {/* Active Gameplay HUD */}
      {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
        <>
          <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 flex items-start justify-between px-4 sm:px-6 pt-4">
            <div className="glass-subtle rounded-xl px-4 py-2.5 flex items-center gap-5">
              <div>
                <p className="text-[11px] text-amber-100/60 leading-none">Score</p>
                <p className="font-mono-num text-xl sm:text-2xl font-bold text-amber-50 mt-0.5 leading-none">
                  {hud.score.toLocaleString()}
                </p>
              </div>
              <div className="h-7 w-px bg-amber-400/20" aria-hidden="true" />
              <div>
                <p className="text-[11px] text-amber-100/60 leading-none">Laddoos</p>
                <p className="font-mono-num text-lg sm:text-xl font-semibold text-amber-300 mt-0.5 leading-none">
                  {hud.coins}
                </p>
              </div>
              {hud.combo > 2 && (
                <>
                  <div className="hidden sm:block h-7 w-px bg-amber-400/20" aria-hidden="true" />
                  <div className="hidden sm:block">
                    <p className="text-[11px] text-amber-100/60 leading-none">Combo</p>
                    <p className="font-mono-num text-lg font-semibold text-teal-300 mt-0.5 leading-none">
                      {hud.combo}x
                    </p>
                  </div>
                </>
              )}
              {hud.hasShield && (
                <>
                  <div className="h-7 w-px bg-amber-400/20" aria-hidden="true" />
                  <div className="flex items-center gap-1.5 text-teal-200">
                    <Shield className="w-4 h-4 text-teal-300" aria-hidden="true" />
                    <span className="text-xs font-semibold hidden sm:inline">Shield</span>
                  </div>
                </>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              {!isEditLocked && isOwner && (
                <button
                  type="button"
                  onClick={handleOpenSoundSettings}
                  title="Sound Settings & Meme SFX"
                  aria-label="Open sound settings"
                  className="p-2.5 rounded-xl glass-subtle text-amber-100 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 text-amber-300" />
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                className="p-2.5 rounded-xl glass-subtle text-amber-100 hover:bg-white/10 transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-300" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-300" />
                )}
              </button>

              <button
                type="button"
                onClick={handleTogglePause}
                aria-label={gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                className="p-2.5 rounded-xl glass-subtle text-amber-100 hover:bg-white/10 transition-colors cursor-pointer"
              >
                {gameState === 'PAUSED' ? (
                  <Play className="w-4 h-4 text-amber-300" />
                ) : (
                  <Pause className="w-4 h-4 text-amber-300" />
                )}
              </button>
            </div>
          </header>

          {hud.distance < 35 && gameState === 'PLAYING' && (
            <p className="pointer-events-none fixed bottom-5 left-1/2 -translate-x-1/2 z-20 text-xs font-medium text-amber-100/75 whitespace-nowrap">
              Tap lanes or swipe Left / Right / Up to jump
            </p>
          )}
        </>
      )}

      {/* Non-blocking Meme Popup Overlay during gameplay */}
      {gameState === 'PLAYING' && activeMeme && (
        <MemeOverlay
          meme={activeMeme.entry}
          scoreContext={activeMeme.score}
          exiting={memeExiting}
        />
      )}

      {/* Pause Overlay */}
      {gameState === 'PAUSED' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
        >
          <div className="glass-panel w-full max-w-sm rounded-2xl p-6 text-center">
            <h2 className="font-display text-2xl font-bold text-amber-50">Paused</h2>
            <p className="mt-1 text-xs text-amber-100/65 font-mono-num">
              {hud.score.toLocaleString()} pts · {hud.coins} laddoos · {hud.distance}m
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleTogglePause}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-semibold hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" aria-hidden="true" />
                Resume Run
              </button>
              <button
                type="button"
                onClick={handleStartGame}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl glass-subtle text-amber-100 text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Restart
              </button>
              <button
                type="button"
                onClick={handleReturnToSelect}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl glass-subtle text-amber-100/85 text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4" aria-hidden="true" />
                Change Character
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Roast Meme Modal */}
      {gameState === 'GAME_OVER' && gameOverStats && (
        <GameOverModal
          score={gameOverStats.score}
          coins={gameOverStats.coins}
          distance={gameOverStats.distance}
          isNewBest={gameOverStats.isNewBest}
          roastMeme={gameOverStats.roastMeme}
          character={selectedCharacter}
          leaderboard={leaderboard}
          onPlayAgain={handleStartGame}
          onChangeCharacter={handleReturnToSelect}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
        />
      )}

      {/* High-Score Leaderboard Modal */}
      <LeaderboardDrawer
        open={leaderboardOpen}
        entries={leaderboard}
        characters={characters}
        onClose={() => setLeaderboardOpen(false)}
        onClear={handleClearScores}
      />

      {/* Sound Settings Modal (only accessible to the verified owner when unlocked) */}
      {!isEditLocked && isOwner && (
        <SoundSettingsModal
          open={soundSettingsOpen}
          isMuted={isMuted}
          songName={songName}
          songUploadProgress={songUploadProgress}
          memeSoundStatuses={memeSoundStatuses}
          onClose={() => setSoundSettingsOpen(false)}
          onToggleMute={handleToggleMute}
          onUploadSong={handleUploadSong}
          onUploadMemeSound={handleUploadMemeSound}
          onResetMemeSound={handleResetMemeSound}
          onPreviewMemeSound={handlePreviewMemeSound}
        />
      )}
    </main>
  );
}
