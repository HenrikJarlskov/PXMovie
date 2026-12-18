import React, { useEffect, useRef, useState } from 'react';
import { Camera, Move, Trophy } from 'lucide-react';
import { getAvatarById } from '../data/avatars';
import type {
  LobbyGameHitEvent,
  LobbyGameState,
  LobbyGameWinnerInfo,
  LobbyPopcornAsteroid,
} from '../types/quiz';
import { AvatarImage } from './AvatarImage';
import { quizAudio, unlockAudio } from '../utils/sound';

const ARENA_W = 1000;
const ARENA_H = 560;
const PLAYER_RADIUS = 30;
const GRAB_RADIUS = 78;
const MOVE_THROTTLE_MS = 45;

interface LobbyPopcornGameProps {
  role: 'host' | 'player';
  participantId?: string | null;
  connected: boolean;
  clockOffsetMs: number;
  subscribeLobbyGame: (listener: (game: LobbyGameState) => void) => () => void;
  subscribeLobbyGameHit: (listener: (hit: LobbyGameHitEvent) => void) => () => void;
  onMove?: (x: number, y: number) => void;
  className?: string;
}

interface HudSummary {
  phase: LobbyGameState['phase'];
  roundNumber: number;
  aliveCount: number;
  totalCount: number;
  localAlive: boolean;
  winner: LobbyGameWinnerInfo | null;
  restartSeconds: number | null;
  topOscars: Array<{ id: string; name: string; oscars: number }>;
}

interface CameraFlashFx {
  x: number;
  y: number;
  name: string;
  createdAt: number;
  durationMs: number;
}

interface DisintegrationPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  spin: number;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'avatarTile' | 'spark';
  avatarId?: string;
  srcX?: number;
  srcY?: number;
  srcSize?: number;
  color: string;
}

