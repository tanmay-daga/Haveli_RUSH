import { useEffect, useState } from 'react';
import { CharacterProfile } from '../game/constants';

interface AvatarVisualProps {
  character: CharacterProfile;
  sizeClass?: string;
  ringClass?: string;
}

/**
 * Safely displays a friend's portrait:
 * 1. Uploaded custom photo (saved in localStorage)
 * 2. Static file (`/char1.png` .. `/char5.png` in `/public/`)
 * 3. Custom illustrated SVG fallback matching the character's theme
 */
export function AvatarVisual({
  character,
  sizeClass = 'w-20 h-20',
  ringClass = 'ring-2 ring-amber-400/50',
}: AvatarVisualProps) {
  const candidateSrc = character.customPhoto || character.defaultImage;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [candidateSrc]);

  const showImage = Boolean(candidateSrc) && failedSrc !== candidateSrc;

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 bg-gradient-to-br from-indigo-950 to-slate-900 ${sizeClass} ${ringClass}`}
    >
      {showImage ? (
        <img
          src={candidateSrc}
          alt={`${character.name} portrait`}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(candidateSrc)}
          className="w-full h-full object-cover object-top"
        />
      ) : (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          role="img"
          aria-label={`${character.name} avatar`}
        >
          <defs>
            <linearGradient id={`bg-${character.id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={character.outfitPrimary} stopOpacity="0.4" />
              <stop offset="100%" stopColor="#120d26" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#bg-${character.id})`} />
          {/* Shoulders / Kurta */}
          <path
            d="M16 102 C18 74, 82 74, 84 102 Z"
            fill={character.outfitPrimary}
          />
          <path d="M36 78 L50 92 L64 78" fill="none" stroke="#fde68a" strokeWidth="3" />
          {/* Scarf */}
          <path
            d="M24 84 Q50 96 76 84"
            fill="none"
            stroke={character.scarfColor}
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Face */}
          <circle cx="50" cy="48" r="24" fill={character.skinTone} />
          {/* Hair */}
          <path
            d="M26 46 C26 20, 74 20, 74 46 C70 33, 30 33, 26 46 Z"
            fill={character.hairColor}
          />
          {/* Accessory */}
          {character.accessory === 'turban' && (
            <ellipse cx="50" cy="24" rx="26" ry="12" fill="#f97316" />
          )}
          {character.accessory === 'headband' && (
            <rect x="26" y="31" width="48" height="6" rx="3" fill="#ef4444" />
          )}
          {character.accessory === 'tilak' && (
            <rect x="48" y="34" width="4" height="9" rx="2" fill="#ef4444" />
          )}
          {/* Eyes */}
          {character.accessory === 'shades' ? (
            <g fill="#09090b">
              <rect x="33" y="42" width="15" height="9" rx="3" />
              <rect x="52" y="42" width="15" height="9" rx="3" />
              <rect x="47" y="45" width="6" height="2" />
            </g>
          ) : (
            <g fill="#1c1917">
              <circle cx="42" cy="47" r="2.8" />
              <circle cx="58" cy="47" r="2.8" />
            </g>
          )}
          {/* Smile */}
          <path
            d="M41 58 Q50 65 59 58"
            fill="none"
            stroke="#7c2d12"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
}
