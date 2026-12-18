import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  LobbyChatMessage,
  LobbyGameHitEvent,
  LobbyGameState,
  RoomPublicState,
} from '../types/quiz';

interface UseQuizSocketOptions {
  roomCode: string | null;
  role: 'host' | 'player' | null;
  hostToken?: string | null;
  joinInfo?: {
    participantId?: string | null;
    name: string;
    avatarId: string;
  } | null;
  onParticipantId?: (id: string) => void;
}

export function useQuizSocket({
  roomCode,
  role,
  hostToken,
  joinInfo,
  onParticipantId,
}: UseQuizSocketOptions) {
  const [roomState, setRoomState] = useState<RoomPublicState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<number[] | null>(null);
  const [submittedMatches, setSubmittedMatches] = useState<number[] | null>(null);
  const [submittedCharacters, setSubmittedCharacters] = useState<number[] | null>(null);
  const [submittedCharacterIndex, setSubmittedCharacterIndex] = useState<number | null>(null);
  const [submittedMovieIndex, setSubmittedMovieIndex] = useState<number | null>(null);
  const [lastMistake, setLastMistake] = useState(false);
  const [chatMessages, setChatMessages] = useState<LobbyChatMessage[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onParticipantIdRef = useRef(onParticipantId);
  onParticipantIdRef.current = onParticipantId;

  const participantIdRef = useRef<string | null>(joinInfo?.participantId ?? null);
  const reconnectTokenRef = useRef<string | null>(null);
  const lobbyGameStateRef = useRef<LobbyGameState | null>(null);
  const lobbyGameStateListenersRef = useRef<Set<(game: LobbyGameState) => void>>(new Set());
  const lobbyGameHitListenersRef = useRef<Set<(hit: LobbyGameHitEvent) => void>>(new Set());

  useEffect(() => {
    participantIdRef.current = joinInfo?.participantId ?? null;
    if (!joinInfo?.participantId) {
      reconnectTokenRef.current = null;
    }
  }, [joinInfo?.participantId, roomCode]);

  const sendMessage = useCallback((payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  useEffect(() => {
    if (!roomCode || !role) return;
    if (role === 'host' && !hostToken) return;
    if (role === 'player' && !joinInfo) return;

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) {
          ws.close();
          return;
        }
        setConnected(true);
        setError(null);

        if (role === 'host') {
          ws.send(
            JSON.stringify({
              type: 'host:connect',
              roomCode,
              hostToken,
            })
          );
        } else if (role === 'player' && joinInfo) {
          ws.send(
            JSON.stringify({
              type: 'player:join',
              roomCode,
              participantId: participantIdRef.current || undefined,
              reconnectToken: reconnectTokenRef.current || undefined,
              name: joinInfo.name,
              avatarId: joinInfo.avatarId,
            })
          );
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'error') {
            setError(String(msg.message || 'Connection error'));
            return;
          }
          if (msg.type === 'player:joined') {
            if (msg.participantId) {
              participantIdRef.current = msg.participantId;
              onParticipantIdRef.current?.(msg.participantId);
            }
            if (typeof msg.reconnectToken === 'string' && msg.reconnectToken) {
              reconnectTokenRef.current = msg.reconnectToken;
            }
            if (Array.isArray(msg.eliminatedIndices)) {
              setEliminatedIndices(msg.eliminatedIndices);
            }
            setSelectedIndex(
              typeof msg.selectedIndex === 'number' ? msg.selectedIndex : null
            );
            setSubmittedOrder(
              Array.isArray(msg.submittedOrder) ? msg.submittedOrder : null
            );
            setSubmittedMatches(
              Array.isArray(msg.submittedMatches) ? msg.submittedMatches : null
            );
            setSubmittedCharacters(
              Array.isArray(msg.submittedCharacters) ? msg.submittedCharacters : null
            );
            setSubmittedCharacterIndex(
              typeof msg.submittedCharacterIndex === 'number'
                ? msg.submittedCharacterIndex
                : null
            );
            setSubmittedMovieIndex(
              typeof msg.submittedMovieIndex === 'number'
                ? msg.submittedMovieIndex
                : null
            );
            if (msg.state) {
              setClockOffsetMs(msg.state.serverNow - Date.now());
              setRoomState(msg.state);
              setChatMessages(
                Array.isArray(msg.state.lobbyChat) ? msg.state.lobbyChat : []
              );
            }
            return;
          }
          if (msg.type === 'chat:message' && msg.message) {
            const incomingMsg = msg.message as LobbyChatMessage;
            setChatMessages((prev) =>
              prev.some((m) => m.id === incomingMsg.id)
                ? prev
                : [...prev, incomingMsg].slice(-60)
            );
            return;
          }
          if (msg.type === 'lobby_game:state' && msg.game) {
            const incomingGame = msg.game as LobbyGameState;
            lobbyGameStateRef.current = incomingGame;
            lobbyGameStateListenersRef.current.forEach((fn) => fn(incomingGame));
            return;
          }
          if (msg.type === 'lobby_game:hit' && msg.hit) {
            const incomingHit = msg.hit as LobbyGameHitEvent;
            lobbyGameHitListenersRef.current.forEach((fn) => fn(incomingHit));
            return;
          }
          if (msg.type === 'player:eliminated') {
            if (Array.isArray(msg.eliminatedIndices)) {
              setEliminatedIndices(msg.eliminatedIndices);
            }
            setLastMistake(Boolean(msg.wasMistake));
            return;
          }
          if (msg.type === 'room:state' && msg.state) {
            const incoming = msg.state as RoomPublicState;
            setClockOffsetMs(incoming.serverNow - Date.now());
            if (incoming.status === 'LOBBY') {
              setChatMessages(
                Array.isArray(incoming.lobbyChat) ? incoming.lobbyChat : []
              );
            } else {
              setChatMessages([]);
              lobbyGameStateRef.current = null;
            }
            setRoomState((prev) => {
              if (
                prev &&
                (prev.currentQuestionIndex !== incoming.currentQuestionIndex ||
                  (prev.status !== 'QUESTION' && incoming.status === 'QUESTION'))
              ) {
                setLastMistake(false);
              }
              return incoming;
            });
            if (Array.isArray(msg.eliminatedIndices)) {
              setEliminatedIndices(msg.eliminatedIndices);
            } else if (
              incoming.status === 'KICKOFF' ||
              incoming.status === 'COUNTDOWN' ||
              incoming.status === 'READING' ||
              incoming.status === 'LOBBY'
            ) {
              setEliminatedIndices([]);
              setSelectedIndex(null);
              setSubmittedOrder(null);
              setSubmittedMatches(null);
              setSubmittedCharacters(null);
              setSubmittedCharacterIndex(null);
              setSubmittedMovieIndex(null);
              setLastMistake(false);
            }
            if (typeof msg.selectedIndex === 'number' || msg.selectedIndex === null) {
              setSelectedIndex(msg.selectedIndex);
            }
            if (Array.isArray(msg.submittedOrder) || msg.submittedOrder === null) {
              setSubmittedOrder(msg.submittedOrder);
            }
            if (Array.isArray(msg.submittedMatches) || msg.submittedMatches === null) {
              setSubmittedMatches(msg.submittedMatches);
            }
            if (Array.isArray(msg.submittedCharacters) || msg.submittedCharacters === null) {
              setSubmittedCharacters(msg.submittedCharacters);
            }
            if (
              typeof msg.submittedCharacterIndex === 'number' ||
              msg.submittedCharacterIndex === null
            ) {
              setSubmittedCharacterIndex(msg.submittedCharacterIndex);
            }
            if (
              typeof msg.submittedMovieIndex === 'number' ||
              msg.submittedMovieIndex === null
            ) {
              setSubmittedMovieIndex(msg.submittedMovieIndex);
            }
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!cancelled) {
          reconnectTimerRef.current = setTimeout(connect, 1500);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [roomCode, role, hostToken, joinInfo?.name, joinInfo?.avatarId]);

  const startNextQuestion = useCallback(() => {
    if (!roomCode || !hostToken) return;
    sendMessage({ type: 'host:start_next', roomCode, hostToken });
  }, [roomCode, hostToken, sendMessage]);

  const revealNow = useCallback(() => {
    if (!roomCode || !hostToken) return;
    sendMessage({ type: 'host:reveal_now', roomCode, hostToken });
  }, [roomCode, hostToken, sendMessage]);

  const neutralizeQuestion = useCallback(() => {
    if (!roomCode || !hostToken) return;
    sendMessage({ type: 'host:neutralize_question', roomCode, hostToken });
  }, [roomCode, hostToken, sendMessage]);

  const restoreQuestion = useCallback(() => {
    if (!roomCode || !hostToken) return;
    sendMessage({ type: 'host:restore_question', roomCode, hostToken });
  }, [roomCode, hostToken, sendMessage]);

  const submitSelectAnswer = useCallback(
    (optionIndex: number) => {
      if (!roomCode || !participantIdRef.current) return;
      setSelectedIndex(optionIndex);
      sendMessage({
        type: 'player:submit_select',
        roomCode,
        participantId: participantIdRef.current,
        optionIndex,
      });
    },
    [roomCode, sendMessage]
  );

  const eliminateOption = useCallback(
    (optionIndex: number) => {
      if (!roomCode || !participantIdRef.current) return;
      sendMessage({
        type: 'player:eliminate_option',
        roomCode,
        participantId: participantIdRef.current,
        optionIndex,
      });
    },
    [roomCode, sendMessage]
  );

  const submitOrder = useCallback(
    (order: number[]) => {
      if (!roomCode || !participantIdRef.current) return;
      setSubmittedOrder(order);
      sendMessage({
        type: 'player:submit_order',
        roomCode,
        participantId: participantIdRef.current,
        order,
      });
    },
    [roomCode, sendMessage]
  );

  const submitMatches = useCallback(
    (matches: number[]) => {
      if (!roomCode || !participantIdRef.current) return;
      setSubmittedMatches(matches);
      sendMessage({
        type: 'player:submit_matches',
        roomCode,
        participantId: participantIdRef.current,
        matches,
      });
    },
    [roomCode, sendMessage]
  );

  const submitCharacters = useCallback(
    (selectedIndices: number[]) => {
      if (!roomCode || !participantIdRef.current) return;
      setSubmittedCharacters(selectedIndices);
      sendMessage({
        type: 'player:submit_characters',
        roomCode,
        participantId: participantIdRef.current,
        selectedIndices,
      });
    },
    [roomCode, sendMessage]
  );

  const submitCharacterMovie = useCallback(
    (characterIndex: number, movieIndex: number) => {
      if (!roomCode || !participantIdRef.current) return;
      setSubmittedCharacterIndex(characterIndex);
      setSubmittedMovieIndex(movieIndex);
      sendMessage({
        type: 'player:submit_character_movie',
        roomCode,
        participantId: participantIdRef.current,
        characterIndex,
        movieIndex,
      });
    },
    [roomCode, sendMessage]
  );

  const sendLobbyChat = useCallback(
    (text: string) => {
      if (!roomCode || !role) return;
      if (role === 'host' && hostToken) {
        sendMessage({ type: 'chat:send', roomCode, hostToken, text });
      } else if (role === 'player' && participantIdRef.current) {
        sendMessage({
          type: 'chat:send',
          roomCode,
          participantId: participantIdRef.current,
          text,
        });
      }
    },
    [roomCode, role, hostToken, sendMessage]
  );

  const subscribeLobbyGame = useCallback(
    (listener: (game: LobbyGameState) => void) => {
      lobbyGameStateListenersRef.current.add(listener);
      if (lobbyGameStateRef.current) {
        listener(lobbyGameStateRef.current);
      }
      return () => {
        lobbyGameStateListenersRef.current.delete(listener);
      };
    },
    []
  );

  const subscribeLobbyGameHit = useCallback(
    (listener: (hit: LobbyGameHitEvent) => void) => {
      lobbyGameHitListenersRef.current.add(listener);
      return () => {
        lobbyGameHitListenersRef.current.delete(listener);
      };
    },
    []
  );

  const sendLobbyGameMove = useCallback(
    (x: number, y: number) => {
      if (!roomCode || role !== 'player') return;
      sendMessage({
        type: 'lobby_game:move',
        roomCode,
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
      });
    },
    [roomCode, role, sendMessage]
  );

  return {
    roomState,
    connected,
    error,
    clockOffsetMs,
    eliminatedIndices,
    selectedIndex,
    submittedOrder,
    submittedMatches,
    submittedCharacters,
    submittedCharacterIndex,
    submittedMovieIndex,
    lastMistake,
    chatMessages,
    startNextQuestion,
    revealNow,
    neutralizeQuestion,
    restoreQuestion,
    submitSelectAnswer,
    eliminateOption,
    submitOrder,
    submitMatches,
    submitCharacters,
    submitCharacterMovie,
    sendLobbyChat,
    subscribeLobbyGame,
    subscribeLobbyGameHit,
    sendLobbyGameMove,
  };
}
