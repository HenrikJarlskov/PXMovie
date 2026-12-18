import React, { useEffect, useMemo, useRef } from 'react';
import { FastForward } from 'lucide-react';
import type { ParticipantPublicState } from '../types/quiz';
import { AvatarImage } from './AvatarImage';
import { SoundToggle } from './SoundToggle';
import { quizAudio } from '../utils/sound';

interface KickoffSequenceProps {
  quizName: string;
  questionCount: number;
  participants: ParticipantPublicState[];
  phaseEndsAt: number | null;
  clockOffsetMs: number;
  isHost: boolean;
  connected?: boolean;
  onSkip?: () => void;
}

const TOTAL_KICKOFF_MS = 7200;
const DISSOLVE_WINDOW_MS = 1250;

interface FlashPoint {
  id: number;
  x: number;
  y: number;
  delay: string;
  duration: string;
  size: number;
}

const PAPARAZZI_FLASHES: FlashPoint[] = [
  { id: 1, x: 14, y: 66, delay: '0.35s', duration: '1.9s', size: 34 },
  { id: 2, x: 24, y: 58, delay: '0.95s', duration: '2.2s', size: 28 },
  { id: 3, x: 33, y: 63, delay: '1.45s', duration: '1.8s', size: 32 },
  { id: 4, x: 67, y: 62, delay: '0.6s', duration: '2.0s', size: 32 },
  { id: 5, x: 76, y: 57, delay: '1.2s', duration: '2.3s', size: 30 },
  { id: 6, x: 86, y: 65, delay: '0.2s', duration: '1.85s', size: 36 },
  { id: 7, x: 19, y: 74, delay: '1.75s', duration: '2.1s', size: 26 },
  { id: 8, x: 81, y: 73, delay: '1.55s', duration: '2.05s', size: 28 },
  { id: 9, x: 29, y: 52, delay: '0.8s', duration: '2.4s', size: 24 },
  { id: 10, x: 71, y: 52, delay: '1.95s', duration: '2.15s', size: 24 },
];

interface ClappingCrowdMember {
  x: number;
  y: number;
  scale: number;
  delay: string;
  duration: string;
  side: 'left' | 'right';
}

const CLAPPING_CROWD: ClappingCrowdMember[] = [
  // Left press-line / cheering crowd
  { x: 96, y: 458, scale: 0.95, delay: '0.0s', duration: '0.40s', side: 'left' },
  { x: 158, y: 448, scale: 0.9, delay: '0.14s', duration: '0.44s', side: 'left' },
  { x: 222, y: 438, scale: 0.86, delay: '0.26s', duration: '0.38s', side: 'left' },
  { x: 282, y: 428, scale: 0.82, delay: '0.08s', duration: '0.42s', side: 'left' },
  { x: 342, y: 418, scale: 0.76, delay: '0.20s', duration: '0.45s', side: 'left' },
  { x: 400, y: 408, scale: 0.72, delay: '0.11s', duration: '0.39s', side: 'left' },
  // Right press-line / cheering crowd
  { x: 800, y: 408, scale: 0.72, delay: '0.17s', duration: '0.41s', side: 'right' },
  { x: 858, y: 418, scale: 0.76, delay: '0.05s', duration: '0.43s', side: 'right' },
  { x: 918, y: 428, scale: 0.82, delay: '0.24s', duration: '0.39s', side: 'right' },
  { x: 978, y: 438, scale: 0.86, delay: '0.12s', duration: '0.44s', side: 'right' },
  { x: 1042, y: 448, scale: 0.9, delay: '0.29s', duration: '0.40s', side: 'right' },
  { x: 1104, y: 458, scale: 0.95, delay: '0.07s', duration: '0.42s', side: 'right' },
];

const OscarStatueSvg: React.FC<{ x: number; y: number; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {/* Pedestal */}
    <rect x="-26" y="138" width="52" height="10" rx="2" fill="#2A1C0B" stroke="#E5B454" strokeWidth="1.2" />
    <rect x="-21" y="122" width="42" height="16" rx="1.5" fill="url(#oscarPedestalGrad)" />
    <ellipse cx="0" cy="122" rx="19" ry="4" fill="#FDE68A" opacity="0.6" />

    {/* Glowing Back Aura */}
    <ellipse cx="0" cy="64" rx="28" ry="66" fill="url(#oscarAuraGrad)" className="kickoff-statue-glow" />

    {/* Iconic Golden Statuette Silhouette */}
    {/* Head */}
    <ellipse cx="0" cy="14" rx="9.5" ry="12" fill="url(#oscarGoldGrad)" />
    <ellipse cx="-2.5" cy="11" rx="3" ry="5" fill="#FFFBEB" opacity="0.55" />
    {/* Neck & Broad Shoulders */}
    <path
      d="M-4 25 L4 25 L18 33 C20 35 20 41 17 47 L11 72 L12 119 L-12 119 L-11 72 L-17 47 C-20 41 -20 35 -18 33 Z"
      fill="url(#oscarGoldGrad)"
    />
    {/* Folded Arms & Sword Hilt Center Line */}
    <path
      d="M-14 39 L0 48 L14 39 L12 48 L0 56 L-12 48 Z"
      fill="#8A5A0A"
      opacity="0.55"
    />
    <rect x="-1.6" y="44" width="3.2" height="72" rx="1.5" fill="#FFF7D6" opacity="0.72" />
    {/* Specular Chest & Leg Highlight */}
    <path
      d="M-9 32 L-3 35 L-5 114 L-9 114 Z"
      fill="#FEF3C7"
      opacity="0.38"
    />
  </g>
);

