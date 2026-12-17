import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
};

/**
 * Crisp brushed-gold PXMovie film-aperture emblem matching /public/favicon.svg identically.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  className = '',
}) => {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        role="img"
        aria-label="PXMovie emblem"
        className="h-full w-full drop-shadow-[0_2px_8px_rgba(229,180,84,0.22)]"
      >
        <defs>
          <linearGradient id="pxLogoGold" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#E5B454" />
            <stop offset="100%" stopColor="#B88329" />
          </linearGradient>
          <linearGradient id="pxLogoBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#191E2A" />
            <stop offset="100%" stopColor="#0D0F14" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="14"
          fill="url(#pxLogoBg)"
          stroke="url(#pxLogoGold)"
          strokeWidth="3"
        />
        <rect x="8" y="14" width="4" height="6" rx="1.2" fill="#E5B454" opacity="0.72" />
        <rect x="8" y="29" width="4" height="6" rx="1.2" fill="#E5B454" opacity="0.72" />
        <rect x="8" y="44" width="4" height="6" rx="1.2" fill="#E5B454" opacity="0.72" />
        <rect x="52" y="14" width="4" height="6" rx="1.2" fill="#E5B454" opacity="0.72" />
        <rect x="52" y="29" width="4" height="6" rx="1.2" fill="#E5B454" opacity="0.72" />
        <rect x="52" y="44" width="4" height="6" rx="1.2" fill="#E5B454" opacity="0.72" />
        <circle cx="32" cy="32" r="15.5" stroke="url(#pxLogoGold)" strokeWidth="2.8" />
        <path d="M27.5 23.2L41.5 32L27.5 40.8V23.2Z" fill="url(#pxLogoGold)" />
      </svg>
    </span>
  );
};
