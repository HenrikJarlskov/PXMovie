import React, { useEffect, useRef, useState } from 'react';
import { Crown, MessageSquare, Send } from 'lucide-react';
import type { LobbyChatMessage } from '../types/quiz';
import { AvatarImage } from './AvatarImage';

interface LobbyChatProps {
  messages: LobbyChatMessage[];
  onSend: (text: string) => void;
  connected: boolean;
  role: 'host' | 'player';
  className?: string;
}

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const LobbyChat: React.FC<LobbyChatProps> = ({
  messages,
  onSend,
  connected,
  role,
  className = '',
}) => {
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || !connected) return;
    onSend(cleaned);
    setDraft('');
  };

  return (
    <section
      aria-label="Lobby Chat"
      className={`rounded-2xl border border-[#232936] bg-[#161A22] p-5 sm:p-6 ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#232936] pb-3.5">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5 text-[#E5B454]" aria-hidden="true" />
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F4F1EA]">
            Lobby Chat
          </h2>
        </div>
        <span className="text-xs text-[#8D96AA]">Clears when quiz starts</span>
      </div>

      {/* Message Feed */}
      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        className="mt-4 h-[210px] sm:h-[230px] overflow-y-auto pr-1 space-y-3"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-4">
            <p className="text-sm font-medium text-[#C8CFDE]">
              Say hello before the quiz begins
            </p>
            <p className="mt-1 text-xs text-[#8D96AA]">
              Messages are temporary and disappear once Question 1 starts.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isHostMsg = msg.senderRole === 'host';
            return (
              <div
                key={msg.id}
                className="flex items-start gap-3 rounded-xl border border-[#232936] bg-[#0D0F14] px-3.5 py-2.5 text-left"
              >
                {isHostMsg ? (
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E5B454]/60 bg-[#2A2315] text-[#E5B454]"
                    aria-hidden="true"
                  >
                    <Crown className="h-4 w-4" />
                  </div>
                ) : (
                  <AvatarImage avatarId={msg.avatarId || 'popcorn-monster'} size="sm" />
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`truncate text-xs font-semibold ${
                        isHostMsg ? 'text-[#E5B454]' : 'text-[#F4F1EA]'
                      }`}
                    >
                      {msg.senderName}
                    </span>
                    <time
                      dateTime={new Date(msg.timestamp).toISOString()}
                      className="shrink-0 font-mono text-[11px] text-[#6E778B] tabular-nums"
                    >
                      {formatTime(msg.timestamp)}
                    </time>
                  </div>
                  <p className="mt-0.5 break-words text-sm leading-snug text-[#D7DCE8]">
                    {msg.text}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
        <label htmlFor={`lobby-chat-input-${role}`} className="sr-only">
          Send a message to the lobby
        </label>
        <input
          id={`lobby-chat-input-${role}`}
          type="text"
          maxLength={240}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={!connected}
          placeholder={
            role === 'host'
              ? 'Message your players...'
              : 'Chat with the lobby...'
          }
          className="min-h-[44px] flex-1 rounded-xl border border-[#2C3344] bg-[#0D0F14] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#6E778B] focus:border-[#E5B454] focus:outline-none disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!connected || !draft.trim()}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#E5B454] px-4 py-2 text-sm font-semibold text-[#0D0F14] hover:bg-[#EEBF66] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Send</span>
        </button>
      </form>
    </section>
  );
};
