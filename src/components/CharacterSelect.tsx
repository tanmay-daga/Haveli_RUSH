import { useRef, useState } from 'react';
import {
  Camera,
  Lock,
  Music,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CharacterProfile } from '../game/constants';
import { AvatarVisual } from './AvatarVisual';

interface CharacterSelectProps {
  characters: CharacterProfile[];
  selectedId: string;
  highScore: number;
  songName: string;
  isMuted: boolean;
  isEditLocked: boolean;
  isAuthBusy: boolean;
  cloudStatus: string | null;
  songUploadProgress: number | null;
  uploadError: string | null;
  onSelect: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onRenameCommit: (id: string) => void;
  onUploadPhoto: (id: string, file: File) => void;
  onResetPhoto: (id: string) => void;
  onUploadSong: (file: File) => void;
  onToggleMute: () => void;
  onToggleEditLock: () => void;
  onOpenLeaderboard: () => void;
  onOpenSoundSettings: () => void;
  onStart: () => void;
}

export function CharacterSelect({
  characters,
  selectedId,
  highScore,
  songName,
  isMuted,
  isEditLocked,
  isAuthBusy,
  cloudStatus,
  songUploadProgress,
  uploadError,
  onSelect,
  onRename,
  onRenameCommit,
  onUploadPhoto,
  onResetPhoto,
  onUploadSong,
  onToggleMute,
  onToggleEditLock,
  onOpenLeaderboard,
  onOpenSoundSettings,
  onStart,
}: CharacterSelectProps) {
  const songInputRef = useRef<HTMLInputElement>(null);
  const photoInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const selectedCharacter =
    characters.find((c) => c.id === selectedId) || characters[0];

  return (
    <div className="relative z-20 flex flex-col items-center justify-center min-h-screen w-full px-4 py-8 sm:px-6">
      {/* Top-Right Lock / Unlock Edit Mode Toggle */}
      <button
        type="button"
        disabled={isAuthBusy}
        onClick={onToggleEditLock}
        aria-label={isEditLocked ? 'Unlock edit mode' : 'Lock edit mode'}
        title={isEditLocked ? 'Owner sign-in to edit lineup' : 'Lock edit mode'}
        className={`fixed top-4 right-4 sm:top-5 sm:right-5 z-30 inline-flex items-center gap-2 rounded-xl transition-all cursor-pointer disabled:opacity-60 ${
          isEditLocked
            ? 'p-2.5 text-amber-100/45 hover:text-amber-200 hover:bg-white/10'
            : 'px-3.5 py-2 glass-subtle text-xs font-semibold text-amber-200 hover:bg-amber-400/15 border-amber-400/35'
        }`}
      >
        {isEditLocked ? (
          <Lock className="w-4 h-4" aria-hidden="true" />
        ) : (
          <>
            <Unlock className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
            <span className="whitespace-nowrap">Lock Edit Mode</span>
          </>
        )}
      </button>

      <div className="w-full max-w-6xl">
        {/* Clean Header */}
        <div className="text-center mb-7 sm:mb-8">
          <h1
            className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-amber-50 subtle-glow"
            style={{ textWrap: 'balance' }}
          >
            Haveli Rush
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-amber-100/75 max-w-xl mx-auto">
            {isEditLocked
              ? 'Pick your runner and outrun the haunted palace corridor.'
              : 'Changes save permanently for every player once you upload or finish typing.'}
          </p>
          <p className="mt-2 text-xs text-amber-300/80 font-mono-num">
            {highScore > 0 ? `Best Run: ${highScore.toLocaleString()} pts` : 'Ready to set the first record'}
            {!isEditLocked && (
              <>
                <span className="mx-2 text-amber-100/35" aria-hidden="true">·</span>
                <span>Track: {songName}</span>
                {cloudStatus && (
                  <>
                    <span className="mx-2 text-amber-100/35" aria-hidden="true">·</span>
                    <span className="text-teal-300">{cloudStatus}</span>
                  </>
                )}
              </>
            )}
          </p>
        </div>

        {/* 5 Character Cards (editable when unlocked, clean read-only when locked) */}
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4"
          role="radiogroup"
          aria-label="Select Your Character"
        >
          {characters.map((char) => {
            const isSelected = char.id === selectedId;
            return (
              <div
                key={char.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => onSelect(char.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(char.id);
                  }
                }}
                onDragOver={(e) => {
                  if (isEditLocked) return;
                  e.preventDefault();
                  setDraggingId(char.id);
                }}
                onDragLeave={() => setDraggingId(null)}
                onDrop={(e) => {
                  if (isEditLocked) return;
                  e.preventDefault();
                  setDraggingId(null);
                  const file = e.dataTransfer.files?.[0];
                  if (file && file.type.startsWith('image/')) {
                    onSelect(char.id);
                    onUploadPhoto(char.id, file);
                  }
                }}
                className={`group relative rounded-2xl p-4 sm:p-5 flex flex-col items-center text-center transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  isSelected
                    ? 'glass-panel ring-2 ring-amber-400 bg-amber-950/30 -translate-y-1'
                    : 'glass-subtle hover:border-amber-400/40 hover:-translate-y-0.5'
                } ${draggingId === char.id ? 'ring-2 ring-teal-300' : ''}`}
              >
                <div className="relative">
                  <AvatarVisual
                    character={char}
                    sizeClass="w-[74px] h-[90px] sm:w-[82px] sm:h-[98px]"
                    ringClass={
                      isSelected
                        ? 'ring-2 ring-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.42)]'
                        : 'ring-1 ring-amber-200/35'
                    }
                  />
                  {!isEditLocked && char.customPhoto && (
                    <button
                      type="button"
                      title="Reset to default avatar"
                      aria-label={`Reset ${char.name} photo`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onResetPhoto(char.id);
                      }}
                      className="absolute -top-1 -right-1 p-1.5 rounded-full bg-slate-900/90 border border-amber-400/35 text-amber-200 hover:bg-rose-950 hover:text-rose-200 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Inline editable name when UNLOCKED, clean read-only text when LOCKED */}
                {isEditLocked ? (
                  <span className="mt-3.5 text-sm sm:text-base font-semibold text-amber-50 truncate max-w-full">
                    {char.name}
                  </span>
                ) : (
                  <>
                    <label className="sr-only" htmlFor={`name-${char.id}`}>
                      Character {char.slotIndex} name
                    </label>
                    <input
                      id={`name-${char.id}`}
                      type="text"
                      maxLength={18}
                      value={char.name}
                      onClick={(e) => e.stopPropagation()}
                      onFocus={() => onSelect(char.id)}
                      onChange={(e) => onRename(char.id, e.target.value)}
                      onBlur={() => onRenameCommit(char.id)}
                      className="mt-3 w-full bg-transparent text-center text-sm font-semibold text-amber-50 border-b border-amber-400/25 hover:border-amber-400/55 focus:border-amber-300 focus:outline-none py-0.5 transition-colors"
                    />
                  </>
                )}
                <p className="mt-0.5 text-xs text-amber-100/55">
                  {char.roleTitle}
                </p>

                {/* Upload Photo button shown only when Edit Mode is UNLOCKED */}
                {!isEditLocked && (
                  <>
                    <input
                      ref={(el) => {
                        photoInputRefs.current[char.id] = el;
                      }}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onSelect(char.id);
                          onUploadPhoto(char.id, file);
                        }
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        photoInputRefs.current[char.id]?.click();
                      }}
                      className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/8 hover:bg-amber-400/20 text-amber-100 border border-amber-300/20 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Camera className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                      Upload Photo
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {uploadError && (
          <p className="mt-4 text-center text-xs font-medium text-rose-300" role="alert">
            {uploadError}
          </p>
        )}

        {/* Primary Launch & Utility Action Bar */}
        <div className="mt-7 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-base hover:bg-amber-300 active:scale-[0.99] transition-all shadow-[0_12px_32px_rgba(245,158,11,0.32)] cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-slate-950" aria-hidden="true" />
            Play as {selectedCharacter.name}
          </button>

          {!isEditLocked && (
            <>
              <input
                ref={songInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.ogg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadSong(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={songUploadProgress !== null}
                onClick={() => songInputRef.current?.click()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl glass-subtle text-amber-100 text-sm font-medium hover:bg-white/10 disabled:opacity-60 transition-colors cursor-pointer disabled:cursor-wait whitespace-nowrap"
              >
                <Music className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                {songUploadProgress !== null
                  ? `Uploading… ${songUploadProgress}%`
                  : 'Upload Song (MP3)'}
              </button>
            </>
          )}

          <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
            {!isEditLocked && (
              <button
                type="button"
                onClick={onOpenSoundSettings}
                className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl glass-subtle text-amber-100 text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                Sound Settings
              </button>
            )}

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl glass-subtle text-amber-100 text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
              Scores
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              className="inline-flex items-center justify-center p-3.5 rounded-xl glass-subtle text-amber-100 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-300" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-300" />
              )}
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-amber-100/55">
          Tap or click Left, Center, Right lanes
          <span className="mx-2 text-amber-100/30" aria-hidden="true">·</span>
          Swipe Left / Right / Up
          <span className="mx-2 text-amber-100/30" aria-hidden="true">·</span>
          Arrow Keys / WASD / Space to Jump
        </p>
      </div>
    </div>
  );
}
