import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { TopBar, type ActiveRoute } from './components/TopBar';
import { HomeView } from './components/HomeView';
import { useQuizSocket } from './hooks/useQuizSocket';
import { unlockAudio } from './utils/sound';
import { getActiveCustomQuestions } from './utils/customQuestions';
import type { CreateQuizPayload, CreateQuizResponse } from './types/quiz';

const loadHostView = () =>
  import('./components/HostView').then((m) => ({ default: m.HostView }));
const loadPlayerView = () =>
  import('./components/PlayerView').then((m) => ({ default: m.PlayerView }));
const loadCustomQuestionsView = () =>
  import('./components/CustomQuestionsView').then((m) => ({
    default: m.CustomQuestionsView,
  }));

const HostView = lazy(loadHostView);
const PlayerView = lazy(loadPlayerView);
const CustomQuestionsView = lazy(loadCustomQuestionsView);

const RouteLoadingFallback: React.FC<{ label?: string }> = ({
  label = 'Loading stage...',
}) => (
  <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
    <div
      aria-hidden="true"
      className="h-9 w-9 animate-spin rounded-full border-2 border-[#2C3344] border-t-[#E5B454]"
    />
    <p className="mt-3 text-sm text-[#9BA4B8]">{label}</p>
  </main>
);

function parseJoinCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryCode = params.get('join');
  if (queryCode && queryCode.trim().length >= 4) {
    return queryCode.trim().toUpperCase();
  }
  const match = window.location.pathname.match(/^\/join\/([A-Za-z0-9]+)/i);
  if (match && match[1]) {
    return match[1].toUpperCase();
  }
  return null;
}

