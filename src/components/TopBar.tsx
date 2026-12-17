import React from 'react';
import { BrandLogo } from './BrandLogo';

export type ActiveRoute = 'home' | 'custom' | 'host' | 'player';

interface TopBarProps {
  activeRoute: ActiveRoute;
  onNavigate: (route: 'home' | 'custom', mode?: 'host' | 'join') => void;
  inActiveRoom: boolean;
  onLeaveRoom: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeRoute,
  onNavigate,
  inActiveRoom,
  onLeaveRoom,
}) => {
  const isParticipantView = activeRoute === 'player';

  return (
    <header className="sticky top-0 z-40 border-b border-[#232936] bg-[#0D0F14]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Logo & Wordmark */}
        <button
          type="button"
          onClick={() => (inActiveRoom ? onLeaveRoom() : onNavigate('home', 'host'))}
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-[#F4F1EA] hover:text-[#E5B454] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5B454] rounded"
        >
          <BrandLogo size="sm" />
          <span>PXMovie</span>
        </button>

        {/* Zone 2: Clean single-line text nav links (hidden during participant play) */}
        {!isParticipantView && (
          <nav
            aria-label="Primary"
            className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-[#A4ACBC]"
          >
            <button
              type="button"
              onClick={() => onNavigate('home', 'host')}
              className={`hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 ${
                activeRoute === 'home' ? 'text-[#F4F1EA] border-b border-[#E5B454]' : ''
              }`}
            >
              Host Quiz
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home', 'join')}
              className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              Join Game
            </button>
            <button
              type="button"
              onClick={() => onNavigate('custom')}
              className={`hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 ${
                activeRoute === 'custom' ? 'text-[#F4F1EA] border-b border-[#E5B454]' : ''
              }`}
            >
              Custom Questions
            </button>
          </nav>
        )}

        {/* Zone 3: Leave Room Action (only when in an active room) */}
        {inActiveRoom && (
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onLeaveRoom}
              className="min-h-[40px] rounded-lg border border-[#323A4D] px-4 py-2 text-xs font-semibold text-[#F4F1EA] hover:border-[#E5B454] hover:text-[#E5B454] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Leave Room
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