const ClappingPersonSvg: React.FC<{ member: ClappingCrowdMember }> = ({ member }) => (
  <g transform={`translate(${member.x}, ${member.y}) scale(${member.scale})`}>
    <g
      className="kickoff-cheer-bob"
      style={{
        animationDelay: member.delay,
        animationDuration: `${parseFloat(member.duration) * 2}s`,
      }}
    >
      {/* Shoulders & Silhouette Head */}
      <circle cx="0" cy="-16" r="10.5" fill="#0B0D14" stroke="#E5B454" strokeOpacity="0.28" strokeWidth="1" />
      <path
        d="M-21 36 C-21 10 -14 -2 0 -2 C14 -2 21 10 21 36 Z"
        fill="#0B0D14"
        stroke="#E5B454"
        strokeOpacity="0.2"
        strokeWidth="1"
      />
      {/* Left Raised Clapping Hand */}
      <g
        className="kickoff-clap-left"
        style={{ animationDelay: member.delay, animationDuration: member.duration }}
      >
        <path
          d="M-16 6 C-16 -6 -10 -24 -4 -28 C-1 -30 1 -27 0 -22 L-5 -2 Z"
          fill="#1D1622"
          stroke="#F5C55B"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      </g>
      {/* Right Raised Clapping Hand */}
      <g
        className="kickoff-clap-right"
        style={{ animationDelay: member.delay, animationDuration: member.duration }}
      >
        <path
          d="M16 6 C16 -6 10 -24 4 -28 C1 -30 -1 -27 0 -22 L5 -2 Z"
          fill="#1D1622"
          stroke="#F5C55B"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      </g>
      {/* Golden Applause Impact Sparkle */}
      <g
        className="kickoff-clap-burst"
        style={{ animationDelay: member.delay, animationDuration: member.duration }}
      >
        <line x1="0" y1="-36" x2="0" y2="-45" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="-8" y1="-33" x2="-14" y2="-40" stroke="#F5C55B" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="8" y1="-33" x2="14" y2="-40" stroke="#F5C55B" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </g>
  </g>
);

