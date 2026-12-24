import { useEffect, useState } from 'react';
import { MemeEntry } from '../game/constants';

interface MemeOverlayProps {
  meme: MemeEntry | null;
  scoreContext: number;
  exiting: boolean;
}

/**
 * Non-blocking comedy meme pop-up card.
 * Anchored in the upper-right margin so the 3 active runner lanes stay 100% clear.
 */
export function MemeOverlay({ meme, scoreContext, exiting }: MemeOverlayProps) {
  const [imgSrc, setImgSrc] = useState<string>('');

  useEffect(() => {
    if (meme) {
      setImgSrc(meme.image);
    }
  }, [meme]);

  if (!meme) return null;

  const triggerLabel =
    meme.trigger === 'milestone'
      ? `Milestone · ${scoreContext} pts`
      : meme.trigger === 'closeCall'
        ? 'Close Call'
        : 'Combo Streak';

  return (
    <aside
      aria-live="polite"
      className={`pointer-events-none fixed top-20 right-4 sm:right-6 z-30 w-64 sm:w-72 rounded-2xl overflow-hidden glass-panel ${
        exiting ? 'meme-exit' : 'meme-enter'
      }`}
    >
      <div className="relative h-32 sm:h-36 w-full overflow-hidden bg-slate-950">
        <img
          src={imgSrc || meme.fallbackImage}
          alt={meme.caption}
          referrerPolicy="no-referrer"
          onError={() => {
            if (imgSrc !== meme.fallbackImage) {
              setImgSrc(meme.fallbackImage);
            }
          }}
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#100d1e] via-[#100d1e]/35 to-transparent" />
        <p className="absolute top-2.5 left-3 text-[11px] font-medium text-amber-200 drop-shadow">
          {triggerLabel}
        </p>
      </div>
      <div className="px-4 py-3">
        <h3 className="font-display text-base leading-snug font-semibold text-amber-100">
          {meme.caption}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-amber-100/75">
          {meme.subtext}
        </p>
      </div>
    </aside>
  );
}
