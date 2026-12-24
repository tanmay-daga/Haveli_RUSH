import { Trash2, Trophy, X } from 'lucide-react';
import { CharacterProfile, LeaderboardEntry } from '../game/constants';
import { AvatarVisual } from './AvatarVisual';

interface LeaderboardDrawerProps {
  open: boolean;
  entries: LeaderboardEntry[];
  characters: CharacterProfile[];
  onClose: () => void;
  onClear: () => void;
}

export function LeaderboardDrawer({
  open,
  entries,
  characters,
  onClose,
  onClear,
}: LeaderboardDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="High Score Leaderboard"
    >
      <div className="glass-panel w-full max-w-lg rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-amber-400/15">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-xl font-semibold text-amber-50">
              High Scores
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close leaderboard"
            className="p-2 rounded-lg text-amber-100/70 hover:text-amber-50 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto palace-scroll px-6 py-4">
          {entries.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-amber-100/70">
                No palace runs recorded yet. Start running to claim the top spot.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-amber-400/10">
              {entries.map((entry, idx) => {
                const charDef =
                  characters.find((c) => c.id === entry.characterId) || characters[0];
                const profile: CharacterProfile = entry.avatarSnapshot
                  ? { ...charDef, customPhoto: entry.avatarSnapshot }
                  : charDef;

                return (
                  <li
                    key={entry.id}
                    className="flex items-center gap-3.5 py-3"
                  >
                    <span className="font-mono-num w-6 text-sm font-semibold text-amber-400/90 text-right">
                      {idx + 1}.
                    </span>
                    <AvatarVisual
                      character={profile}
                      sizeClass="w-10 h-10"
                      ringClass="ring-1 ring-amber-400/35"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-amber-50 truncate">
                        {entry.name}
                      </p>
                      <p className="text-xs text-amber-100/60 font-mono-num">
                        {entry.coins} laddoos · {entry.distance}m · {entry.createdAt}
                      </p>
                    </div>
                    <div className="font-mono-num text-base font-bold text-amber-300 shrink-0">
                      {entry.score.toLocaleString()}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="flex items-center justify-between px-6 py-4 border-t border-amber-400/15 bg-black/20">
          {entries.length > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1.5 text-xs font-medium text-rose-300/90 hover:text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear Scores
            </button>
          ) : (
            <span className="text-xs text-amber-100/50">Saved in your browser</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
