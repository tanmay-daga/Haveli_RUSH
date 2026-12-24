import { useRef, useState } from 'react';
import {
  Music,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MemeSoundId } from '../game/constants';
import { MemeSoundStatus } from '../game/audioEngine';

interface SoundSettingsModalProps {
  open: boolean;
  isMuted: boolean;
  songName: string;
  songUploadProgress: number | null;
  memeSoundStatuses: MemeSoundStatus[];
  onClose: () => void;
  onToggleMute: () => void;
  onUploadSong: (file: File) => void;
  onUploadMemeSound: (id: MemeSoundId, file: File) => Promise<void>;
  onResetMemeSound: (id: MemeSoundId) => Promise<void>;
  onPreviewMemeSound: (id: MemeSoundId) => void;
}

export function SoundSettingsModal({
  open,
  isMuted,
  songName,
  songUploadProgress,
  memeSoundStatuses,
  onClose,
  onToggleMute,
  onUploadSong,
  onUploadMemeSound,
  onResetMemeSound,
  onPreviewMemeSound,
}: SoundSettingsModalProps) {
  const songInputRef = useRef<HTMLInputElement>(null);
  const memeInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<MemeSoundId | null>(null);

  if (!open) return null;

  const handleFileChange = async (id: MemeSoundId, file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setBusyId(id);
    try {
      await onUploadMemeSound(id, file);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load that audio file.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sound Settings"
    >
      <div className="glass-panel w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-400/15 shrink-0">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-amber-50">
              Sound Settings
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-subtle text-xs font-medium text-amber-100 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-300" aria-hidden="true" />
                  Muted
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
                  Audio On
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sound settings"
              className="p-2 rounded-lg text-amber-100/70 hover:text-amber-50 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto palace-scroll px-6 py-5 space-y-5">
          <section>
            <h3 className="text-xs font-semibold text-amber-200/80 mb-2.5">
              Background Music
            </h3>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3 border-y border-amber-400/12">
              <div className="flex items-center gap-3 min-w-0">
                <Music className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-amber-50 truncate">
                    {songName}
                  </p>
                  <p className="text-xs text-amber-100/55">
                    Saved permanently for all players (max 7.5 MB MP3)
                  </p>
                </div>
              </div>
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
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/8 hover:bg-amber-400/20 disabled:opacity-60 text-amber-100 text-xs font-medium border border-amber-300/20 transition-colors cursor-pointer disabled:cursor-wait whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                {songUploadProgress !== null
                  ? `Uploading… ${songUploadProgress}%`
                  : 'Upload Song (MP3)'}
              </button>
            </div>
          </section>

          <section>
            <div className="flex items-baseline justify-between mb-2">
              <h3 className="text-xs font-semibold text-amber-200/80">
                Meme Sound Effects
              </h3>
              <span className="text-xs text-amber-100/50">
                Editable defaults in MEME_SOUNDS
              </span>
            </div>

            {errorMsg && (
              <p className="mb-3 text-xs font-medium text-rose-300" role="alert">
                {errorMsg}
              </p>
            )}

            <div className="divide-y divide-amber-400/10">
              {memeSoundStatuses.map((slot) => (
                <div
                  key={slot.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-50 flex items-center gap-2">
                      <span>{slot.label}</span>
                      {slot.isCustom && (
                        <span className="text-[11px] font-medium text-teal-300">
                          · Custom
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-amber-100/55 mt-0.5 truncate">
                      {slot.description}
                      <span className="mx-1.5 text-amber-100/30" aria-hidden="true">·</span>
                      <span className="text-amber-200/80">{slot.activeLabel}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isMuted}
                      onClick={() => onPreviewMemeSound(slot.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg glass-subtle text-xs font-medium text-amber-100 hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      Preview
                    </button>

                    <input
                      ref={(el) => {
                        memeInputRefs.current[slot.id] = el;
                      }}
                      type="file"
                      accept="audio/*,.mp3,.wav,.m4a,.ogg"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        void handleFileChange(slot.id, file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={busyId === slot.id}
                      onClick={() => memeInputRefs.current[slot.id]?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/8 hover:bg-amber-400/20 text-amber-100 text-xs font-medium border border-amber-300/20 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                      {busyId === slot.id ? 'Loading…' : 'Upload MP3'}
                    </button>

                    {slot.isCustom && (
                      <button
                        type="button"
                        title={`Reset ${slot.label} to ${slot.defaultLabel}`}
                        aria-label={`Reset ${slot.label} sound`}
                        onClick={() => {
                          setErrorMsg(null);
                          void onResetMemeSound(slot.id);
                        }}
                        className="p-1.5 rounded-lg glass-subtle text-amber-200/80 hover:text-rose-200 hover:bg-rose-950/60 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-amber-400/15 bg-black/20 shrink-0">
          <span className="text-xs text-amber-100/50">
            Lock Edit Mode in the top corner when your setup is ready
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
