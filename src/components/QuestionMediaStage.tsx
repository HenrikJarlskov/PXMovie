import React, { useEffect, useRef, useState } from 'react';
import {
  Film,
  Image as ImageIcon,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { QuestionMedia, QuizCategory } from '../types/quiz';
import {
  playMovieSoundClip,
  stopMovieSoundClip,
} from '../utils/movieSoundClips';
import { isAudioMuted, subscribeAudioMute } from '../utils/sound';

interface QuestionMediaStageProps {
  media: QuestionMedia;
  category?: QuizCategory;
  /** Automatically starts playing animated clips or sound cues when mounted */
  autoPlay?: boolean;
  /** Compact sizing for preview panels or Question Bank cards */
  compact?: boolean;
  /** Unique key per question round so clips/sounds cleanly restart on change */
  roundKey?: string | number;
}

/**
 * Procedural 24fps 16:9 Cinema Clip Renderer — draws iconic animated movie scenes
 * with zero external dependencies and full offline/hermetic reliability.
 */
function drawMovieClipFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clipId: string,
  t: number // elapsed seconds (loops every 8s)
) {
  const p = (t % 8) / 8; // 0..1 loop progress
  ctx.save();
  ctx.clearRect(0, 0, w, h);

  switch (clipId) {
    case 'walle_plant': {
      // Dusty orange sunset wasteland + boxy tracked robot holding a glowing green sprout
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#3C2318');
      sky.addColorStop(0.55, '#9A5A2E');
      sky.addColorStop(1, '#261812');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sun haze
      ctx.fillStyle = 'rgba(255, 198, 112, 0.25)';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.34, 72 + Math.sin(t * 1.5) * 6, 0, Math.PI * 2);
      ctx.fill();

      // Distant scrap towers
      ctx.fillStyle = '#2B1B15';
      for (let i = 0; i < 8; i++) {
        const bx = i * (w / 7.5) - 10;
        const bh = 60 + ((i * 37) % 75);
        ctx.fillRect(bx, h * 0.68 - bh, 46, bh);
      }
      ctx.fillStyle = '#1E1410';
      ctx.fillRect(0, h * 0.68, w, h * 0.32);

      // Little yellow robot silhouette + binocular eyes
      const rx = w * 0.36 + Math.sin(t * 0.9) * 8;
      const ry = h * 0.56;
      ctx.fillStyle = '#D99B26';
      ctx.fillRect(rx - 28, ry, 56, 44);
      ctx.fillStyle = '#18181B';
      ctx.fillRect(rx - 36, ry + 36, 72, 16);
      // Neck & binocular eyes
      ctx.fillStyle = '#8C95A6';
      ctx.fillRect(rx - 5, ry - 22, 10, 24);
      ctx.beginPath();
      ctx.arc(rx - 13, ry - 24, 11, 0, Math.PI * 2);
      ctx.arc(rx + 13, ry - 24, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0D0F14';
      ctx.beginPath();
      ctx.arc(rx - 13, ry - 24, 5, 0, Math.PI * 2);
      ctx.arc(rx + 13, ry - 24, 5, 0, Math.PI * 2);
      ctx.fill();

      // Boot + glowing green sprout swaying gently
      const bx = rx + 62;
      const by = ry + 18;
      ctx.fillStyle = '#5C3A24';
      ctx.fillRect(bx - 12, by, 26, 28);
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      const sway = Math.sin(t * 3) * 6;
      ctx.quadraticCurveTo(bx + sway, by - 18, bx + sway * 1.4, by - 34);
      ctx.stroke();
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(bx - 8 + sway, by - 26, 11, 5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(bx + 10 + sway, by - 30, 11, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'shawshank_rain': {
      // Stormy midnight rain + lightning flashes + triumphant arms-raised silhouette
      const flash = Math.sin(t * 2.2) > 0.92 ? 0.55 : 0;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, flash ? '#4A5B78' : '#0B1220');
      bg.addColorStop(1, '#090D14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Lightning bolt on flash
      if (flash > 0) {
        ctx.strokeStyle = 'rgba(226, 242, 255, 0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w * 0.68, 0);
        ctx.lineTo(w * 0.64, h * 0.25);
        ctx.lineTo(w * 0.7, h * 0.35);
        ctx.lineTo(w * 0.63, h * 0.62);
        ctx.stroke();
      }

      // Prison stone wall left edge
      ctx.fillStyle = '#141923';
      ctx.fillRect(0, 0, w * 0.22, h);

      // Silhouette with arms raised to the rain
      const cx = w * 0.54;
      const cy = h * 0.72;
      ctx.fillStyle = flash ? '#111827' : '#06080D';
      ctx.beginPath();
      ctx.arc(cx, cy - 52, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 12, cy - 38, 24, 54);
      ctx.strokeStyle = flash ? '#111827' : '#06080D';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 30);
      ctx.lineTo(cx - 46, cy - 72 + Math.sin(t * 2) * 4);
      ctx.moveTo(cx + 10, cy - 30);
      ctx.lineTo(cx + 46, cy - 72 + Math.sin(t * 2) * 4);
      ctx.stroke();

      // Slanted pouring rain streaks
      ctx.strokeStyle = 'rgba(180, 210, 255, 0.38)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 85; i++) {
        const rx = ((i * 47 + t * 140) % (w + 60)) - 30;
        const ry = ((i * 83 + t * 520) % (h + 40)) - 20;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 22);
        ctx.stroke();
      }
      break;
    }

    case 'et_moon': {
      // Giant luminous full moon + pine treetops + flying bicycle silhouette
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#070B19');
      bg.addColorStop(1, '#121E3A');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Glowing full moon
      const moonR = h * 0.38;
      const glow = ctx.createRadialGradient(w * 0.5, h * 0.45, moonR * 0.6, w * 0.5, h * 0.45, moonR * 1.5);
      glow.addColorStop(0, 'rgba(248, 242, 218, 0.95)');
      glow.addColorStop(0.65, 'rgba(232, 224, 188, 0.25)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#F7F1DA';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.45, moonR, 0, Math.PI * 2);
      ctx.fill();

      // Flying bicycle crossing the moon
      const bx = w * (0.16 + p * 0.68);
      const by = h * (0.56 - Math.sin(p * Math.PI) * 0.24);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-0.12 + p * 0.16);
      ctx.strokeStyle = '#090C14';
      ctx.fillStyle = '#090C14';
      ctx.lineWidth = 3;
      // Wheels
      ctx.beginPath();
      ctx.arc(-20, 12, 12, 0, Math.PI * 2);
      ctx.arc(20, 12, 12, 0, Math.PI * 2);
      ctx.stroke();
      // Frame & rider silhouette + front basket
      ctx.beginPath();
      ctx.moveTo(-20, 12);
      ctx.lineTo(0, 10);
      ctx.lineTo(14, -8);
      ctx.lineTo(-10, -6);
      ctx.closePath();
      ctx.stroke();
      ctx.fillRect(14, -15, 13, 10); // basket
      ctx.beginPath();
      ctx.arc(20, -19, 5, 0, Math.PI * 2); // alien silhouette head
      ctx.arc(-4, -22, 6, 0, Math.PI * 2); // rider head
      ctx.fill();
      ctx.fillRect(-10, -16, 12, 22);
      ctx.restore();

      // Pine forest silhouette along bottom
      ctx.fillStyle = '#070A12';
      for (let i = 0; i < 18; i++) {
        const px = i * (w / 16);
        const ph = 38 + ((i * 23) % 34);
        ctx.beginPath();
        ctx.moveTo(px - 26, h);
        ctx.lineTo(px, h - ph);
        ctx.lineTo(px + 26, h);
        ctx.fill();
      }
      break;
    }

    case 'lion_king_sunrise': {
      // Fiery African sunrise + jagged rock ledge silhouette lifting a tiny cub
      const sunY = h * (0.76 - Math.min(1, p * 1.15) * 0.34);
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#591616');
      bg.addColorStop(0.55, '#D95D24');
      bg.addColorStop(1, '#F5B841');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Rising blazing sun
      ctx.fillStyle = '#FFF0B8';
      ctx.beginPath();
      ctx.arc(w * 0.52, sunY, h * 0.24, 0, Math.PI * 2);
      ctx.fill();

      // Dramatic overhanging cliff rock
      ctx.fillStyle = '#180B0A';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.56);
      ctx.lineTo(w * 0.44, h * 0.46);
      ctx.lineTo(w * 0.48, h * 0.52);
      ctx.lineTo(w * 0.28, h * 0.74);
      ctx.lineTo(w * 0.32, h);
      ctx.closePath();
      ctx.fill();

      // Silhouette raising tiny cub
      const lift = Math.sin(Math.min(1, p * 1.3) * Math.PI * 0.5) * 14;
      ctx.fillRect(w * 0.36, h * 0.36, 12, 24);
      ctx.beginPath();
      ctx.arc(w * 0.45, h * 0.38 - lift, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#180B0A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.4, h * 0.4);
      ctx.lineTo(w * 0.45, h * 0.38 - lift);
      ctx.stroke();

      // Savannah horizon
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
      break;
    }

    case 'inception_top': {
      // Metallic spinning totem wobbling on dark wood table
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#141923');
      bg.addColorStop(0.65, '#1D222B');
      bg.addColorStop(1, '#2D1D14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Mahogany tabletop reflection
      ctx.fillStyle = '#251710';
      ctx.fillRect(0, h * 0.66, w, h * 0.34);

      const cx = w * 0.5 + Math.sin(t * 2.5) * 10;
      const cy = h * 0.67;
      const wobble = Math.sin(t * 5.2) * (0.04 + p * 0.12);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 34, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spinning metallic top
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(wobble);
      const metal = ctx.createLinearGradient(-26, -30, 26, -10);
      metal.addColorStop(0, '#64748B');
      metal.addColorStop(0.45, '#F8FAFC');
      metal.addColorStop(1, '#475569');
      ctx.fillStyle = metal;
      // Tip cone
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-28, -32);
      ctx.lineTo(28, -32);
      ctx.closePath();
      ctx.fill();
      // Top flange & handle stem
      ctx.beginPath();
      ctx.ellipse(0, -32, 28, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-4, -56, 8, 24);
      ctx.restore();

      // Motion spin blur rings
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 30, 36 + Math.sin(t * 18) * 3, 6, wobble, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'forrest_feather': {
      // Bright blue sky with soft clouds + delicate white feather drifting & twisting
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#2B6CB0');
      sky.addColorStop(1, '#90CDF4');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Drifting clouds
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 180 + t * 14) % (w + 140)) - 70;
        const cy = 50 + i * 38;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.arc(cx + 28, cy + 4, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      // Feather path
      const fx = w * 0.5 + Math.sin(t * 1.4) * (w * 0.24);
      const fy = h * (0.14 + p * 0.68);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(Math.cos(t * 1.4) * 0.55);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 0, 32, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(28, 0);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'shining_hallway': {
      // One-point perspective hotel hallway with iconic orange/brown/red geometric carpet gliding forward
      ctx.fillStyle = '#1E1A18';
      ctx.fillRect(0, 0, w, h);
      const vx = w * 0.5;
      const vy = h * 0.44;
      // Walls
      ctx.fillStyle = '#4B554D';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(vx, vy); ctx.lineTo(0, h); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w, 0); ctx.lineTo(vx, vy); ctx.lineTo(w, h); ctx.fill();
      // Ceiling
      ctx.fillStyle = '#C9C2B2';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(vx, vy); ctx.fill();
      // Carpet floor
      ctx.fillStyle = '#C2410C';
      ctx.beginPath();
      ctx.moveTo(0, h); ctx.lineTo(vx, vy); ctx.lineTo(w, h); ctx.fill();

      // Gliding geometric bands + ceiling lights (Steadicam forward motion)
      for (let i = 0; i < 8; i++) {
        const z = ((i / 8) + (t * 0.25)) % 1;
        const depth = Math.pow(z, 1.8);
        const yFloor = vy + (h - vy) * depth;
        const halfW = (w * 0.5) * depth;
        ctx.strokeStyle = i % 2 === 0 ? '#451A03' : '#991B1B';
        ctx.lineWidth = 2 + depth * 6;
        ctx.beginPath();
        ctx.moveTo(vx - halfW, yFloor);
        ctx.lineTo(vx + halfW, yFloor);
        ctx.stroke();

        // Ceiling lamp
        const yCeil = vy - vy * depth;
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.ellipse(vx, yCeil, 3 + depth * 18, 1.5 + depth * 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // End door
      ctx.fillStyle = '#291D18';
      ctx.fillRect(vx - 16, vy - 26, 32, 52);
      break;
    }

    case 'up_balloons': {
      // Bright morning sky with hundreds of colorful balloons lifting a cozy wooden house
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#38BDF8');
      sky.addColorStop(1, '#BAE6FD');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      const liftY = h * (0.64 - p * 0.28) + Math.sin(t * 2.2) * 5;
      const hx = w * 0.5 + Math.sin(t * 1.1) * 10;

      // Strings
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(hx, liftY + 26);
        ctx.lineTo(hx + i * 11, liftY - 40);
        ctx.stroke();
      }

      // Multicolored balloon bouquet
      const palette = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#A855F7', '#FACC15'];
      for (let i = 0; i < 34; i++) {
        const angle = (i / 34) * Math.PI * 2 + i * 0.3;
        const rad = 12 + (i % 4) * 14;
        const bx = hx + Math.cos(angle) * rad * 1.15;
        const by = liftY - 52 + Math.sin(angle) * rad * 0.85;
        ctx.fillStyle = palette[i % palette.length];
        ctx.beginPath();
        ctx.arc(bx, by, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // Little colorful wooden house
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(hx - 24, liftY + 22, 48, 32);
      ctx.fillStyle = '#BE123C';
      ctx.beginPath();
      ctx.moveTo(hx - 30, liftY + 22);
      ctx.lineTo(hx, liftY + 2);
      ctx.lineTo(hx + 30, liftY + 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(hx - 14, liftY + 30, 10, 10);
      ctx.fillRect(hx + 4, liftY + 30, 10, 10);
      break;
    }

    case 'interstellar_gargantua': {
      // Deep space + relativistic warped glowing golden black hole accretion disk + spinning ring ship
      ctx.fillStyle = '#04060A';
      ctx.fillRect(0, 0, w, h);

      // Stars
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (let i = 0; i < 45; i++) {
        ctx.fillRect((i * 73) % w, (i * 41) % h, 1.5, 1.5);
      }

      const cx = w * 0.52;
      const cy = h * 0.5;
      // Warped upper & lower halo
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.stroke();

      // Event horizon black core
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.fill();

      // Blazing horizontal accretion disk
      const disk = ctx.createLinearGradient(cx - 170, cy, cx + 170, cy);
      disk.addColorStop(0, 'transparent');
      disk.addColorStop(0.25, '#F59E0B');
      disk.addColorStop(0.5, '#FFFBEB');
      disk.addColorStop(0.75, '#F59E0B');
      disk.addColorStop(1, 'transparent');
      ctx.strokeStyle = disk;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, 155, 14, -0.06, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny rotating white ring spacecraft in foreground
      ctx.save();
      ctx.translate(w * 0.25, h * 0.62);
      ctx.rotate(t * 1.4);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'pulp_briefcase': {
      // Dim diner + opened black briefcase radiating hypnotic golden glow + floating dust motes
      ctx.fillStyle = '#0B0908';
      ctx.fillRect(0, 0, w, h);

      const pulse = 0.8 + Math.sin(t * 3.5) * 0.2;
      const beam = ctx.createRadialGradient(w * 0.5, h * 0.72, 10, w * 0.5, h * 0.48, w * 0.48);
      beam.addColorStop(0, `rgba(255, 226, 110, ${0.95 * pulse})`);
      beam.addColorStop(0.45, `rgba(245, 158, 11, ${0.42 * pulse})`);
      beam.addColorStop(1, 'transparent');
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, w, h);

      // Briefcase body & open lid
      ctx.fillStyle = '#18181B';
      ctx.fillRect(w * 0.3, h * 0.7, w * 0.4, h * 0.22);
      ctx.strokeStyle = '#E5B454';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * 0.3, h * 0.7, w * 0.4, h * 0.22);

      // Rising golden particles
      ctx.fillStyle = '#FEF08A';
      for (let i = 0; i < 24; i++) {
        const px = w * 0.34 + ((i * 29) % (w * 0.32));
        const py = h * 0.7 - (((i * 23 + t * 55) % (h * 0.55)));
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'topgun_jets': {
      // Glowing amber carrier sunset + twin fighter jets streaking across sky with contrails
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#1E1B4B');
      sky.addColorStop(0.55, '#C2410C');
      sky.addColorStop(1, '#FBBF24');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sun disc
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(w * 0.78, h * 0.62, 46, 0, Math.PI * 2);
      ctx.fill();

      // Carrier deck silhouette
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, h * 0.8, w, h * 0.2);

      // Two streaking jets
      const drawJet = (jx: number, jy: number, scale: number) => {
        // Afterburner trail
        const trail = ctx.createLinearGradient(jx - 130 * scale, jy, jx, jy);
        trail.addColorStop(0, 'transparent');
        trail.addColorStop(1, 'rgba(255, 240, 200, 0.85)');
        ctx.strokeStyle = trail;
        ctx.lineWidth = 4 * scale;
        ctx.beginPath();
        ctx.moveTo(jx - 130 * scale, jy + 16 * scale);
        ctx.lineTo(jx, jy);
        ctx.stroke();

        ctx.fillStyle = '#090D16';
        ctx.beginPath();
        ctx.moveTo(jx + 28 * scale, jy - 4 * scale);
        ctx.lineTo(jx - 22 * scale, jy - 12 * scale);
        ctx.lineTo(jx - 14 * scale, jy + 8 * scale);
        ctx.closePath();
        ctx.fill();
      };
      const jx1 = ((p * 1.35) % 1.2) * (w + 140) - 70;
      const jy1 = h * 0.58 - jx1 * 0.22;
      drawJet(jx1, jy1, 1);
      drawJet(jx1 - 75, jy1 + 28, 0.82);
      break;
    }

    case 'ghostbusters_beams': {
      // Swirling pink/violet rooftop vortex + four crackling orange/blue proton streams
      ctx.fillStyle = '#120C1E';
      ctx.fillRect(0, 0, w, h);

      const vx = w * 0.5;
      const vy = h * 0.34;
      // Swirling portal glow
      const portal = ctx.createRadialGradient(vx, vy, 8, vx, vy, 88);
      portal.addColorStop(0, '#F5D0FE');
      portal.addColorStop(0.5, 'rgba(192, 38, 211, 0.55)');
      portal.addColorStop(1, 'transparent');
      ctx.fillStyle = portal;
      ctx.fillRect(0, 0, w, h);

      // 4 crackling proton beams from bottom corners
      const origins = [
        [w * 0.14, h * 0.92],
        [w * 0.34, h * 0.95],
        [w * 0.66, h * 0.95],
        [w * 0.86, h * 0.92],
      ];
      origins.forEach(([ox, oy], idx) => {
        ctx.strokeStyle = '#FB923C';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        for (let s = 1; s <= 10; s++) {
          const frac = s / 10;
          const bx = ox + (vx - ox) * frac + Math.sin(t * 22 + s * 2 + idx) * 8;
          const by = oy + (vy - oy) * frac + Math.cos(t * 19 + s * 2) * 5;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();

        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        for (let s = 1; s <= 10; s++) {
          const frac = s / 10;
          const bx = ox + (vx - ox) * frac + Math.cos(t * 28 + s * 3 + idx) * 11;
          const by = oy + (vy - oy) * frac;
          ctx.lineTo(bx, by);
        }
        ctx.stroke();
      });
      break;
    }

    case 'truman_skywall': {
      // Painted bright blue cloud wall + dark doorway + small white sailboat bumping into the sky
      ctx.fillStyle = '#60A5FA';
      ctx.fillRect(0, 0, w, h * 0.68);
      // Painted puffy clouds
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(w * 0.26, h * 0.28, 30, 0, Math.PI * 2);
      ctx.arc(w * 0.32, h * 0.26, 36, 0, Math.PI * 2);
      ctx.arc(w * 0.72, h * 0.24, 28, 0, Math.PI * 2);
      ctx.fill();

      // Painted wall seam & exit stairs + dark door on right
      ctx.strokeStyle = 'rgba(30, 58, 138, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.62, 0);
      ctx.lineTo(w * 0.62, h * 0.68);
      ctx.stroke();
      ctx.fillStyle = '#0B0F19';
      ctx.fillRect(w * 0.78, h * 0.36, 26, 48);

      // Calm water
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(0, h * 0.68, w, h * 0.32);

      // Sailboat gliding right and gently tapping the sky wall
      const bx = w * (0.28 + Math.min(0.32, p * 0.45));
      const by = h * 0.69 + Math.sin(t * 3) * 2;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(bx - 28, by);
      ctx.lineTo(bx + 30, by);
      ctx.lineTo(bx + 18, by + 16);
      ctx.lineTo(bx - 20, by + 16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx, by - 58);
      ctx.lineTo(bx + 24, by - 4);
      ctx.lineTo(bx, by - 4);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'bladerunner_rain': {
      // Dark dystopian pyramids, fiery exhausts, neon cyan/amber rain, hovering spinner car
      ctx.fillStyle = '#070A12';
      ctx.fillRect(0, 0, w, h);

      // Giant dark stepped ziggurat silhouette
      ctx.fillStyle = '#111622';
      ctx.beginPath();
      ctx.moveTo(w * 0.12, h);
      ctx.lineTo(w * 0.34, h * 0.26);
      ctx.lineTo(w * 0.66, h * 0.26);
      ctx.lineTo(w * 0.88, h);
      ctx.closePath();
      ctx.fill();

      // Tiny lit office windows
      ctx.fillStyle = '#F59E0B';
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 10; c++) {
          if ((r + c) % 3 === 0) {
            ctx.fillRect(w * 0.36 + c * 14, h * 0.35 + r * 14, 4, 3);
          }
        }
      }

      // Flame exhaust burst
      const flameH = 18 + Math.sin(t * 9) * 8;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.8)';
      ctx.beginPath();
      ctx.arc(w * 0.22, h * 0.56 - flameH * 0.4, flameH * 0.6, 0, Math.PI * 2);
      ctx.fill();

      // Hovering police spinner headlights gliding across
      const sx = ((p * 1.15) % 1.2) * (w + 100) - 50;
      const sy = h * 0.46 + Math.sin(t * 2) * 8;
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(sx - 20, sy - 6, 40, 12);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(sx + 16, sy - 3, 6, 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(sx - 22, sy - 3, 5, 5);

      // Neon rain
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 65; i++) {
        const rx = (i * 53) % w;
        const ry = ((i * 71 + t * 380) % h);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 2, ry + 16);
        ctx.stroke();
      }
      break;
    }

    case 'toystory_claw': {
      // Blue cloud wallpaper + descending metal arcade claw over green three-eyed aliens
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(0, 0, w, h);

      // Spotlight cone
      const clawX = w * 0.5 + Math.sin(t * 1.4) * 55;
      const clawY = h * (0.28 + Math.abs(Math.sin(t * 1.1)) * 0.26);
      const spot = ctx.createRadialGradient(clawX, clawY + 50, 10, clawX, clawY + 60, 120);
      spot.addColorStop(0, 'rgba(254, 249, 195, 0.4)');
      spot.addColorStop(1, 'transparent');
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);

      // Metal crane cable & 3-prong claw
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(clawX, 0);
      ctx.lineTo(clawX, clawY);
      ctx.moveTo(clawX, clawY);
      ctx.lineTo(clawX - 24, clawY + 26);
      ctx.lineTo(clawX - 16, clawY + 42);
      ctx.moveTo(clawX, clawY);
      ctx.lineTo(clawX + 24, clawY + 26);
      ctx.lineTo(clawX + 16, clawY + 42);
      ctx.stroke();

      // Row of cute green 3-eyed silhouettes looking up
      for (let i = 0; i < 6; i++) {
        const ax = w * 0.16 + i * (w * 0.135);
        const ay = h * 0.84;
        ctx.fillStyle = '#84CC16';
        ctx.beginPath();
        ctx.arc(ax, ay, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        [-7, 0, 7].forEach((ox) => {
          ctx.beginPath();
          ctx.arc(ax + ox, ay - 4, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      break;
    }

    case 'gravity_orbit': {
      // Deep starfield + glowing blue curved Earth horizon + slowly tumbling white astronaut
      ctx.fillStyle = '#03050A';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 50; i++) {
        ctx.fillRect((i * 89) % w, (i * 37) % (h * 0.65), 1.4, 1.4);
      }

      // Curved glowing Earth limb
      const earthGrad = ctx.createRadialGradient(w * 0.5, h * 2.1, h * 1.32, w * 0.5, h * 2.1, h * 1.56);
      earthGrad.addColorStop(0, '#0C4A6E');
      earthGrad.addColorStop(0.75, '#0284C7');
      earthGrad.addColorStop(0.92, '#7DD3FC');
      earthGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = earthGrad;
      ctx.fillRect(0, 0, w, h);

      // Tumbling white astronaut
      const ax = w * (0.28 + p * 0.44);
      const ay = h * 0.42 + Math.sin(t * 1.3) * 14;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(t * 0.9);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-10, -14, 20, 28);
      ctx.beginPath();
      ctx.arc(0, -22, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(2, -22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'wizard_oz': {
      // Transitions smoothly from sepia tornado storm to vivid Technicolor golden road & emerald skyline
      const colorMix = Math.min(1, Math.max(0, (p - 0.25) * 2.2));
      if (colorMix < 0.5) {
        ctx.fillStyle = '#5C4B3B';
        ctx.fillRect(0, 0, w, h);
        // Spinning sepia funnel
        ctx.strokeStyle = '#2E241C';
        for (let i = 0; i < 16; i++) {
          const yy = (i / 16) * h;
          const rw = 14 + (1 - i / 16) * 70;
          const ox = Math.sin(t * 4 + i * 0.5) * 14;
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.ellipse(w * 0.5 + ox, yy, rw, 9, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Vivid Technicolor Emerald City + Yellow Brick Road
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, '#0EA5E9');
        sky.addColorStop(1, '#BAE6FD');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#16A34A';
        ctx.fillRect(0, h * 0.58, w, h * 0.42);
        // Emerald spires
        ctx.fillStyle = '#10B981';
        [0.44, 0.48, 0.5, 0.53, 0.56].forEach((fx, i) => {
          const sh = 50 + (i === 2 ? 42 : (i % 2) * 22);
          ctx.fillRect(w * fx - 8, h * 0.58 - sh, 16, sh);
        });
        // Winding golden brick road
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(w * 0.5, h * 0.58);
        ctx.quadraticCurveTo(w * 0.35, h * 0.76, w * 0.62, h);
        ctx.lineTo(w * 0.34, h);
        ctx.quadraticCurveTo(w * 0.28, h * 0.76, w * 0.5, h * 0.58);
        ctx.fill();
      }
      break;
    }

    case 'spiderman_swing': {
      // Dusk Manhattan skyline + swinging pendulum web silhouette
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#1E1B4B');
      sky.addColorStop(0.7, '#7C2D12');
      sky.addColorStop(1, '#F97316');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Skyscrapers
      ctx.fillStyle = '#0F172A';
      for (let i = 0; i < 11; i++) {
        const bw = w / 10;
        const bh = 70 + ((i * 53) % 120);
        ctx.fillRect(i * bw, h - bh, bw - 4, bh);
      }

      // Swinging pendulum arc
      const pivotX = w * 0.52;
      const pivotY = -20;
      const angle = Math.sin(t * 2.1) * 0.72;
      const len = h * 0.68;
      const sx = pivotX + Math.sin(angle) * len;
      const sy = pivotY + Math.cos(angle) * len;

      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      // Red & blue hero silhouette
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1D4ED8';
      ctx.fillRect(sx - 6, sy + 6, 12, 14);
      break;
    }

    case 'ratatouille_aroma': {
      // Twilight Paris Eiffel Tower silhouette + swirling golden-violet culinary flavor ribbons
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#1E1B4B');
      bg.addColorStop(1, '#312E81');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Eiffel Tower silhouette
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(w * 0.78, h * 0.15);
      ctx.lineTo(w * 0.85, h * 0.85);
      ctx.lineTo(w * 0.71, h * 0.85);
      ctx.closePath();
      ctx.fill();

      // Copper pot at bottom left
      ctx.fillStyle = '#B45309';
      ctx.fillRect(w * 0.22, h * 0.72, 92, 54);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(w * 0.2, h * 0.7, 96, 10);

      // Swirling golden & pink musical aroma ribbons
      ['#FBBF24', '#F472B6', '#34D399'].forEach((col, idx) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (let s = 0; s <= 24; s++) {
          const frac = s / 24;
          const ax = w * 0.31 + frac * 110 + Math.sin(t * 3 + s * 0.5 + idx) * 18;
          const ay = h * 0.68 - frac * (h * 0.52);
          if (s === 0) ctx.moveTo(ax, ay);
          else ctx.lineTo(ax, ay);
        }
        ctx.stroke();
      });
      break;
    }

    case 'madmax_storm': {
      // Swirling crimson desert sandstorm + speeding armored war rig + flame bursts
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#7C2D12');
      bg.addColorStop(0.6, '#EA580C');
      bg.addColorStop(1, '#451A03');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Swirling dust clouds
      ctx.fillStyle = 'rgba(254, 215, 170, 0.22)';
      for (let i = 0; i < 12; i++) {
        const dx = ((w - ((i * 80 + t * 240) % (w + 160))) + 80);
        const dy = h * 0.35 + (i % 4) * 32;
        ctx.beginPath();
        ctx.arc(dx, dy, 38, 0, Math.PI * 2);
        ctx.fill();
      }

      // Armored war rig silhouette bouncing across desert floor
      const bounce = Math.sin(t * 24) * 2.5;
      const vx = w * 0.36;
      const vy = h * 0.68 + bounce;
      ctx.fillStyle = '#18181B';
      ctx.fillRect(vx, vy, 132, 34);
      ctx.fillRect(vx + 86, vy - 18, 42, 22);
      // Giant wheels
      [vx + 20, vx + 55, vx + 112].forEach((wx) => {
        ctx.beginPath();
        ctx.arc(wx, vy + 36, 14, 0, Math.PI * 2);
        ctx.fill();
      });
      // Flame guitar plume!
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(vx + 128, vy + 6);
      ctx.lineTo(vx + 168 + Math.sin(t * 30) * 14, vy - 4);
      ctx.lineTo(vx + 128, vy + 18);
      ctx.fill();
      break;
    }

    case 'dune_sandworm':
    default: {
      // Golden desert dunes + rhythmic trembling rings + colossal circular sandworm breach
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#92400E');
      bg.addColorStop(0.45, '#D97706');
      bg.addColorStop(1, '#78350F');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Rolling dune ridge
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.62);
      ctx.quadraticCurveTo(w * 0.35, h * 0.48, w * 0.65, h * 0.6);
      ctx.quadraticCurveTo(w * 0.85, h * 0.68, w, h * 0.56);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Expanding sand tremor rings
      const cx = w * 0.5;
      const cy = h * 0.68;
      for (let i = 0; i < 3; i++) {
        const ringP = (p * 2 + i * 0.33) % 1;
        ctx.strokeStyle = `rgba(254, 243, 199, ${1 - ringP})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 24 + ringP * 120, 8 + ringP * 32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Colossal rising circular maw silhouette
      const breach = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 58;
      if (breach > 4) {
        ctx.fillStyle = '#1C1917';
        ctx.beginPath();
        ctx.arc(cx, cy - breach * 0.55, 18 + breach * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      break;
    }
  }

  // Subtle 2.39:1 cinema letterbox bars top & bottom
  const barH = Math.round(h * 0.085);
  ctx.fillStyle = '#06070A';
  ctx.fillRect(0, 0, w, barH);
  ctx.fillRect(0, h - barH, w, barH);

  ctx.restore();
}

export const QuestionMediaStage: React.FC<QuestionMediaStageProps> = ({
  media,
  category,
  autoPlay = true,
  compact = false,
  roundKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clipProgressRef = useRef<HTMLDivElement | null>(null);
  const clipTimecodeRef = useRef<HTMLSpanElement | null>(null);
  const clipElapsedRef = useRef<number>(0);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Clip playback state
  const [clipPlaying, setClipPlaying] = useState(autoPlay);
  const clipStartRef = useRef<number>(0);

  // Sound clip playback state
  const [soundPlaying, setSoundPlaying] = useState(false);
  const [soundProgress, setSoundProgress] = useState(0);
  const [muted, setMuted] = useState(isAudioMuted());
  const soundStopRef = useRef<(() => void) | null>(null);
  const soundTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return subscribeAudioMute((nextMuted) => {
      setMuted(nextMuted);
      if (nextMuted) {
        setSoundPlaying(false);
        setSoundProgress(0);
      }
    });
  }, []);

  useEffect(() => {
    setImgFailed(false);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setImgLoaded(true);
    } else {
      setImgLoaded(false);
    }
  }, [media.imageUrl]);

  // Animated Canvas Movie Clip Loop (direct DOM ref updates — zero React re-renders per frame)
  useEffect(() => {
    if (media.type !== 'clip' || !media.clipId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const duration = media.durationSec ?? 8;
    const updateHud = (sec: number) => {
      const ratio = Math.max(0, Math.min(1, sec / duration));
      if (clipProgressRef.current) {
        clipProgressRef.current.style.transform = `scaleX(${ratio})`;
      }
      if (clipTimecodeRef.current) {
        const tcSec = Math.floor(sec);
        const tcFrames = Math.floor((sec - tcSec) * 24);
        clipTimecodeRef.current.textContent = `00:00:${String(tcSec).padStart(2, '0')}:${String(tcFrames).padStart(2, '0')}`;
      }
    };

    if (!clipPlaying || prefersReducedMotion) {
      drawMovieClipFrame(ctx, canvas.width, canvas.height, media.clipId, 2.2);
      updateHud(clipElapsedRef.current || 2.2);
      return;
    }

    let rafId = 0;
    clipStartRef.current = performance.now() - clipElapsedRef.current * 1000;

    const tick = (now: number) => {
      const sec = ((now - clipStartRef.current) / 1000) % duration;
      clipElapsedRef.current = sec;
      updateHud(sec);
      drawMovieClipFrame(ctx, canvas.width, canvas.height, media.clipId!, sec);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [media.type, media.clipId, media.durationSec, clipPlaying, roundKey]);

  // Reset clip state when question changes
  useEffect(() => {
    if (media.type === 'clip') {
      clipElapsedRef.current = 0;
      setClipPlaying(autoPlay);
    }
  }, [media.type, media.clipId, autoPlay, roundKey]);

  const stopSoundPlayback = () => {
    if (soundTimerRef.current) {
      clearInterval(soundTimerRef.current);
      soundTimerRef.current = null;
    }
    soundStopRef.current?.();
    soundStopRef.current = null;
    setSoundPlaying(false);
    setSoundProgress(0);
  };

  const startSoundPlayback = () => {
    if (media.type !== 'sound' || !media.soundId) return;
    stopSoundPlayback();
    if (isAudioMuted()) {
      setMuted(true);
      return;
    }

    const startedAt = Date.now();
    const playback = playMovieSoundClip(media.soundId, () => {
      if (soundTimerRef.current) {
        clearInterval(soundTimerRef.current);
        soundTimerRef.current = null;
      }
      setSoundPlaying(false);
      setSoundProgress(100);
    });
    soundStopRef.current = playback.stop;
    setSoundPlaying(true);
    setSoundProgress(0);

    soundTimerRef.current = setInterval(() => {
      const pct = Math.min(
        100,
        ((Date.now() - startedAt) / playback.durationMs) * 100
      );
      setSoundProgress(pct);
    }, 60);
  };

  // Auto-play sound clips when entering an active question round
  useEffect(() => {
    if (media.type !== 'sound' || !media.soundId) return;
    if (autoPlay && !isAudioMuted()) {
      const t = setTimeout(() => startSoundPlayback(), 140);
      return () => {
        clearTimeout(t);
        stopSoundPlayback();
        stopMovieSoundClip();
      };
    }
    return () => {
      stopSoundPlayback();
      stopMovieSoundClip();
    };
  }, [media.type, media.soundId, autoPlay, roundKey]);

  // 1. PICTURE CLUE / PICTURE THIS / POSTERCHILD
  if (media.type === 'picture') {
    const isPictureThis = category === 'Picture this';
    const isPosterchild = category === 'Posterchild';
    return (
      <div className={compact ? 'mt-3' : 'mt-4'}>
        <div className="mb-1.5 flex items-center justify-between text-xs text-[#9BA4B8]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#E5B454]">
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {isPosterchild
              ? 'Posterchild'
              : isPictureThis
                ? 'Picture this'
                : 'Picture Clue'}
          </span>
          <span>
            {isPosterchild
              ? 'Textless Movie Poster'
              : isPictureThis
                ? 'Iconic Movie Scene'
                : 'Guess the Movie'}
          </span>
        </div>

        <div
          className={
            isPosterchild
              ? `relative mx-auto overflow-hidden rounded-xl border border-[#E5B454]/35 bg-[#0A0C10] shadow-[0_14px_38px_rgba(0,0,0,0.65)] aspect-[2/3] ${
                  compact ? 'w-[170px]' : 'w-full max-w-[245px] sm:max-w-[285px]'
                }`
              : `relative w-full overflow-hidden rounded-xl border border-[#2C3344] bg-[#0A0C10] aspect-video ${
                  compact ? 'max-h-[200px]' : 'max-h-[340px]'
                }`
          }
        >
          {media.imageUrl && !imgFailed ? (
            <>
              {!imgLoaded && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 animate-pulse bg-gradient-to-br from-[#1A202D] via-[#121620] to-[#0D1017]"
                />
              )}
              <img
                ref={imgRef}
                key={media.imageUrl}
                src={media.imageUrl}
                alt={media.imageAlt || 'Movie still clue'}
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgFailed(true)}
                className={`h-full w-full object-cover transition-opacity duration-300 ${
                  imgLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#161A22] to-[#0D0F14] p-4 text-center">
              <Film className="h-7 w-7 text-[#E5B454]" aria-hidden="true" />
              <p className="text-xs text-[#9BA4B8]">
                {media.imageAlt || 'Cinema still preview'}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. ANIMATED MOVIE CLIP
  if (media.type === 'clip') {
    return (
      <div className={compact ? 'mt-3' : 'mt-4'}>
        <div className="mb-1.5 flex items-center justify-between text-xs text-[#9BA4B8]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#E5B454]">
            <Film className="h-3.5 w-3.5" aria-hidden="true" />
            {media.clipLabel || 'Movie Clip'}
          </span>
          <span ref={clipTimecodeRef} className="font-mono text-[11px] tabular-nums">
            00:00:00:00
          </span>
        </div>

        <div
          className={`relative w-full overflow-hidden rounded-xl border border-[#2C3344] bg-[#06070A] aspect-video ${
            compact ? 'max-h-[200px]' : 'max-h-[340px]'
          }`}
        >
          <canvas
            ref={canvasRef}
            width={640}
            height={360}
            aria-label={media.clipLabel || 'Animated movie scene clip'}
            className="h-full w-full object-cover"
          />

          {/* Bottom Controls Bar */}
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 py-2">
            <button
              type="button"
              onClick={() => setClipPlaying((p) => !p)}
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-[#0D0F14]/85 px-2.5 py-1 text-xs font-semibold text-[#F4F1EA] hover:text-[#E5B454] cursor-pointer whitespace-nowrap shrink-0"
            >
              {clipPlaying ? (
                <>
                  <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                  Play Clip
                </>
              )}
            </button>

            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
              <div
                ref={clipProgressRef}
                className="h-full w-full origin-left bg-[#E5B454]"
                style={{ transform: 'scaleX(0)', willChange: 'transform' }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                clipElapsedRef.current = 0;
                clipStartRef.current = performance.now();
                setClipPlaying(true);
              }}
              aria-label="Replay movie clip"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D0F14]/85 text-[#C8CFDE] hover:text-[#E5B454] cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. SOUND CLIP
  const bars = [38, 72, 54, 90, 62, 84, 48, 95, 68, 78, 52, 88, 60, 44, 76, 58];
  return (
    <div className={compact ? 'mt-3' : 'mt-4'}>
      <div className="rounded-xl border border-[#2C3344] bg-[#0D0F14] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5B454]">
              {muted ? (
                <VolumeX className="h-4 w-4 text-rose-400" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
              {media.soundLabel || 'Movie Sound Clip'}
            </p>
            <p className="mt-0.5 text-xs text-[#8D96AA]">
              {muted
                ? 'Sound is muted — unmute audio to listen to the movie clip.'
                : soundPlaying
                  ? 'Playing audio cue — listen closely and guess the movie!'
                  : 'Tap Play to listen or replay the movie audio cue.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (soundPlaying) {
                stopSoundPlayback();
              } else {
                startSoundPlayback();
              }
            }}
            disabled={muted}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#E5B454] px-4 py-2 text-xs font-semibold text-[#0D0F14] hover:bg-[#EEBF66] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {soundPlaying ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Stop Clip
              </>
            ) : soundProgress > 0 ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay Sound
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                Play Sound
              </>
            )}
          </button>
        </div>

        {/* Live Animated Studio Equalizer */}
        <div
          aria-hidden="true"
          className="mt-4 flex h-12 items-end justify-between gap-1.5 rounded-lg bg-[#161A22] px-3 py-2"
        >
          {bars.map((baseHeight, idx) => {
            const activeScale = soundPlaying
              ? 0.35 + Math.abs(Math.sin((soundProgress / 7) + idx * 0.7)) * 0.65
              : 0.22;
            return (
              <div
                key={idx}
                className="flex-1 rounded-sm bg-[#E5B454] transition-transform duration-100 origin-bottom"
                style={{
                  height: `${baseHeight}%`,
                  transform: `scaleY(${activeScale.toFixed(2)})`,
                  opacity: soundPlaying ? 0.92 : 0.35,
                }}
              />
            );
          })}
        </div>

        {/* Playback Progress Bar */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1C2230]">
          <div
            className="h-full bg-[#E5B454] transition-all duration-100"
            style={{ width: `${soundProgress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
