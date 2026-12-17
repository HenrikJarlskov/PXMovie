import React from 'react';
import { getAvatarById } from '../data/avatars';

interface AvatarImageProps {
  avatarId: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarImageProps['size']>, string> = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-20 h-20 sm:w-24 sm:h-24',
};

const SIZE_PX: Record<NonNullable<AvatarImageProps['size']>, number> = {
  sm: 36,
  md: 48,
  lg: 64,
  xl: 96,
};

export const AvatarImage: React.FC<AvatarImageProps> = React.memo(
  ({ avatarId, size = 'md', className = '' }) => {
    const avatar = getAvatarById(avatarId);
    const dim = SIZE_PX[size];

    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full border border-[#2C3344] bg-gradient-to-br ${avatar.bgGradient} ${SIZE_CLASSES[size]} ${className}`}
      >
        <img
          src={avatar.imageUrl}
          alt={avatar.label}
          width={dim}
          height={dim}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover object-center select-none"
        />
      </div>
    );
  }
);

AvatarImage.displayName = 'AvatarImage';
