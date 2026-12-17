import React, { useState } from 'react';
import type { StarredActorCard } from '../types/quiz';

interface ActorPortraitProps {
  actor: StarredActorCard;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ActorPortraitProps['size']>, string> = {
  xs: 'h-10 w-10 rounded-lg',
  sm: 'h-12 w-12 rounded-lg',
  md: 'h-16 w-14 sm:h-[72px] sm:w-[60px] rounded-lg',
  lg: 'h-20 w-16 sm:h-24 sm:w-20 rounded-xl',
};

const INITIALS_TEXT: Record<NonNullable<ActorPortraitProps['size']>, string> = {
  xs: 'text-[11px]',
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

export const ActorPortrait: React.FC<ActorPortraitProps> = ({
  actor,
  size = 'md',
  className = '',
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [fromColor, toColor] = actor.fallbackPalette;

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-[#323A4D] bg-[#161A22] select-none ${SIZE_CLASSES[size]} ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 50% 25%, ${fromColor}, ${toColor})`,
      }}
    >
      {/* Resilient Studio Portrait Fallback (visible while loading or if offline) */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-200 ${
          loaded && !failed ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 64 76"
          fill="none"
          className="h-full w-full opacity-40"
        >
          <circle cx="32" cy="27" r="13" fill="#E5B454" opacity="0.35" />
          <path
            d="M10 74C13 54 21 47 32 47C43 47 51 54 54 74H10Z"
            fill="#E5B454"
            opacity="0.28"
          />
        </svg>
        <span
          className={`absolute font-display font-bold tracking-wide text-[#F4F1EA]/90 ${INITIALS_TEXT[size]}`}
        >
          {actor.initials}
        </span>
      </div>

      {/* Real Actor Headshot Photograph served via allowlisted server proxy */}
      {!failed && actor.portraitUrl && (
        <img
          src={actor.portraitUrl}
          alt={actor.name}
          loading="eager"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`relative z-10 h-full w-full object-cover object-top transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