export default function App() {
  const initialJoinCode = parseJoinCodeFromUrl();

  const [route, setRoute] = useState<ActiveRoute>(
    initialJoinCode ? 'player' : 'home'
  );
  const [homeTab, setHomeTab] = useState<'host' | 'join'>('host');
  const [roomCode, setRoomCode] = useState<string | null>(initialJoinCode);
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [playerJoined, setPlayerJoined] = useState(false);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [playerProfile, setPlayerProfile] = useState<{
    name: string;
    avatarId: string;
  } | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [activeCustomCount, setActiveCustomCount] = useState<number>(
    () => getActiveCustomQuestions().length
  );

  // Unlock browser Web Audio on first user interaction so countdowns & fanfares always play
  useEffect(() => {
    const handleFirstGesture = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Restore saved session on load if URL matches a room
  useEffect(() => {
    if (!initialJoinCode) return;
    try {
      const saved = sessionStorage.getItem(`pxmovie_player_${initialJoinCode}`);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          participantId: string;
          name: string;
          avatarId: string;
        };
        if (parsed.participantId && parsed.name) {
          setParticipantId(parsed.participantId);
          setPlayerProfile({ name: parsed.name, avatarId: parsed.avatarId });
          setPlayerJoined(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [initialJoinCode]);

  const activeRole: 'host' | 'player' | null =
    route === 'host'
      ? 'host'
      : route === 'player' && playerJoined
        ? 'player'
        : null;

  const handleParticipantId = useCallback(
    (id: string) => {
      setParticipantId(id);
      if (roomCode && playerProfile) {
        try {
          sessionStorage.setItem(
            `pxmovie_player_${roomCode}`,
            JSON.stringify({
              participantId: id,
              name: playerProfile.name,
              avatarId: playerProfile.avatarId,
            })
          );
        } catch {
          // Ignore storage errors
        }
      }
    },
    [roomCode, playerProfile]
  );

  const socket = useQuizSocket({
    roomCode,
    role: activeRole,
    hostToken,
    joinInfo:
      activeRole === 'player' && playerProfile
        ? {
            participantId,
            name: playerProfile.name,
            avatarId: playerProfile.avatarId,
          }
        : null,
    onParticipantId: handleParticipantId,
  });

  const clearRoomSession = useCallback(() => {
    setRoomCode(null);
    setHostToken(null);
    setPlayerJoined(false);
    setParticipantId(null);
    setPlayerProfile(null);
    setCreateError(null);
    if (window.location.search || window.location.pathname !== '/') {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const handleNavigate = (target: 'home' | 'custom', mode?: 'host' | 'join') => {
    clearRoomSession();
    if (mode) setHomeTab(mode);
    setActiveCustomCount(getActiveCustomQuestions().length);
    setRoute(target);
  };

  const handleCreateQuiz = async (payload: CreateQuizPayload) => {
    setIsCreating(true);
    setCreateError(null);
    // Warm up HostView chunk in parallel with room creation HTTP call
    void loadHostView();
    try {
      const res = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Could not create quiz room.');
      }
      const data = (await res.json()) as CreateQuizResponse;
      setRoomCode(data.roomCode);
      setHostToken(data.hostToken);
      setRoute('host');
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Unable to create quiz room.'
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleGoToJoin = (code: string) => {
    const clean = code.trim().toUpperCase();
    void loadPlayerView();
    setRoomCode(clean);
    setPlayerJoined(false);
    setParticipantId(null);
    setPlayerProfile(null);
    setRoute('player');
    window.history.replaceState({}, '', `/?join=${encodeURIComponent(clean)}`);
  };

  const handlePlayerJoinSubmit = (name: string, avatarId: string) => {
    setPlayerProfile({ name, avatarId });
    setPlayerJoined(true);
  };

  const inActiveRoom = route === 'host' || route === 'player';

  return (
    <div className="min-h-screen bg-[#0D0F14] text-[#F4F1EA]">
      <TopBar
        activeRoute={route}
        onNavigate={handleNavigate}
        inActiveRoom={inActiveRoom}
        onLeaveRoom={() => handleNavigate('home', 'host')}
      />

      {route === 'home' && (
        <HomeView
          initialTab={homeTab}
          onCreateQuiz={handleCreateQuiz}
          onGoToJoin={handleGoToJoin}
          onOpenCustomQuestions={() => {
            void loadCustomQuestionsView();
            handleNavigate('custom');
          }}
          activeCustomQuestionCount={activeCustomCount}
          isCreating={isCreating}
          errorMessage={createError}
        />
      )}

      {route === 'custom' && (
        <Suspense fallback={<RouteLoadingFallback label="Opening Host Studio..." />}>
          <CustomQuestionsView
            onHostWithQuestions={() => handleNavigate('home', 'host')}
            onQuestionsChanged={setActiveCustomCount}
          />
        </Suspense>
      )}

      {route === 'host' && (
        <Suspense fallback={<RouteLoadingFallback label="Preparing Red Carpet Lobby..." />}>
          <HostView
            roomState={socket.roomState}
            connected={socket.connected}
            error={socket.error}
            clockOffsetMs={socket.clockOffsetMs}
            chatMessages={socket.chatMessages}
            onSendChat={socket.sendLobbyChat}
            onStartNext={socket.startNextQuestion}
            onRevealNow={socket.revealNow}
            onNeutralizeQuestion={socket.neutralizeQuestion}
            onRestoreQuestion={socket.restoreQuestion}
            onHostNewQuiz={() => handleNavigate('home', 'host')}
            onGoHome={() => handleNavigate('home', 'host')}
          />
        </Suspense>
      )}

      {route === 'player' && roomCode && (
        <Suspense fallback={<RouteLoadingFallback label="Joining Movie Quiz..." />}>
          <PlayerView
            roomCode={roomCode}
            joined={playerJoined}
            participantId={participantId}
            roomState={socket.roomState}
            connected={socket.connected}
            error={socket.error}
            clockOffsetMs={socket.clockOffsetMs}
            eliminatedIndices={socket.eliminatedIndices}
            selectedIndex={socket.selectedIndex}
            submittedOrder={socket.submittedOrder}
            submittedMatches={socket.submittedMatches}
            submittedCharacters={socket.submittedCharacters}
            submittedCharacterIndex={socket.submittedCharacterIndex}
            submittedMovieIndex={socket.submittedMovieIndex}
            lastMistake={socket.lastMistake}
            chatMessages={socket.chatMessages}
            onSendChat={socket.sendLobbyChat}
            onJoinSubmit={handlePlayerJoinSubmit}
            onSelectAnswer={socket.submitSelectAnswer}
            onEliminateOption={socket.eliminateOption}
            onSubmitOrder={socket.submitOrder}
            onSubmitMatches={socket.submitMatches}
            onSubmitCharacters={socket.submitCharacters}
            onSubmitCharacterMovie={socket.submitCharacterMovie}
            onGoHome={() => handleNavigate('home', 'join')}
          />
        </Suspense>
      )}
    </div>
  );
}