interface AmbientSparkle {
  x: number;
  y: number;
  vy: number;
  size: number;
  phase: number;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawPopcornKernel(
  ctx: CanvasRenderingContext2D,
  kernel: LobbyPopcornAsteroid,
  drawX: number,
  drawY: number,
  drawRot: number
) {
  const rand = seededRand(kernel.seed + 17);
  const r = kernel.radius;

  ctx.save();
  ctx.translate(drawX, drawY);
  ctx.rotate(drawRot);

  // Soft stage shadow for floating depth
  ctx.save();
  ctx.translate(3, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer warm golden-butter lobes (5 organic puffs)
  const lobeCount = 5;
  const lobes: Array<{ lx: number; ly: number; lr: number; shade: string }> = [];
  for (let i = 0; i < lobeCount; i++) {
    const baseAngle = (i / lobeCount) * Math.PI * 2 + (rand() - 0.5) * 0.42;
    const dist = r * (0.34 + rand() * 0.18);
    const lr = r * (0.46 + rand() * 0.16);
    const shades = ['#FFFDF2', '#FEF3C7', '#FDE68A', '#FFFBEB'];
    lobes.push({
      lx: Math.cos(baseAngle) * dist,
      ly: Math.sin(baseAngle) * dist,
      lr,
      shade: shades[i % shades.length],
    });
  }

  // Subtle amber butter rim shadow under lobes
  for (const lobe of lobes) {
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(lobe.lx + 1.2, lobe.ly + 1.5, lobe.lr * 1.02, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main fluffy cream/butter lobes
  for (const lobe of lobes) {
    const grad = ctx.createRadialGradient(
      lobe.lx - lobe.lr * 0.3,
      lobe.ly - lobe.lr * 0.3,
      lobe.lr * 0.12,
      lobe.lx,
      lobe.ly,
      lobe.lr
    );
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.55, lobe.shade);
    grad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lobe.lx, lobe.ly, lobe.lr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center puff
  const centerGrad = ctx.createRadialGradient(-r * 0.15, -r * 0.15, r * 0.05, 0, 0, r * 0.56);
  centerGrad.addColorStop(0, '#FFFDF5');
  centerGrad.addColorStop(0.7, '#FDE68A');
  centerGrad.addColorStop(1, '#D97706');
  ctx.fillStyle = centerGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
  ctx.fill();

  // Toasted kernel hull crevice at center
  ctx.fillStyle = '#92400E';
  ctx.beginPath();
  ctx.ellipse(
    (rand() - 0.5) * r * 0.2,
    (rand() - 0.5) * r * 0.2,
    r * 0.2,
    r * 0.12,
    rand() * Math.PI,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.restore();
}

function drawIncomingIndicator(
  ctx: CanvasRenderingContext2D,
  kernel: LobbyPopcornAsteroid,
  drawX: number,
  drawY: number,
  pulse: number
) {
  const isOutside =
    drawX < 8 || drawX > ARENA_W - 8 || drawY < 8 || drawY > ARENA_H - 8;
  if (!isOutside) return;

  // Only show indicator if kernel is moving INTO the arena
  const clampedX = Math.max(18, Math.min(ARENA_W - 18, drawX));
  const clampedY = Math.max(22, Math.min(ARENA_H - 22, drawY));
  const toCenterX = ARENA_W * 0.5 - drawX;
  const toCenterY = ARENA_H * 0.5 - drawY;
  if (kernel.vx * toCenterX + kernel.vy * toCenterY <= 0) return;

  const angle = Math.atan2(kernel.vy, kernel.vx);
  ctx.save();
  ctx.translate(clampedX, clampedY);
  ctx.rotate(angle);
  ctx.globalAlpha = 0.45 + 0.4 * pulse;
  ctx.fillStyle = '#F5C55B';
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const OscarStatuetteSvg: React.FC<{ className?: string }> = ({ className = 'h-16 w-10' }) => (
  <svg
    viewBox="0 0 64 116"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="oscar-gold-grad" x1="16" y1="6" x2="50" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF7CC" />
        <stop offset="32%" stopColor="#F5C55B" />
        <stop offset="68%" stopColor="#C98A22" />
        <stop offset="100%" stopColor="#7C4E0E" />
      </linearGradient>
      <linearGradient id="oscar-base-grad" x1="12" y1="90" x2="52" y2="112" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#262A34" />
        <stop offset="50%" stopColor="#12141B" />
        <stop offset="100%" stopColor="#090A0E" />
      </linearGradient>
    </defs>
    {/* Head */}
    <circle cx="32" cy="17" r="7.5" fill="url(#oscar-gold-grad)" />
    {/* Broad Art-Deco Shoulders & Crossed Arms */}
    <path
      d="M19 31C19 26.8 24.4 25 32 25C39.6 25 45 26.8 45 31L42.5 47C42.1 49.4 40 51 37.6 51H26.4C24 51 21.9 49.4 21.5 47L19 31Z"
      fill="url(#oscar-gold-grad)"
    />
    {/* Torso & Legs */}
    <path
      d="M25.5 50H38.5L36.5 84H27.5L25.5 50Z"
      fill="url(#oscar-gold-grad)"
    />
    {/* Gold Film-Reel Collar */}
    <rect x="22" y="83" width="20" height="6" rx="2.5" fill="url(#oscar-gold-grad)" />
    {/* Pedestal Base */}
    <path d="M17 89H47L51 108H13L17 89Z" fill="url(#oscar-base-grad)" stroke="#E5B454" strokeWidth="1.5" />
    {/* Gold Plaque on Base */}
    <rect x="23" y="95" width="18" height="7" rx="1.5" fill="url(#oscar-gold-grad)" />
  </svg>
);

export const LobbyPopcornGame: React.FC<LobbyPopcornGameProps> = ({
  role,
  participantId = null,
  connected,
  clockOffsetMs,
  subscribeLobbyGame,
  subscribeLobbyGameHit,
  onMove,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const latestGameRef = useRef<LobbyGameState | null>(null);
  const lastSnapshotLocalMsRef = useRef<number>(performance.now());
  const smoothedPlayersRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const avatarImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const flashesRef = useRef<CameraFlashFx[]>([]);
  const piecesRef = useRef<DisintegrationPiece[]>([]);
  const seenHitIdsRef = useRef<Set<string>>(new Set());
  const lastOscarWinRoundRef = useRef<number>(0);
  const arenaFlashAlphaRef = useRef<number>(0);
  const grabHintPulseRef = useRef<number>(0);

  // Local player drag state (optimistic zero-latency movement)
  const draggingRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
    x: number;
    y: number;
    lastSentAt: number;
    trail: Array<{ x: number; y: number; alpha: number }>;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [hud, setHud] = useState<HudSummary>({
    phase: 'WAITING',
    roundNumber: 0,
    aliveCount: 0,
    totalCount: 0,
    localAlive: false,
    winner: null,
    restartSeconds: null,
    topOscars: [],
  });

  const clockOffsetRef = useRef(clockOffsetMs);
  clockOffsetRef.current = clockOffsetMs;
  const participantIdRef = useRef(participantId);
  participantIdRef.current = participantId;
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const ensureAvatarImage = (avatarId: string): HTMLImageElement | null => {
    const cache = avatarImgCacheRef.current;
    const existing = cache.get(avatarId);
    if (existing) {
      return existing.complete && existing.naturalWidth > 0 ? existing : null;
    }
    const av = getAvatarById(avatarId);
    const img = new Image();
    img.decoding = 'async';
    img.src = av.imageUrl;
    cache.set(avatarId, img);
    return null;
  };

  // Subscribe to server lobby game state snapshots (20Hz) without causing per-frame React re-renders
  useEffect(() => {
    const unsubState = subscribeLobbyGame((game) => {
      latestGameRef.current = game;
      lastSnapshotLocalMsRef.current = performance.now();

      for (const p of game.players) {
        ensureAvatarImage(p.avatarId);
      }

      const myId = participantIdRef.current;
      const localPlayer = myId ? game.players.find((p) => p.id === myId) : null;
      if (!localPlayer || !localPlayer.alive || game.phase !== 'PLAYING') {
        if (draggingRef.current) {
          draggingRef.current = null;
          setIsDragging(false);
        }
      }

      // Trigger golden fanfare once when a new Oscar winner round begins
      if (
        game.phase === 'WINNER' &&
        game.winner?.isOscarAwarded &&
        game.roundNumber !== lastOscarWinRoundRef.current
      ) {
        lastOscarWinRoundRef.current = game.roundNumber;
        quizAudio.lobbyOscarWin();
      }

      const aliveCount = game.players.filter((p) => p.alive).length;
      const totalCount = game.players.length;
      const localAlive = Boolean(localPlayer?.alive);
      const restartSeconds =
        game.restartAt !== null
          ? Math.max(1, Math.ceil((game.restartAt - (Date.now() + clockOffsetRef.current)) / 1000))
          : null;
      const topOscars = game.players
        .filter((p) => p.oscars > 0)
        .sort((a, b) => b.oscars - a.oscars || a.name.localeCompare(b.name))
        .slice(0, 3)
        .map((p) => ({ id: p.id, name: p.name, oscars: p.oscars }));

      setHud((prev) => {
        const sameWinner =
          prev.winner?.participantId === game.winner?.participantId &&
          prev.winner?.isOscarAwarded === game.winner?.isOscarAwarded &&
          prev.winner?.oscars === game.winner?.oscars;
        const sameOscars =
          prev.topOscars.length === topOscars.length &&
          prev.topOscars.every(
            (item, idx) =>
              item.id === topOscars[idx].id && item.oscars === topOscars[idx].oscars
          );
        if (
          prev.phase === game.phase &&
          prev.roundNumber === game.roundNumber &&
          prev.aliveCount === aliveCount &&
          prev.totalCount === totalCount &&
          prev.localAlive === localAlive &&
          prev.restartSeconds === restartSeconds &&
          sameWinner &&
          sameOscars
        ) {
          return prev;
        }
        return {
          phase: game.phase,
          roundNumber: game.roundNumber,
          aliveCount,
          totalCount,
          localAlive,
          winner: game.winner,
          restartSeconds,
          topOscars,
        };
      });
    });

    const unsubHit = subscribeLobbyGameHit((hit) => {
      if (seenHitIdsRef.current.has(hit.id)) return;
      seenHitIdsRef.current.add(hit.id);
      if (seenHitIdsRef.current.size > 80) {
        const oldest = seenHitIdsRef.current.values().next().value;
        if (oldest) seenHitIdsRef.current.delete(oldest);
      }

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      quizAudio.popcornCameraFlash();

      // Drop local drag immediately if local player was hit
      if (hit.participantId === participantIdRef.current && draggingRef.current) {
        draggingRef.current = null;
        setIsDragging(false);
      }

      flashesRef.current.push({
        x: hit.x,
        y: hit.y,
        name: hit.name,
        createdAt: performance.now(),
        durationMs: 650,
      });
      arenaFlashAlphaRef.current = prefersReducedMotion ? 0.12 : 0.42;

      ensureAvatarImage(hit.avatarId);

      // Slice avatar into a 6x6 circular grid of disintegrating photo shards
      const grid = 6;
      const cellWorld = (PLAYER_RADIUS * 2) / grid;
      const img = avatarImgCacheRef.current.get(hit.avatarId);
      const naturalDim =
        img && img.complete && img.naturalWidth > 0
          ? Math.min(img.naturalWidth, img.naturalHeight)
          : 120;
      const srcCell = naturalDim / grid;

      for (let gx = 0; gx < grid; gx++) {
        for (let gy = 0; gy < grid; gy++) {
          const ox = (gx + 0.5 - grid / 2) * cellWorld;
          const oy = (gy + 0.5 - grid / 2) * cellWorld;
          if (ox * ox + oy * oy > (PLAYER_RADIUS + 3) * (PLAYER_RADIUS + 3)) {
            continue;
          }
          const angle = Math.atan2(oy, ox) + (Math.random() - 0.5) * 0.7;
          const speed = (prefersReducedMotion ? 35 : 85) + Math.random() * 140;
          piecesRef.current.push({
            x: hit.x + ox,
            y: hit.y + oy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 22,
            size: cellWorld * (0.9 + Math.random() * 0.25),
            rotation: (Math.random() - 0.5) * 0.4,
            spin: (Math.random() - 0.5) * 7.5,
            alpha: 1,
            life: 0,
            maxLife: 0.78 + Math.random() * 0.48,
            kind: 'avatarTile',
            avatarId: hit.avatarId,
            srcX: gx * srcCell,
            srcY: gy * srcCell,
            srcSize: srcCell,
            color: '#F5C55B',
          });
        }
      }

      // Add luminous film-dust / camera-flash gold sparks
      const sparkColors = ['#FFFFFF', '#FFF7CC', '#F5C55B', '#F59E0B', '#FDE68A'];
      const sparkCount = prefersReducedMotion ? 10 : 28;
      for (let i = 0; i < sparkCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 210;
        piecesRef.current.push({
          x: hit.x + (Math.random() - 0.5) * 16,
          y: hit.y + (Math.random() - 0.5) * 16,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.2 + Math.random() * 3.8,
          rotation: 0,
          spin: 0,
          alpha: 1,
          life: 0,
          maxLife: 0.48 + Math.random() * 0.55,
          kind: 'spark',
          color: sparkColors[i % sparkColors.length],
        });
      }
    });

    return () => {
      unsubState();
      unsubHit();
    };
  }, [subscribeLobbyGame, subscribeLobbyGameHit]);

  // Silky 60fps HTML5 Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sparkles: AmbientSparkle[] = Array.from({ length: 22 }, (_, i) => ({
      x: ((i * 197) % ARENA_W) + 10,
      y: ((i * 131) % (ARENA_H - 40)) + 20,
      vy: 6 + (i % 4) * 3,
      size: 1.2 + (i % 3) * 0.65,
      phase: i * 0.9,
    }));

    let rafId = 0;
    let lastFrameMs = performance.now();

    const renderFrame = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      // Sync high-DPI canvas backing store crisply
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(ARENA_W * dpr);
      const targetH = Math.round(ARENA_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Cinema Stage Midnight Backdrop + Overhead Projector Cone
      ctx.fillStyle = '#090B10';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      const coneGrad = ctx.createRadialGradient(
        ARENA_W * 0.5,
        -40,
        40,
        ARENA_W * 0.5,
        ARENA_H * 0.48,
        ARENA_W * 0.62
      );
      coneGrad.addColorStop(0, 'rgba(229, 180, 84, 0.14)');
      coneGrad.addColorStop(0.5, 'rgba(34, 42, 62, 0.18)');
      coneGrad.addColorStop(1, 'rgba(9, 11, 16, 0)');
      ctx.fillStyle = coneGrad;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Subtle cinema spotlight dust motes
      for (const s of sparkles) {
        s.y -= s.vy * dt;
        if (s.y < 14) s.y = ARENA_H - 14;
        const twinkle = 0.14 + 0.18 * Math.sin(nowMs * 0.002 + s.phase);
        ctx.fillStyle = `rgba(245, 197, 91, ${twinkle.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle 35mm filmstrip sprocket bars top & bottom
      ctx.fillStyle = 'rgba(20, 24, 34, 0.88)';
      ctx.fillRect(0, 0, ARENA_W, 12);
      ctx.fillRect(0, ARENA_H - 12, ARENA_W, 12);
      ctx.fillStyle = 'rgba(229, 180, 84, 0.22)';
      for (let sx = 14; sx < ARENA_W - 10; sx += 34) {
        ctx.fillRect(sx, 3, 14, 6);
        ctx.fillRect(sx, ARENA_H - 9, 14, 6);
      }

      const game = latestGameRef.current;
      const extraSec = Math.min(0.14, Math.max(0, (nowMs - lastSnapshotLocalMsRef.current) / 1000));
      const approxServerNow = Date.now() + clockOffsetRef.current;
      const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.008);

      // 2. Render Floating Popcorn Asteroids + Edge Warnings
      if (game) {
        for (const k of game.popcorns) {
          const drawX = k.x + k.vx * extraSec;
          const drawY = k.y + k.vy * extraSec;
          const drawRot = k.rotation + k.spin * extraSec;
          drawIncomingIndicator(ctx, k, drawX, drawY, pulse);
          drawPopcornKernel(ctx, k, drawX, drawY, drawRot);
        }

        // 3. Render Alive Player Profile Pictures
        const activeIds = new Set<string>();
        const drag = draggingRef.current;
        const myId = participantIdRef.current;

        // Draw local player last so their avatar always renders crisply on top
        const orderedPlayers = [...game.players].sort((a, b) => {
          if (a.id === myId) return 1;
          if (b.id === myId) return -1;
          return 0;
        });

        for (const p of orderedPlayers) {
          if (!p.alive) continue;
          activeIds.add(p.id);
          const isMe = role === 'player' && p.id === myId;

          let drawX = p.x;
          let drawY = p.y;

          if (isMe && drag) {
            drawX = drag.x;
            drawY = drag.y;
            smoothedPlayersRef.current.set(p.id, { x: drawX, y: drawY });

            // Render subtle golden flight trail behind dragged avatar
            for (let i = drag.trail.length - 1; i >= 0; i--) {
              const pt = drag.trail[i];
              pt.alpha -= dt * 3.4;
              if (pt.alpha <= 0) {
                drag.trail.splice(i, 1);
                continue;
              }
              ctx.fillStyle = `rgba(229, 180, 84, ${(pt.alpha * 0.24).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, PLAYER_RADIUS * (0.45 + pt.alpha * 0.35), 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            const prev = smoothedPlayersRef.current.get(p.id);
            if (!prev) {
              smoothedPlayersRef.current.set(p.id, { x: p.x, y: p.y });
            } else {
              const lerp = Math.min(1, dt * 18);
              prev.x += (p.x - prev.x) * lerp;
              prev.y += (p.y - prev.y) * lerp;
              drawX = prev.x;
              drawY = prev.y;
            }
          }

          const radius = isMe && drag ? PLAYER_RADIUS * 1.07 : PLAYER_RADIUS;
          const isShielded = approxServerNow < p.shieldUntil;

          // Subtle grab hint pulse if user tapped outside their avatar
          if (isMe && grabHintPulseRef.current > 0) {
            grabHintPulseRef.current = Math.max(0, grabHintPulseRef.current - dt * 1.5);
            const ringR = radius + 8 + (1 - grabHintPulseRef.current) * 28;
            ctx.strokeStyle = `rgba(245, 197, 91, ${(grabHintPulseRef.current * 0.85).toFixed(3)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(drawX, drawY, ringR, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Local player golden spotlight ring so "your" avatar is unmistakable
          if (isMe) {
            const halo = ctx.createRadialGradient(
              drawX,
              drawY,
              radius * 0.85,
              drawX,
              drawY,
              radius + (drag ? 20 : 13)
            );
            halo.addColorStop(0, drag ? 'rgba(245, 197, 91, 0.55)' : 'rgba(229, 180, 84, 0.35)');
            halo.addColorStop(1, 'rgba(229, 180, 84, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(drawX, drawY, radius + (drag ? 20 : 13), 0, Math.PI * 2);
            ctx.fill();
          }

          // Circular clipped avatar portrait
          ctx.save();
          ctx.beginPath();
          ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
          ctx.closePath();
          ctx.fillStyle = '#1B2130';
          ctx.fill();
          ctx.clip();

          const img = ensureAvatarImage(p.avatarId);
          if (img) {
            ctx.drawImage(img, drawX - radius, drawY - radius, radius * 2, radius * 2);
          } else {
            ctx.fillStyle = '#E5B454';
            ctx.font = '700 18px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(p.name.slice(0, 1).toUpperCase(), drawX, drawY);
          }
          ctx.restore();

          // Avatar border ring
          ctx.strokeStyle = isMe ? '#F5C55B' : '#94A3B8';
          ctx.lineWidth = isMe ? 3 : 2;
          ctx.beginPath();
          ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
          ctx.stroke();

          // Brief rotating spawn-shield shimmer when round starts or player joins mid-round
          if (isShielded) {
            ctx.save();
            ctx.translate(drawX, drawY);
            ctx.rotate(nowMs * 0.004);
            ctx.setLineDash([7, 5]);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Clean nameplate caption underneath avatar
          const label = p.oscars > 0 ? `${p.name} ★${p.oscars}` : p.name;
          ctx.font = isMe
            ? '700 13px "Plus Jakarta Sans", system-ui, sans-serif'
            : '600 12px "Plus Jakarta Sans", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = 'rgba(9, 11, 16, 0.92)';
          ctx.strokeText(label, drawX, drawY + radius + 6);
          ctx.fillStyle = isMe ? '#F5C55B' : '#F4F1EA';
          ctx.fillText(label, drawX, drawY + radius + 6);
        }

        // Prune smoothed positions for players no longer alive
        for (const id of Array.from(smoothedPlayersRef.current.keys())) {
          if (!activeIds.has(id)) {
            smoothedPlayersRef.current.delete(id);
          }
        }
      }

      // 4. Render Disintegrating Profile Picture Shards & Gold Sparks
      const pieces = piecesRef.current;
      for (let i = pieces.length - 1; i >= 0; i--) {
        const piece = pieces[i];
        piece.life += dt;
        if (piece.life >= piece.maxLife) {
          pieces.splice(i, 1);
          continue;
        }
        const progress = piece.life / piece.maxLife;
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.vx *= 0.965;
        piece.vy *= 0.965;
        piece.vy += 28 * dt; // slight gentle cinema dust float/settle
        piece.rotation += piece.spin * dt;
        const alpha = Math.max(0, 1 - progress * progress);
        const scale = Math.max(0.15, 1 - progress * 0.65);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.rotation);

        if (piece.kind === 'avatarTile' && piece.avatarId) {
          const img = avatarImgCacheRef.current.get(piece.avatarId);
          const half = (piece.size * scale) / 2;
          if (
            img &&
            img.complete &&
            img.naturalWidth > 0 &&
            piece.srcX !== undefined &&
            piece.srcY !== undefined &&
            piece.srcSize !== undefined
          ) {
            ctx.drawImage(
              img,
              piece.srcX,
              piece.srcY,
              piece.srcSize,
              piece.srcSize,
              -half,
              -half,
              half * 2,
              half * 2
            );
            // Warm golden edge glint as fragment disintegrates
            ctx.strokeStyle = 'rgba(255, 245, 200, 0.55)';
            ctx.lineWidth = 0.8;
            ctx.strokeRect(-half, -half, half * 2, half * 2);
          } else {
            ctx.fillStyle = piece.color;
            ctx.fillRect(-half, -half, half * 2, half * 2);
          }
        } else {
          ctx.fillStyle = piece.color;
          ctx.beginPath();
          ctx.arc(0, 0, piece.size * scale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Render Paparazzi Camera Flash Bursts at Impact Points
      const flashes = flashesRef.current;
      for (let i = flashes.length - 1; i >= 0; i--) {
        const fx = flashes[i];
        const age = nowMs - fx.createdAt;
        if (age >= fx.durationMs) {
          flashes.splice(i, 1);
          continue;
        }
        const t = age / fx.durationMs;
        const flashAlpha = Math.max(0, 1 - t * 1.45);
        const coreR = 26 + t * 105;

        // Starburst radial camera flash
        if (flashAlpha > 0) {
          ctx.save();
          ctx.translate(fx.x, fx.y);

          const radGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, coreR);
          radGrad.addColorStop(0, `rgba(255, 255, 255, ${(flashAlpha * 0.98).toFixed(3)})`);
          radGrad.addColorStop(0.28, `rgba(255, 247, 204, ${(flashAlpha * 0.82).toFixed(3)})`);
          radGrad.addColorStop(0.65, `rgba(245, 197, 91, ${(flashAlpha * 0.28).toFixed(3)})`);
          radGrad.addColorStop(1, 'rgba(245, 197, 91, 0)');
          ctx.fillStyle = radGrad;
          ctx.beginPath();
          ctx.arc(0, 0, coreR, 0, Math.PI * 2);
          ctx.fill();

          // Horizontal & vertical paparazzi lens-flare crossbeams
          const beamLen = (110 + t * 80) * flashAlpha;
          ctx.fillStyle = `rgba(255, 255, 255, ${(flashAlpha * 0.92).toFixed(3)})`;
          ctx.fillRect(-beamLen, -2.2, beamLen * 2, 4.4);
          ctx.fillRect(-2.2, -beamLen * 0.72, 4.4, beamLen * 1.44);

          // Expanding crisp camera aperture ring
          ctx.strokeStyle = `rgba(255, 255, 255, ${(flashAlpha * 0.75).toFixed(3)})`;
          ctx.lineWidth = 2.5 * (1 - t);
          ctx.beginPath();
          ctx.arc(0, 0, 22 + t * 92, 0, Math.PI * 2);
          ctx.stroke();

          ctx.restore();
        }

        // Brief rising elimination tag
        const textAlpha = Math.max(0, 1 - Math.max(0, (t - 0.25) / 0.75));
        ctx.save();
        ctx.globalAlpha = textAlpha;
        ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = 'rgba(9, 11, 16, 0.9)';
        const caption = `${fx.name} flashed out!`;
        const cy = fx.y - 34 - t * 28;
        ctx.strokeText(caption, fx.x, cy);
        ctx.fillStyle = '#FFF7CC';
        ctx.fillText(caption, fx.x, cy);
        ctx.restore();
      }

      // 6. Brief Arena-Wide Camera Flash Glint
      if (arenaFlashAlphaRef.current > 0.005) {
        ctx.fillStyle = `rgba(255, 252, 240, ${arenaFlashAlphaRef.current.toFixed(3)})`;
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);
        arenaFlashAlphaRef.current = Math.max(0, arenaFlashAlphaRef.current - dt * 1.9);
      }

      // 7. Sweeping Gold Spotlights During Oscar Winner Celebration
      if (game?.phase === 'WINNER' && game.winner?.isOscarAwarded) {
        const sway = Math.sin(nowMs * 0.0024) * 140;
        ctx.save();
        const beamLeft = ctx.createLinearGradient(0, 0, ARENA_W * 0.5 + sway, ARENA_H);
        beamLeft.addColorStop(0, 'rgba(245, 197, 91, 0.22)');
        beamLeft.addColorStop(1, 'rgba(245, 197, 91, 0)');
        ctx.fillStyle = beamLeft;
        ctx.beginPath();
        ctx.moveTo(80, 0);
        ctx.lineTo(170, 0);
        ctx.lineTo(ARENA_W * 0.62 + sway, ARENA_H);
        ctx.lineTo(ARENA_W * 0.36 + sway, ARENA_H);
        ctx.closePath();
        ctx.fill();

        const beamRight = ctx.createLinearGradient(ARENA_W, 0, ARENA_W * 0.5 - sway, ARENA_H);
        beamRight.addColorStop(0, 'rgba(245, 197, 91, 0.22)');
        beamRight.addColorStop(1, 'rgba(245, 197, 91, 0)');
        ctx.fillStyle = beamRight;
        ctx.beginPath();
        ctx.moveTo(ARENA_W - 170, 0);
        ctx.lineTo(ARENA_W - 80, 0);
        ctx.lineTo(ARENA_W * 0.64 - sway, ARENA_H);
        ctx.lineTo(ARENA_W * 0.38 - sway, ARENA_H);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [role]);

  // Convert client pointer event into normalized logical arena coordinates [0..1000, 0..560]
  const pointerToArena = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    const y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    return { x, y };
  };

  const clampPlayerPos = (x: number, y: number) => {
    const pad = PLAYER_RADIUS + 8;
    return {
      x: Math.max(pad, Math.min(ARENA_W - pad, x)),
      y: Math.max(pad, Math.min(ARENA_H - pad, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (role !== 'player' || !participantId || !connected) return;
    unlockAudio();
    const game = latestGameRef.current;
    if (!game || game.phase !== 'PLAYING') return;

    const me = game.players.find((p) => p.id === participantId);
    if (!me || !me.alive) return;

    const pt = pointerToArena(e);
    if (!pt) return;

    const smooth = smoothedPlayersRef.current.get(participantId) ?? { x: me.x, y: me.y };
    const dist = Math.hypot(pt.x - smooth.x, pt.y - smooth.y);

    if (dist > GRAB_RADIUS) {
      // Gently pulse their avatar ring so they immediately spot which picture to drag
      grabHintPulseRef.current = 1;
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      pointerId: e.pointerId,
      offsetX: smooth.x - pt.x,
      offsetY: smooth.y - pt.y,
      x: smooth.x,
      y: smooth.y,
      lastSentAt: performance.now(),
      trail: [],
    };
    setIsDragging(true);
    onMoveRef.current?.(smooth.x, smooth.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const pt = pointerToArena(e);
    if (!pt) return;

    const next = clampPlayerPos(pt.x + drag.offsetX, pt.y + drag.offsetY);
    if (Math.hypot(next.x - drag.x, next.y - drag.y) > 4) {
      drag.trail.push({ x: drag.x, y: drag.y, alpha: 0.9 });
      if (drag.trail.length > 10) drag.trail.shift();
    }
    drag.x = next.x;
    drag.y = next.y;

    const now = performance.now();
    if (now - drag.lastSentAt >= MOVE_THROTTLE_MS) {
      drag.lastSentAt = now;
      onMoveRef.current?.(next.x, next.y);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    onMoveRef.current?.(drag.x, drag.y);
    draggingRef.current = null;
    setIsDragging(false);
  };

  const canDragNow =
    role === 'player' && connected && hud.phase === 'PLAYING' && hud.localAlive;

  return (
    <section
      aria-label="Popcorn Dodge Lobby Mini-Game"
      className={`rounded-2xl border border-[#232936] bg-[#161A22] p-4 sm:p-5 ${className}`}
    >
      {/* Clean Zero-Pill Header HUD */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5 border-b border-[#232936] pb-3">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F4F1EA]">
            Popcorn Dodge
          </h2>
          <span className="text-xs text-[#9BA4B8] tabular-nums">
            {hud.phase === 'WAITING' ? (
              'Waiting for players'
            ) : (
              <>
                Round {hud.roundNumber} <span aria-hidden="true">·</span> {hud.aliveCount} of{' '}
                {hud.totalCount} alive
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {hud.topOscars.length > 0 && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#F5C55B] tabular-nums">
              <Trophy className="h-3.5 w-3.5 text-[#E5B454]" aria-hidden="true" />
              {hud.topOscars.map((entry, idx) => (
                <React.Fragment key={entry.id}>
                  {idx > 0 && <span aria-hidden="true" className="text-[#6E778B]">·</span>}
                  <span>
                    {entry.name} {entry.oscars}
                  </span>
                </React.Fragment>
              ))}
            </span>
          )}

          {role === 'player' ? (
            <span className="inline-flex items-center gap-1 text-[#C8CFDE]">
              {hud.phase === 'PLAYING' && hud.localAlive ? (
                <>
                  <Move className="h-3.5 w-3.5 text-[#E5B454]" aria-hidden="true" />
                  Drag your picture away from popcorn
                </>
              ) : hud.phase === 'PLAYING' && !hud.localAlive ? (
                <>
                  <Camera className="h-3.5 w-3.5 text-[#E5B454]" aria-hidden="true" />
                  Flashed out — next round starts soon
                </>
              ) : (
                'Last player alive wins an Oscar'
              )}
            </span>
          ) : (
            <span className="text-[#8D96AA]">
              Players drag their avatars on their devices
            </span>
          )}
        </div>
      </div>

      {/* Interactive 16:9-ish Cinema Arena Canvas */}
      <div className="relative mt-3.5 overflow-hidden rounded-xl border border-[#2C3344] bg-[#090B10] shadow-inner">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          style={{ touchAction: 'none' }}
          className={`block w-full aspect-[1000/560] select-none ${
            canDragNow ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'
          }`}
        />

        {/* Waiting Empty Stage Hint (Host before anyone joins) */}
        {hud.phase === 'WAITING' && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <p className="font-display text-lg sm:text-xl font-semibold text-[#F4F1EA]">
              Dodge the Incoming Popcorn
            </p>
            <p className="mt-1 max-w-sm text-xs sm:text-sm text-[#9BA4B8]">
              As soon as players join the lobby, their avatars appear here. Last survivor wins a
              Golden Oscar!
            </p>
          </div>
        )}

        {/* Eliminated Spectator Subtle Banner (Bottom Edge Only, Never Blocks Action) */}
        {role === 'player' && hud.phase === 'PLAYING' && !hud.localAlive && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <p className="rounded-lg border border-[#E5B454]/35 bg-[#0D0F14]/85 px-3.5 py-1.5 text-xs font-medium text-[#F4F1EA] backdrop-blur-sm">
              You were caught by a popcorn kernel — watching the final survivors
            </p>
          </div>
        )}

        {/* Oscar Trophy Victory & Round Restart Overlay */}
        {hud.phase === 'WINNER' && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#090B10]/55 px-4 backdrop-blur-[2px]">
            <div className="flex max-w-sm flex-col items-center rounded-2xl border border-[#E5B454]/55 bg-[#141720]/95 px-6 py-5 text-center shadow-[0_18px_48px_rgba(0,0,0,0.7)]">
              {hud.winner?.isOscarAwarded ? (
                <>
                  <div className="flex items-center justify-center gap-4">
                    <OscarStatuetteSvg className="h-16 w-10 drop-shadow-[0_0_14px_rgba(245,197,91,0.55)]" />
                    <AvatarImage
                      avatarId={hud.winner.avatarId}
                      size="lg"
                      className="ring-2 ring-[#F5C55B] shadow-[0_0_24px_rgba(245,197,91,0.45)]"
                    />
                  </div>
                  <p className="mt-3 text-xs font-semibold text-[#F5C55B]">
                    Oscar Winner · Last Player Alive
                  </p>
                  <h3 className="mt-0.5 font-display text-2xl font-bold text-[#F4F1EA]">
                    {hud.winner.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#C8CFDE] tabular-nums">
                    {hud.winner.oscars} {hud.winner.oscars === 1 ? 'Oscar' : 'Oscars'} won in this
                    lobby
                  </p>
                </>
              ) : hud.winner ? (
                <>
                  <Camera className="h-8 w-8 text-[#E5B454]" aria-hidden="true" />
                  <h3 className="mt-2 font-display text-xl font-bold text-[#F4F1EA]">
                    Caught by Popcorn!
                  </h3>
                  <p className="mt-1 text-xs text-[#9BA4B8]">
                    Invite more players to compete for the Golden Oscar trophy.
                  </p>
                </>
              ) : (
                <>
                  <Camera className="h-8 w-8 text-[#E5B454]" aria-hidden="true" />
                  <h3 className="mt-2 font-display text-xl font-bold text-[#F4F1EA]">
                    Photo Finish!
                  </h3>
                  <p className="mt-1 text-xs text-[#9BA4B8]">
                    Final contenders went out together.
                  </p>
                </>
              )}

              <p className="mt-3 border-t border-[#232936] pt-2.5 text-xs font-medium text-[#E5B454] tabular-nums">
                {hud.restartSeconds
                  ? `New round with all players in ${hud.restartSeconds}s...`
                  : 'Restarting with all players...'}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
