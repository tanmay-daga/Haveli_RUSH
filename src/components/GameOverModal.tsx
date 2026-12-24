import { useEffect, useState } from 'react';
import { RotateCcw, Trophy, Users } from 'lucide-react';
import { CharacterProfile, LeaderboardEntry, MemeEntry } from '../game/constants';
import { AvatarVisual } from './AvatarVisual';

interface GameOverModalProps {
  score: number;
  coins: number;
  distance: number;
  isNewBest: boolean;
  roastMeme: MemeEntry;
  character: CharacterProfile;
  leaderboard: LeaderboardEntry[];
  onPlayAgain: () => void;
  onChangeCharacter: () => void;
  onOpenLeaderboard: () => void;
}

export function GameOverModal({
  score,
  coins,
  distance,
  isNewBest,
  roastMeme,
  character,
  leaderboard,
  onPlayAgain,
  onChangeCharacter,
  onOpenLeaderboard,
}: GameOverModalProps) {
  const [imgSrc, setImgSrc] = useState(roastMeme.image);

  useEffect(() => {
    setImgSrc(roastMeme.image);
  }, [roastMeme]);

  const topThree = leaderboard.slice(0, 3);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/72 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game Over"
    >
      <div className="glass-panel w-full max-w-2xl rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Roast meme art side */}
        <div className="relative md:col-span-5 min-h-[190px] md:min-h-full bg-slate-950 overflow-hidden">
          <img
            src={imgSrc}
            alt={roastMeme.caption}
            referrerPolicy="no-referrer"
            onError={() => {
              if (imgSrc !== roastMeme.fallbackImage) {
                setImgSrc(roastMeme.fallbackImage);
              }
            }}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0a1a] via-[#0d0a1a]/30 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <p className="font-display text-lg leading-snug font-semibold text-amber-100 drop-shadow">
              {roastMeme.caption}
            </p>
            <p className="mt-1 text-xs text-amber-100/80">
              {roastMeme.subtext}
            </p>
          </div>
        </div>

        {/* Score summary & quick actions */}
        <div className="md:col-span-7 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-3">
              <AvatarVisual
                character={character}
                sizeClass="w-12 h-12"
                ringClass="ring-2 ring-amber-400/70"
              />
              <div className="min-w-0">
                <p className="text-xs text-amber-200/75">
                  Game Over · {character.name}
                  {isNewBest ? ' · New Best' : ''}
                </p>
                <h2 className="font-display text-3xl font-bold text-amber-50 font-mono-num">
                  {score.toLocaleString()}
                </h2>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 py-3 border-y border-amber-400/15">
              <div>
                <p className="text-xs text-amber-100/60">Laddoos</p>
                <p className="font-mono-num text-lg font-semibold text-amber-300 mt-0.5">
                  {coins}
                </p>
              </div>
              <div>
                <p className="text-xs text-amber-100/60">Distance</p>
                <p className="font-mono-num text-lg font-semibold text-amber-100 mt-0.5">
                  {distance}m
                </p>
              </div>
              <div>
                <p className="text-xs text-amber-100/60">Best</p>
                <p className="font-mono-num text-lg font-semibold text-teal-300 mt-0.5">
                  {(leaderboard[0]?.score ?? score).toLocaleString()}
                </p>
              </div>
            </div>

            {topThree.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-amber-100/70">Top Palace Runs</p>
                  <button
                    type="button"
                    onClick={onOpenLeaderboard}
                    className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                    View All
                  </button>
                </div>
                <ol className="space-y-1.5">
                  {topThree.map((entry, idx) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between text-xs text-amber-100/80"
                    >
                      <span className="truncate">
                        <span className="font-mono-num text-amber-400 mr-2">{idx + 1}.</span>
                        {entry.name}
                      </span>
                      <span className="font-mono-num font-semibold text-amber-200">
                        {entry.score.toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onPlayAgain}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Play Again
            </button>
            <button
              type="button"
              onClick={onChangeCharacter}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl glass-subtle text-amber-100 text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Users className="w-4 h-4" aria-hidden="true" />
              Characters
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
