import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  isAudioMuted,
  subscribeAudioMute,
  toggleAudioMuted,
} from '../utils/sound';

interface SoundToggleProps {
  className?: string;
}

export const SoundToggle: React.FC<SoundToggleProps> = ({ className = '' }) => {
  const [muted, setMuted] = useState(isAudioMuted);

  useEffect(() => {
    return subscribeAudioMute(setMuted);
  }, []);

  return (
    <button
      type="button"
      onClick={() => toggleAudioMuted()}
      aria-label={muted ? 'Unmute quiz sound effects' : 'Mute quiz sound effects'}
      aria-pressed={!muted}
      className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#323A4D] bg-[#161A22] px-3 py-2 text-xs font-medium text-[#C8CFDE] hover:border-[#E5B454] hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
    >
      {muted ? (
        <>
          <VolumeX className="h-4 w-4 text-[#8D96AA]" aria-hidden="true" />
          <span>Sound Off</span>
        </>
      ) : (
        <>
          <Volume2 className="h-4 w-4 text-[#E5B454]" aria-hidden="true" />
          <span>Sound On</span>
        </>
      )}
    </button>
  );
};