export const KickoffSequence: React.FC<KickoffSequenceProps> = ({
  quizName,
  questionCount,
  participants,
  phaseEndsAt,
  clockOffsetMs,
  isHost,
  connected = true,
  onSkip,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const dissolveOverlayRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  // Pick up to 4 joined stars to strut up the red carpet toward the Oscars doors
  const carpetWalkers = useMemo(() => participants.slice(0, 4), [participants]);

  // Trigger Oscars Premiere Audio (Fanfare + Crowd Clapping + Camera Shutters)
  useEffect(() => {
    const stopAudio = quizAudio.playKickoffPremiere();
    return () => {
      stopAudio();
    };
  }, []);

  // Synchronized dissolve timeline + 60fps golden atmosphere / bokeh canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    const startTimeFallback = Date.now() + clockOffsetMs;
    const targetEnd = phaseEndsAt ?? startTimeFallback + TOTAL_KICKOFF_MS;

    const resize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    resize();
    window.addEventListener('resize', resize);

    // Pre-seeded drifting golden dust motes & bokeh lights
    const motes = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 1.1 + (i % 4) * 0.7,
      vy: 0.012 + (i % 5) * 0.005,
      vx: ((i % 7) - 3) * 0.003,
      phase: i * 0.85,
      gold: i % 3 !== 0,
    }));

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (nowPerf: number) => {
      const dt = Math.min(0.05, (nowPerf - lastTs) / 1000);
      lastTs = nowPerf;

      const serverNow = Date.now() + clockOffsetMs;
      const remaining = Math.max(0, targetEnd - serverNow);
      const elapsed = Math.min(TOTAL_KICKOFF_MS, Math.max(0, TOTAL_KICKOFF_MS - remaining));
      const progressPct = Math.min(100, (elapsed / TOTAL_KICKOFF_MS) * 100);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${(progressPct / 100).toFixed(4)})`;
      }

      // Smooth cinematic dissolve in the final 1.25 seconds into Question 1 Countdown
      if (remaining <= DISSOLVE_WINDOW_MS) {
        const rawT = 1 - remaining / DISSOLVE_WINDOW_MS;
        // Smoothstep ease-in-out
        const eased = rawT * rawT * (3 - 2 * rawT);
        if (dissolveOverlayRef.current) {
          dissolveOverlayRef.current.style.opacity = eased.toFixed(3);
        }
        if (stageWrapperRef.current && !prefersReduced) {
          const scale = 1 + eased * 0.12;
          stageWrapperRef.current.style.transform = `scale(${scale.toFixed(4)})`;
          stageWrapperRef.current.style.opacity = Math.max(0, 1 - eased * 0.92).toFixed(3);
        }
      } else {
        if (dissolveOverlayRef.current) {
          dissolveOverlayRef.current.style.opacity = '0';
        }
        if (stageWrapperRef.current) {
          stageWrapperRef.current.style.transform = 'scale(1)';
          stageWrapperRef.current.style.opacity = '1';
        }
      }

      // Draw floating champagne-gold dust motes & cinema bokeh
      if (canvas && ctx && !prefersReduced) {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        ctx.clearRect(0, 0, w, h);

        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.y -= m.vy * dt;
          m.x += m.vx * dt;
          if (m.y < -0.05) m.y = 1.05;
          if (m.x < -0.05) m.x = 1.05;
          if (m.x > 1.05) m.x = -0.05;

          const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(nowPerf * 0.002 + m.phase));
          const px = m.x * w;
          const py = m.y * h;
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, Math.PI * 2);
          ctx.fillStyle = m.gold
            ? `rgba(253, 224, 130, ${(0.52 * twinkle).toFixed(3)})`
            : `rgba(255, 248, 232, ${(0.42 * twinkle).toFixed(3)})`;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [phaseEndsAt, clockOffsetMs]);

  const marqueeBulbs = useMemo(() => Array.from({ length: 21 }, (_, i) => i), []);

  return (
    <main
      aria-label="Oscars Premiere Kickoff"
      className="relative flex min-h-[calc(100vh-4rem)] w-full flex-col items-center justify-center overflow-hidden bg-[#07090F] px-3 py-4 sm:px-6"
    >
      {/* Top Quiet Utility Bar (Sound Toggle + Host Skip Control) */}
      <div className="pointer-events-auto absolute top-4 right-4 z-30 flex items-center gap-2.5 sm:top-5 sm:right-6">
        <SoundToggle className="min-h-[40px] rounded-xl bg-[#0D0F14]/80 px-3 text-xs backdrop-blur-md" />
        {isHost && onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5B454]/45 bg-[#0D0F14]/80 px-3.5 py-2 text-xs font-semibold text-[#F4F1EA] backdrop-blur-md transition-colors hover:border-[#E5B454] hover:text-[#F5C55B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5 text-[#E5B454]" aria-hidden="true" />
            Skip Intro
          </button>
        )}
      </div>

      {/* Main Dissolving Premiere Stage */}
      <div
        ref={stageWrapperRef}
        className="relative w-full max-w-6xl overflow-hidden rounded-2xl border border-[#E5B454]/35 bg-[#090B12] shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
        style={{ willChange: 'transform, opacity' }}
      >
        {/* 16:9 / Responsive Hollywood Premiere Stage */}
        <div className="relative aspect-[16/10] w-full min-h-[360px] sm:aspect-[16/9] sm:min-h-[480px]">
          {/* Sweeping Volumetric Searchlight Projectors */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {/* Far Left Searchlight */}
            <div
              className="kickoff-beam-l absolute bottom-[22%] left-[12%] h-[135%] w-28 sm:w-44"
              style={{
                background:
                  'linear-gradient(0deg, rgba(254, 240, 178, 0.34) 0%, rgba(253, 224, 130, 0.14) 55%, transparent 100%)',
                clipPath: 'polygon(42% 100%, 58% 100%, 100% 0%, 0% 0%)',
                animationDelay: '-0.8s',
              }}
            />
            {/* Inner Left Searchlight */}
            <div
              className="kickoff-beam-c absolute bottom-[26%] left-[31%] h-[130%] w-24 sm:w-40"
              style={{
                background:
                  'linear-gradient(0deg, rgba(255, 250, 225, 0.32) 0%, rgba(229, 180, 84, 0.13) 58%, transparent 100%)',
                clipPath: 'polygon(43% 100%, 57% 100%, 100% 0%, 0% 0%)',
                animationDelay: '-2.1s',
              }}
            />
            {/* Center Crown Projector */}
            <div
              className="kickoff-beam-r absolute bottom-[30%] left-[47%] h-[125%] w-24 sm:w-36"
              style={{
                background:
                  'linear-gradient(0deg, rgba(254, 243, 199, 0.28) 0%, rgba(245, 197, 91, 0.1) 55%, transparent 100%)',
                clipPath: 'polygon(44% 100%, 56% 100%, 100% 0%, 0% 0%)',
                animationDelay: '-1.3s',
              }}
            />
            {/* Inner Right Searchlight */}
            <div
              className="kickoff-beam-r absolute bottom-[26%] right-[30%] h-[130%] w-24 sm:w-40"
              style={{
                background:
                  'linear-gradient(0deg, rgba(255, 250, 225, 0.32) 0%, rgba(229, 180, 84, 0.13) 58%, transparent 100%)',
                clipPath: 'polygon(43% 100%, 57% 100%, 100% 0%, 0% 0%)',
                animationDelay: '-0.4s',
              }}
            />
            {/* Far Right Searchlight */}
            <div
              className="kickoff-beam-l absolute bottom-[22%] right-[11%] h-[135%] w-28 sm:w-44"
              style={{
                background:
                  'linear-gradient(0deg, rgba(254, 240, 178, 0.34) 0%, rgba(253, 224, 130, 0.14) 55%, transparent 100%)',
                clipPath: 'polygon(42% 100%, 58% 100%, 100% 0%, 0% 0%)',
                animationDelay: '-2.9s',
              }}
            />
          </div>

          {/* Illustrated Oscars Theater, Giant Golden Statuettes, Red Carpet, Clapping Crowd & Arriving Limos */}
          <svg
            viewBox="0 0 1200 675"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
            role="img"
            aria-label="Oscars awards theater with sweeping searchlights, red carpet, arriving limousines, and applauding audience"
          >
            <defs>
              <linearGradient id="oscarsSkyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#060811" />
                <stop offset="48%" stopColor="#12101D" />
                <stop offset="82%" stopColor="#281621" />
                <stop offset="100%" stopColor="#160B10" />
              </linearGradient>

              <radialGradient id="theaterGlow" cx="50%" cy="46%" r="48%">
                <stop offset="0%" stopColor="#F5C55B" stopOpacity="0.42" />
                <stop offset="48%" stopColor="#B8162E" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#060811" stopOpacity="0" />
              </radialGradient>

              <linearGradient id="oscarGoldGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF7CC" />
                <stop offset="28%" stopColor="#F5C55B" />
                <stop offset="65%" stopColor="#C98A1C" />
                <stop offset="100%" stopColor="#7C4F08" />
              </linearGradient>

              <linearGradient id="oscarPedestalGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1F160B" />
                <stop offset="45%" stopColor="#5C3D12" />
                <stop offset="100%" stopColor="#1A1209" />
              </linearGradient>

              <radialGradient id="oscarAuraGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.45" />
                <stop offset="60%" stopColor="#E5B454" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#E5B454" stopOpacity="0" />
              </radialGradient>

              <linearGradient id="redCarpetPerspective" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#590612" />
                <stop offset="28%" stopColor="#9B0F23" />
                <stop offset="68%" stopColor="#C81832" />
                <stop offset="100%" stopColor="#7C0B1B" />
              </linearGradient>

              <linearGradient id="doorGlowGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.92" />
                <stop offset="45%" stopColor="#F5C55B" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#B45309" stopOpacity="0.35" />
              </linearGradient>

              <linearGradient id="asphaltGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#12141C" />
                <stop offset="40%" stopColor="#0C0E14" />
                <stop offset="100%" stopColor="#05060A" />
              </linearGradient>

              <linearGradient id="limoBodyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B4254" />
                <stop offset="22%" stopColor="#171B26" />
                <stop offset="55%" stopColor="#090B10" />
                <stop offset="100%" stopColor="#040508" />
              </linearGradient>

              <linearGradient id="headlightConeR" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.75" />
                <stop offset="60%" stopColor="#F5C55B" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#F5C55B" stopOpacity="0" />
              </linearGradient>

              <linearGradient id="headlightConeL" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.75" />
                <stop offset="60%" stopColor="#F5C55B" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#F5C55B" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Night Sky + Horizon Glow */}
            <rect width="1200" height="675" fill="url(#oscarsSkyGrad)" />
            <rect width="1200" height="520" fill="url(#theaterGlow)" />

            {/* Subtle Hollywood Starfield */}
            <g fill="#FEF3C7" opacity="0.55">
              <circle cx="95" cy="68" r="1.4" />
              <circle cx="210" cy="44" r="1.1" />
              <circle cx="340" cy="82" r="1.5" />
              <circle cx="465" cy="36" r="1.2" />
              <circle cx="745" cy="48" r="1.3" />
              <circle cx="885" cy="72" r="1.6" />
              <circle cx="1015" cy="38" r="1.2" />
              <circle cx="1125" cy="86" r="1.4" />
              <circle cx="160" cy="135" r="1.1" />
              <circle cx="1065" cy="142" r="1.1" />
            </g>

            {/* Hollywood Palm Silhouettes Framing the Theater */}
            <g fill="#0A0B12" opacity="0.88">
              {/* Left Palm */}
              <path d="M98 420 Q112 320 128 242 L138 245 Q122 325 110 420 Z" />
              <path d="M132 244 Q90 218 52 240 Q94 236 132 248 Z" />
              <path d="M132 244 Q102 198 68 202 Q105 218 132 246 Z" />
              <path d="M133 244 Q168 208 202 222 Q165 228 133 248 Z" />
              <path d="M133 244 Q174 232 210 256 Q168 246 133 248 Z" />
              {/* Right Palm */}
              <path d="M1102 420 Q1088 320 1072 242 L1062 245 Q1078 325 1090 420 Z" />
              <path d="M1068 244 Q1110 218 1148 240 Q1106 236 1068 248 Z" />
              <path d="M1068 244 Q1098 198 1132 202 Q1095 218 1068 246 Z" />
              <path d="M1067 244 Q1032 208 998 222 Q1035 228 1067 248 Z" />
              <path d="M1067 244 Q1026 232 990 256 Q1032 246 1067 248 Z" />
            </g>

            {/* Grand Art Deco Oscars Theater Facade */}
            <g>
              {/* Side Theater Wings */}
              <rect x="210" y="198" width="780" height="210" fill="#13111A" stroke="#E5B454" strokeOpacity="0.28" strokeWidth="1.5" />
              {/* Central Grand Pavilion */}
              <rect x="330" y="142" width="540" height="266" fill="#18131E" stroke="#E5B454" strokeOpacity="0.45" strokeWidth="2" />
              {/* Stepped Art Deco Crown Pediment */}
              <polygon points="390,142 440,104 760,104 810,142" fill="#1E1722" stroke="#E5B454" strokeOpacity="0.6" strokeWidth="2" />
              <polygon points="480,104 520,76 680,76 720,104" fill="#251B24" stroke="#F5C55B" strokeOpacity="0.7" strokeWidth="1.8" />

              {/* Illuminated Gold Art Deco Fluted Columns */}
              {[255, 310, 375, 430, 770, 825, 890, 945].map((cx) => (
                <g key={cx}>
                  <rect x={cx - 10} y="218" width="20" height="186" fill="#231B26" stroke="#E5B454" strokeOpacity="0.32" strokeWidth="1" />
                  <line x1={cx - 3} y1="222" x2={cx - 3} y2="400" stroke="#F5C55B" strokeOpacity="0.22" strokeWidth="1.2" />
                  <line x1={cx + 3} y1="222" x2={cx + 3} y2="400" stroke="#F5C55B" strokeOpacity="0.22" strokeWidth="1.2" />
                </g>
              ))}

              {/* Illuminated Theater Marquee */}
              <rect
                x="358"
                y="156"
                width="484"
                height="62"
                rx="6"
                fill="#1D0B12"
                stroke="#F5C55B"
                strokeWidth="2.4"
              />
              <rect
                x="366"
                y="164"
                width="468"
                height="46"
                rx="4"
                fill="#2E0B15"
                stroke="#FDE68A"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              {/* Chasing Warm Marquee Bulbs */}
              {marqueeBulbs.map((idx) => {
                const bx = 374 + idx * 22.6;
                return (
                  <g key={idx}>
                    <circle
                      cx={bx}
                      cy="161"
                      r="2.4"
                      fill="#FEF3C7"
                      className="kickoff-bulb"
                      style={{ animationDelay: `${(idx % 3) * 0.28}s` }}
                    />
                    <circle
                      cx={bx}
                      cy="213"
                      r="2.4"
                      fill="#FEF3C7"
                      className="kickoff-bulb"
                      style={{ animationDelay: `${((idx + 1) % 3) * 0.28}s` }}
                    />
                  </g>
                );
              })}

              {/* Marquee Text: THE OSCARS PREMIERE */}
              <text
                x="600"
                y="194"
                textAnchor="middle"
                fill="#FEF3C7"
                fontFamily="Fraunces, Georgia, serif"
                fontWeight="700"
                fontSize="24"
                letterSpacing="5"
              >
                THE OSCARS NIGHT
              </text>

              {/* Glowing Grand Entrance Doors */}
              <path
                d="M518 406 L518 286 C518 242 682 242 682 286 L682 406 Z"
                fill="url(#doorGlowGrad)"
              />
              {/* Art Deco Gold Door Mullions */}
              <line x1="600" y1="254" x2="600" y2="406" stroke="#3D1C07" strokeWidth="4" />
              <line x1="559" y1="266" x2="559" y2="406" stroke="#3D1C07" strokeWidth="2.4" />
              <line x1="641" y1="266" x2="641" y2="406" stroke="#3D1C07" strokeWidth="2.4" />
              <path
                d="M518 406 L518 286 C518 242 682 242 682 286 L682 406"
                fill="none"
                stroke="#F5C55B"
                strokeWidth="3.5"
              />

              {/* Red Velvet Entrance Curtain Trim inside Arch */}
              <path d="M518 282 Q546 318 534 406 L518 406 Z" fill="#8A0E1F" opacity="0.88" />
              <path d="M682 282 Q654 318 666 406 L682 406 Z" fill="#8A0E1F" opacity="0.88" />
            </g>

            {/* Twin Monumental Golden Oscar Statuettes Flanking the Doors */}
            <OscarStatueSvg x={476} y={248} scale={1.06} />
            <OscarStatueSvg x={724} y={248} scale={1.06} />

            {/* Hollywood Boulevard Sidewalk & Asphalt Road */}
            <rect x="0" y="406" width="1200" height="269" fill="url(#asphaltGrad)" />
            {/* Sidewalk Curb Line */}
            <rect x="0" y="538" width="1200" height="7" fill="#2A2630" />
            <line x1="0" y1="538" x2="1200" y2="538" stroke="#E5B454" strokeOpacity="0.32" strokeWidth="1.5" />

            {/* Perspective Plush Crimson Red Carpet */}
            <polygon
              points="514,406 686,406 838,546 362,546"
              fill="url(#redCarpetPerspective)"
            />
            {/* Gold Woven Carpet Borders */}
            <line x1="518" y1="406" x2="372" y2="546" stroke="#F5C55B" strokeWidth="3.2" strokeOpacity="0.85" />
            <line x1="682" y1="406" x2="828" y2="546" stroke="#F5C55B" strokeWidth="3.2" strokeOpacity="0.85" />
            {/* Grand Carpet Steps Highlight */}
            <line x1="504" y1="418" x2="696" y2="418" stroke="#FDE68A" strokeOpacity="0.3" strokeWidth="1.5" />
            <line x1="490" y1="432" x2="710" y2="432" stroke="#FDE68A" strokeOpacity="0.22" strokeWidth="1.5" />

            {/* Gold Stanchions & Velvet Ropes Along Both Sides of the Red Carpet */}
            {[
              { x: 492, y: 422, h: 28 },
              { x: 454, y: 456, h: 32 },
              { x: 412, y: 494, h: 36 },
              { x: 366, y: 536, h: 40 },
            ].map((post, i, arr) => (
              <g key={`lpost-${i}`}>
                {i < arr.length - 1 && (
                  <path
                    d={`M${post.x} ${post.y - post.h + 6} Q${(post.x + arr[i + 1].x) / 2} ${(post.y - post.h + arr[i + 1].y - arr[i + 1].h) / 2 + 16} ${arr[i + 1].x} ${arr[i + 1].y - arr[i + 1].h + 6}`}
                    fill="none"
                    stroke="#B8162E"
                    strokeWidth="4.2"
                  />
                )}
                <line x1={post.x} y1={post.y} x2={post.x} y2={post.y - post.h} stroke="#E5B454" strokeWidth="3.2" />
                <circle cx={post.x} cy={post.y - post.h} r="4.2" fill="#FEF3C7" />
              </g>
            ))}

            {[
              { x: 708, y: 422, h: 28 },
              { x: 746, y: 456, h: 32 },
              { x: 788, y: 494, h: 36 },
              { x: 834, y: 536, h: 40 },
            ].map((post, i, arr) => (
              <g key={`rpost-${i}`}>
                {i < arr.length - 1 && (
                  <path
                    d={`M${post.x} ${post.y - post.h + 6} Q${(post.x + arr[i + 1].x) / 2} ${(post.y - post.h + arr[i + 1].y - arr[i + 1].h) / 2 + 16} ${arr[i + 1].x} ${arr[i + 1].y - arr[i + 1].h + 6}`}
                    fill="none"
                    stroke="#B8162E"
                    strokeWidth="4.2"
                  />
                )}
                <line x1={post.x} y1={post.y} x2={post.x} y2={post.y - post.h} stroke="#E5B454" strokeWidth="3.2" />
                <circle cx={post.x} cy={post.y - post.h} r="4.2" fill="#FEF3C7" />
              </g>
            ))}

            {/* Animated Clapping & Cheering Premiere Audience */}
            {CLAPPING_CROWD.map((member, idx) => (
              <ClappingPersonSvg key={idx} member={member} />
            ))}

            {/* Boulevard Lane Dashes */}
            <g stroke="#E5B454" strokeOpacity="0.18" strokeWidth="2.5" strokeDasharray="24 22">
              <line x1="0" y1="606" x2="1200" y2="606" />
            </g>

            {/* ARRIVING CARS & STRETCH LIMOUSINES */}
            {/* Car 1: Lead Black Stretch Limousine Arriving from Left to the Red Carpet Drop-Off */}
            <g className="kickoff-limo-1">
              {/* Sweeping Headlight Beam */}
              <polygon points="484,568 680,540 680,596 484,582" fill="url(#headlightConeR)" />
              {/* Car Ground Shadow */}
              <ellipse cx="322" cy="596" rx="176" ry="12" fill="#000000" opacity="0.72" />
              {/* Stretch Limo Chassis */}
              <path
                d="M152 586 L154 560 C156 550 166 544 182 544 L216 542 L242 522 L408 522 L442 544 L478 552 C486 554 490 562 490 572 L490 586 Z"
                fill="url(#limoBodyGrad)"
                stroke="#64748B"
                strokeOpacity="0.5"
                strokeWidth="1.4"
              />
              {/* Chrome Trim Strip */}
              <line x1="164" y1="566" x2="482" y2="566" stroke="#E5B454" strokeOpacity="0.65" strokeWidth="1.6" />
              {/* Tinted Luxury Windows Reflecting Gold Premiere Glow */}
              <path d="M246 527 L292 527 L292 545 L224 545 Z" fill="#1E293B" stroke="#F5C55B" strokeOpacity="0.35" strokeWidth="1" />
              <rect x="299" y="527" width="48" height="18" rx="1.5" fill="#1E293B" stroke="#F5C55B" strokeOpacity="0.35" strokeWidth="1" />
              <path d="M354 527 L404 527 L430 545 L354 545 Z" fill="#1E293B" stroke="#F5C55B" strokeOpacity="0.35" strokeWidth="1" />
              {/* Taillight & Glowing Headlight */}
              <rect x="153" y="560" width="9" height="8" rx="2" fill="#EF4444" />
              <ellipse cx="486" cy="566" rx="6" ry="5" fill="#FFFBEB" />
              {/* Front & Rear Alloy Wheels */}
              <g transform="translate(212, 586)">
                <circle r="15" fill="#0A0C12" stroke="#94A3B8" strokeWidth="2.5" />
                <g className="kickoff-wheel">
                  <circle r="7" fill="#334155" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="-6" y1="0" x2="6" y2="0" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="0" y1="-6" x2="0" y2="6" stroke="#E2E8F0" strokeWidth="1.5" />
                </g>
              </g>
              <g transform="translate(432, 586)">
                <circle r="15" fill="#0A0C12" stroke="#94A3B8" strokeWidth="2.5" />
                <g className="kickoff-wheel">
                  <circle r="7" fill="#334155" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="-6" y1="0" x2="6" y2="0" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="0" y1="-6" x2="0" y2="6" stroke="#E2E8F0" strokeWidth="1.5" />
                </g>
              </g>
            </g>

            {/* Car 2: Sleek Premiere Town Car Gliding In from Right */}
            <g className="kickoff-car-2">
              {/* Headlight Beam Pointing Left */}
              <polygon points="752,610 560,586 560,640 752,624" fill="url(#headlightConeL)" />
              <ellipse cx="870" cy="640" rx="130" ry="11" fill="#000000" opacity="0.78" />
              <path
                d="M998 628 L996 602 C994 592 984 586 968 586 L944 584 L916 564 L810 564 L778 586 L750 594 C744 596 740 604 740 614 L740 628 Z"
                fill="url(#limoBodyGrad)"
                stroke="#94A3B8"
                strokeOpacity="0.48"
                strokeWidth="1.4"
              />
              <line x1="748" y1="608" x2="988" y2="608" stroke="#E5B454" strokeOpacity="0.62" strokeWidth="1.6" />
              <path d="M910 569 L866 569 L866 588 L932 588 Z" fill="#1E293B" stroke="#F5C55B" strokeOpacity="0.35" strokeWidth="1" />
              <path d="M858 569 L814 569 L788 588 L858 588 Z" fill="#1E293B" stroke="#F5C55B" strokeOpacity="0.35" strokeWidth="1" />
              <rect x="988" y="602" width="9" height="8" rx="2" fill="#EF4444" />
              <ellipse cx="744" cy="608" rx="6" ry="5" fill="#FFFBEB" />
              <g transform="translate(794, 628)">
                <circle r="16" fill="#0A0C12" stroke="#94A3B8" strokeWidth="2.5" />
                <g className="kickoff-wheel">
                  <circle r="7.5" fill="#334155" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="-6.5" y1="0" x2="6.5" y2="0" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="0" y1="-6.5" x2="0" y2="6.5" stroke="#E2E8F0" strokeWidth="1.5" />
                </g>
              </g>
              <g transform="translate(944, 628)">
                <circle r="16" fill="#0A0C12" stroke="#94A3B8" strokeWidth="2.5" />
                <g className="kickoff-wheel">
                  <circle r="7.5" fill="#334155" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="-6.5" y1="0" x2="6.5" y2="0" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="0" y1="-6.5" x2="0" y2="6.5" stroke="#E2E8F0" strokeWidth="1.5" />
                </g>
              </g>
            </g>

            {/* Car 3: Second VIP Sedan Pulling Up Behind Lead Limo on Left */}
            <g className="kickoff-limo-3">
              <polygon points="274,616 420,594 420,642 274,628" fill="url(#headlightConeR)" />
              <ellipse cx="152" cy="642" rx="126" ry="11" fill="#000000" opacity="0.78" />
              <path
                d="M28 630 L30 604 C32 594 42 588 58 588 L82 586 L108 566 L216 566 L248 588 L276 596 C282 598 286 606 286 616 L286 630 Z"
                fill="url(#limoBodyGrad)"
                stroke="#94A3B8"
                strokeOpacity="0.45"
                strokeWidth="1.4"
              />
              <line x1="36" y1="610" x2="278" y2="610" stroke="#E5B454" strokeOpacity="0.6" strokeWidth="1.5" />
              <path d="M112 571 L156 571 L156 590 L92 590 Z" fill="#1E293B" stroke="#F5C55B" strokeOpacity="0.35" strokeWidth="1" />
              <path d="M164 571 L212 571 L236 590 L164 590 Z" fill="#1E293B" stroke="#F5C55B" strokeOpacity="0.35" strokeWidth="1" />
              <rect x="29" y="604" width="9" height="8" rx="2" fill="#EF4444" />
              <ellipse cx="282" cy="610" rx="6" ry="5" fill="#FFFBEB" />
              <g transform="translate(82, 630)">
                <circle r="15.5" fill="#0A0C12" stroke="#94A3B8" strokeWidth="2.5" />
                <g className="kickoff-wheel">
                  <circle r="7" fill="#334155" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="-6" y1="0" x2="6" y2="0" stroke="#E2E8F0" strokeWidth="1.5" />
                </g>
              </g>
              <g transform="translate(232, 630)">
                <circle r="15.5" fill="#0A0C12" stroke="#94A3B8" strokeWidth="2.5" />
                <g className="kickoff-wheel">
                  <circle r="7" fill="#334155" stroke="#E2E8F0" strokeWidth="1.5" />
                  <line x1="-6" y1="0" x2="6" y2="0" stroke="#E2E8F0" strokeWidth="1.5" />
                </g>
              </g>
            </g>
          </svg>

          {/* Joined Stars Walking Up the Perspective Red Carpet Into the Oscars Doors */}
          {carpetWalkers.length > 0 && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-[18%] z-10 flex items-center justify-center"
              aria-hidden="true"
            >
              {carpetWalkers.map((p, idx) => (
                <div
                  key={p.id}
                  className="kickoff-carpet-walker absolute flex flex-col items-center"
                  style={{
                    animationDelay: `${0.75 + idx * 0.95}s`,
                    marginLeft: `${(idx % 2 === 0 ? -1 : 1) * (10 + idx * 6)}px`,
                  }}
                >
                  <div className="rounded-full p-0.5 ring-2 ring-[#F5C55B] shadow-[0_0_18px_rgba(245,197,91,0.75)]">
                    <AvatarImage avatarId={p.avatarId} size="md" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Paparazzi Camera Flashes Popping Across the Press Line */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
            {PAPARAZZI_FLASHES.map((fl) => (
              <span
                key={fl.id}
                className="kickoff-flash absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  left: `${fl.x}%`,
                  top: `${fl.y}%`,
                  width: `${fl.size}px`,
                  height: `${fl.size}px`,
                  animationDelay: fl.delay,
                  animationDuration: fl.duration,
                  background:
                    'radial-gradient(circle, rgba(255,255,255,0.98) 0%, rgba(254,243,199,0.72) 32%, rgba(229,180,84,0.18) 65%, transparent 100%)',
                }}
              />
            ))}
          </div>

          {/* 60fps Canvas Floating Golden Dust Motes & Premiere Bokeh */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
            aria-hidden="true"
          />

          {/* Measured Top-Edge Scrim + Premiere Title Overlay */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-[#07090F]/88 via-[#07090F]/45 to-transparent px-5 pt-5 pb-10 text-center sm:pt-7"
          >
            <div className="kickoff-title-in mx-auto max-w-2xl">
              <p className="text-xs font-medium text-[#E5B454] sm:text-sm tabular-nums">
                Lights, Camera, Action <span aria-hidden="true">·</span> {questionCount} Questions
                {participants.length > 0 && (
                  <>
                    {' '}
                    <span aria-hidden="true">·</span> {participants.length}{' '}
                    {participants.length === 1 ? 'Star' : 'Stars'} on the Carpet
                  </>
                )}
              </p>
              <h1 className="mt-1.5 font-display text-2xl font-bold text-[#F4F1EA] drop-shadow-[0_2px_16px_rgba(0,0,0,0.9)] sm:text-4xl">
                {quizName}
              </h1>
            </div>
          </div>

          {/* Subtle Bottom Caption & Thin Premiere Progress Line */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#07090F]/92 via-[#07090F]/45 to-transparent px-4 pt-8 pb-3.5 text-center">
            <p className="text-xs font-medium text-[#E5DFD2] sm:text-sm">
              Welcome to the Oscars Premiere — Question 1 begins in moments...
            </p>
            {!connected && (
              <p className="mt-1 text-xs text-amber-300">Reconnecting...</p>
            )}
            <div className="mx-auto mt-2.5 h-1 w-48 overflow-hidden rounded-full bg-white/15 sm:w-64">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-gradient-to-r from-[#E5B454] via-[#FEF3C7] to-[#E5B454]"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Theatrical Full-Screen Dissolve Veil Into Question 1 Countdown */}
      <div
        ref={dissolveOverlayRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-40"
        style={{
          opacity: 0,
          background:
            'radial-gradient(circle at 50% 45%, rgba(245, 197, 91, 0.22) 0%, rgba(13, 15, 20, 0.96) 55%, #0D0F14 100%)',
        }}
      />
    </main>
  );
};
