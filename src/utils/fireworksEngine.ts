/**
 * Cinematic HTML5 Canvas Pyrotechnics Engine for PXMovie.
 * Renders realistic launching rockets, incandescent trails, glowing shockwaves,
 * Oscars gold weeping willows, dual-ring peonies, strobe palms, and multi-break
 * crossette shells on a transparent, additive-blended overlay at locked 60fps.
 */

export type FireworkShellType =
  | 'willow'
  | 'chrysanthemum'
  | 'double-ring'
  | 'strobe-palm'
  | 'crossette';

export interface FireworkPalette {
  core: string;
  primary: string;
  secondary: string;
  glow: string;
}

export const CINEMA_FIREWORK_PALETTES: FireworkPalette[] = [
  // 0: Oscars Champagne Gold & Molten Amber
  {
    core: '#FFFDF5',
    primary: '#FDE68A',
    secondary: '#E5B454',
    glow: 'rgba(245, 197, 91, 0.34)',
  },
  // 1: Hollywood Ruby Rose & Warm Gold
  {
    core: '#FFF1F2',
    primary: '#FB7185',
    secondary: '#F59E0B',
    glow: 'rgba(244, 63, 94, 0.30)',
  },
  // 2: Emerald Gala & Ivory Starlight
  {
    core: '#ECFDF5',
    primary: '#34D399',
    secondary: '#FDE68A',
    glow: 'rgba(52, 211, 153, 0.28)',
  },
  // 3: Midnight Sapphire & Silver Pearl
  {
    core: '#F0F9FF',
    primary: '#60A5FA',
    secondary: '#E0F2FE',
    glow: 'rgba(96, 165, 250, 0.30)',
  },
  // 4: Royal Champagne & Magenta Silk
  {
    core: '#FDF4FF',
    primary: '#F472B6',
    secondary: '#FDE047',
    glow: 'rgba(244, 114, 182, 0.28)',
  },
  // 5: Pure Platinum & Solar Gold
  {
    core: '#FFFFFF',
    primary: '#F8FAFC',
    secondary: '#F5C55B',
    glow: 'rgba(255, 250, 224, 0.32)',
  },
];

interface Rocket {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  targetY: number;
  shellType: FireworkShellType;
  palette: FireworkPalette;
  scale: number;
  age: number;
  onBurst?: () => void;
}

interface Spark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  secondaryColor?: string;
  twinkle?: boolean;
  twinklePhase: number;
  splitAtLife?: number; // For multi-break crossettes
  isEmber?: boolean;
}

interface DetonationFlash {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  glowColor: string;
  ringColor: string;
}

export interface LaunchShellOptions {
  /** Normalized horizontal target [0.08..0.92] */
  xNorm: number;
  /** Normalized vertical burst height [0.12..0.48] */
  yNorm: number;
  /** Optional launch origin X [0.08..0.92] */
  launchXNorm?: number;
  shellType?: FireworkShellType;
  paletteIndex?: number;
  scale?: number;
  /** Skip rocket ascent and detonate immediately (ideal for quick answer reveals) */
  instant?: boolean;
  onLaunch?: () => void;
  onBurst?: () => void;
}

class FireworksEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private rafId = 0;
  private lastTime = 0;
  private idleFrames = 0;

  private rockets: Rocket[] = [];
  private sparks: Spark[] = [];
  private flashes: DetonationFlash[] = [];
  private resizeBound = this.handleResize.bind(this);

  private ensureCanvas(): boolean {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }
    if (!this.canvas) {
      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.position = 'fixed';
      canvas.style.inset = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
      canvas.style.zIndex = '45';
      document.body.appendChild(canvas);
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.handleResize();
      window.addEventListener('resize', this.resizeBound, { passive: true });
    }
    return Boolean(this.ctx);
  }

  private handleResize() {
    if (!this.canvas || !this.ctx) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private teardownCanvas() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('resize', this.resizeBound);
    if (this.canvas && this.canvas.parentNode) {
      this.canvas.parentNode.removeChild(this.canvas);
    }
    this.canvas = null;
    this.ctx = null;
    this.rockets = [];
    this.sparks = [];
    this.flashes = [];
    this.idleFrames = 0;
  }

  public launch(opts: LaunchShellOptions) {
    if (!this.ensureCanvas()) return;

    const palette =
      CINEMA_FIREWORK_PALETTES[
        ((opts.paletteIndex ?? Math.floor(Math.random() * CINEMA_FIREWORK_PALETTES.length)) %
          CINEMA_FIREWORK_PALETTES.length +
          CINEMA_FIREWORK_PALETTES.length) %
          CINEMA_FIREWORK_PALETTES.length
      ];
    const shellType = opts.shellType ?? 'chrysanthemum';
    const scale = opts.scale ?? 1;
    const targetX = this.width * Math.max(0.06, Math.min(0.94, opts.xNorm));
    const targetY = this.height * Math.max(0.1, Math.min(0.55, opts.yNorm));

    if (opts.instant) {
      this.detonate(targetX, targetY, shellType, palette, scale, opts.onBurst);
    } else {
      const startX =
        opts.launchXNorm !== undefined
          ? this.width * opts.launchXNorm
          : targetX + (Math.random() - 0.5) * Math.min(180, this.width * 0.16);
      const startY = this.height + 10;
      const dy = startY - targetY;
      // Ballistic launch velocity so rocket crests right near targetY
      const flightSec = 0.52 + Math.random() * 0.16;
      const gravity = 460;
      const vy = -(dy / flightSec + 0.5 * gravity * flightSec);
      const vx = (targetX - startX) / flightSec;

      this.rockets.push({
        x: startX,
        y: startY,
        prevX: startX,
        prevY: startY,
        vx,
        vy,
        targetY,
        shellType,
        palette,
        scale,
        age: 0,
        onBurst: opts.onBurst,
      });
      opts.onLaunch?.();
    }

    this.idleFrames = 0;
    if (!this.rafId) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public clearAll() {
    this.teardownCanvas();
  }

  private detonate(
    x: number,
    y: number,
    shellType: FireworkShellType,
    palette: FireworkPalette,
    scale: number,
    onBurst?: () => void
  ) {
    // Keep spark count bounded on small mobile screens for silky 60fps
    const isNarrow = this.width < 640;
    const densityMul = isNarrow ? 0.68 : 1;
    const speedScale = (isNarrow ? 0.78 : 1) * scale;

    // Atmospheric radial bloom + subtle crisp expansion ring
    this.flashes.push({
      x,
      y,
      radius: 8,
      maxRadius: (isNarrow ? 95 : 145) * scale,
      life: 0,
      maxLife: 0.34,
      glowColor: palette.glow,
      ringColor: palette.core,
    });

    const pushSpark = (spark: Omit<Spark, 'prevX' | 'prevY' | 'twinklePhase'>) => {
      if (this.sparks.length > (isNarrow ? 750 : 1400)) return;
      this.sparks.push({
        ...spark,
        prevX: spark.x,
        prevY: spark.y,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    };

    if (shellType === 'willow') {
      // Iconic Oscars weeping golden willow — long graceful glowing gold tendrils
      const count = Math.round(92 * densityMul * Math.min(1.25, scale));
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = (115 + Math.random() * 195) * speedScale;
        pushSpark({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          drag: 0.962,
          gravity: 138,
          life: 0,
          maxLife: 1.75 + Math.random() * 0.85,
          size: 1.9 + Math.random() * 1.1,
          color: i % 5 === 0 ? '#FFFDF5' : i % 2 === 0 ? '#FDE68A' : '#E5B454',
          secondaryColor: '#D97706',
          twinkle: true,
        });
      }
      // Hot bright core sparkles
      const coreCount = Math.round(24 * densityMul);
      for (let i = 0; i < coreCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (28 + Math.random() * 75) * speedScale;
        pushSpark({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.93,
          gravity: 75,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.35,
          size: 2.2,
          color: '#FFFFFF',
          twinkle: true,
        });
      }
    } else if (shellType === 'double-ring') {
      // Vibrant outer jewel ring + luminous inner champagne ring
      const outerCount = Math.round(74 * densityMul);
      for (let i = 0; i < outerCount; i++) {
        const angle = (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.06;
        const speed = (200 + Math.random() * 48) * speedScale;
        pushSpark({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.948,
          gravity: 122,
          life: 0,
          maxLife: 1.15 + Math.random() * 0.45,
          size: 2.3 + Math.random() * 0.8,
          color: i % 4 === 0 ? palette.core : palette.primary,
          secondaryColor: palette.secondary,
          twinkle: i % 3 === 0,
        });
      }
      const innerCount = Math.round(42 * densityMul);
      for (let i = 0; i < innerCount; i++) {
        const angle = (Math.PI * 2 * i) / innerCount + (Math.random() - 0.5) * 0.08;
        const speed = (95 + Math.random() * 35) * speedScale;
        pushSpark({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.94,
          gravity: 95,
          life: 0,
          maxLife: 0.85 + Math.random() * 0.35,
          size: 2.0,
          color: palette.secondary,
          secondaryColor: '#FFFBEB',
          twinkle: true,
        });
      }
    } else if (shellType === 'strobe-palm') {
      // Dramatic sweeping golden palm arms + twinkling strobe glitter cloud
      const arms = isNarrow ? 12 : 16;
      for (let a = 0; a < arms; a++) {
        const baseAngle = (Math.PI * 2 * a) / arms + (Math.random() - 0.5) * 0.1;
        for (let k = 0; k < 5; k++) {
          const speed = (100 + k * 42 + Math.random() * 14) * speedScale;
          pushSpark({
            x,
            y,
            vx: Math.cos(baseAngle) * speed,
            vy: Math.sin(baseAngle) * speed,
            drag: 0.954,
            gravity: 145,
            life: 0,
            maxLife: 1.2 + Math.random() * 0.55,
            size: k >= 3 ? 2.6 : 1.8,
            color: k >= 3 ? palette.core : palette.primary,
            secondaryColor: palette.secondary,
            twinkle: true,
          });
        }
      }
      // Shimmering strobe dust
      const glitterCount = Math.round(36 * densityMul);
      for (let i = 0; i < glitterCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (40 + Math.random() * 165) * speedScale;
        pushSpark({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.92,
          gravity: 85,
          life: 0,
          maxLife: 1.35 + Math.random() * 0.6,
          size: 1.7,
          color: '#FFFBEB',
          twinkle: true,
        });
      }
    } else if (shellType === 'crossette') {
      // Heavy finale shell whose comets crack into mini starbursts mid-air!
      const primaryCount = Math.round(24 * densityMul);
      for (let i = 0; i < primaryCount; i++) {
        const angle = (Math.PI * 2 * i) / primaryCount + (Math.random() - 0.5) * 0.14;
        const speed = (175 + Math.random() * 75) * speedScale;
        pushSpark({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.96,
          gravity: 110,
          life: 0,
          maxLife: 0.62 + Math.random() * 0.18,
          splitAtLife: 0.58,
          size: 2.8,
          color: i % 2 === 0 ? palette.core : palette.primary,
          secondaryColor: palette.secondary,
        });
      }
      // Inner fill sparks
      const fillCount = Math.round(32 * densityMul);
      for (let i = 0; i < fillCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (45 + Math.random() * 110) * speedScale;
        pushSpark({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.94,
          gravity: 105,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.35,
          size: 1.8,
          color: palette.secondary,
          twinkle: true,
        });
      }
    } else {
      // Classic lush spherical Chrysanthemum
      const count = Math.round(88 * densityMul * Math.min(1.2, scale));
      for (let i = 0; i < count; i++) {
        // Fibonacci-like radial distribution with organic speed layers for 3D spherical feel
        const angle = Math.random() * Math.PI * 2;
        const shellLayer = Math.pow(Math.random(), 0.42);
        const speed = (65 + shellLayer * 210) * speedScale;
        pushSpark({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          drag: 0.952,
          gravity: 125,
          life: 0,
          maxLife: 1.05 + Math.random() * 0.55,
          size: 1.6 + shellLayer * 1.4,
          color: shellLayer > 0.82 ? palette.core : shellLayer > 0.38 ? palette.primary : palette.secondary,
          secondaryColor: palette.secondary,
          twinkle: shellLayer > 0.65,
        });
      }
    }

    onBurst?.();
  }

  private spawnCrossetteSplit(parent: Spark) {
    const subCount = 5;
    for (let i = 0; i < subCount; i++) {
      const angle = (Math.PI * 2 * i) / subCount + Math.random() * 0.5;
      const speed = 68 + Math.random() * 52;
      this.sparks.push({
        x: parent.x,
        y: parent.y,
        prevX: parent.x,
        prevY: parent.y,
        vx: parent.vx * 0.25 + Math.cos(angle) * speed,
        vy: parent.vy * 0.25 + Math.sin(angle) * speed,
        drag: 0.935,
        gravity: 118,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35,
        size: 1.8,
        color: i % 2 === 0 ? '#FFFDF5' : parent.secondaryColor || parent.color,
        twinkle: true,
        twinklePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private loop = (now: number) => {
    const ctx = this.ctx;
    if (!ctx) {
      this.rafId = 0;
      return;
    }

    const dt = Math.min(0.04, Math.max(0.008, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const frameScale = dt * 60;

    // 1. Fade previous frame transparently (preserves Oscars Red Curtain behind canvas!)
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.19)';
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Draw glowing fireworks using additive light blending
    ctx.globalCompositeOperation = 'lighter';

    // Update & render detonation atmospheric halos
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.flashes.splice(i, 1);
        continue;
      }
      const progress = f.life / f.maxLife;
      const alpha = (1 - progress) * (1 - progress);
      const r = f.radius + (f.maxRadius - f.radius) * Math.pow(progress, 0.5);

      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      grad.addColorStop(0, f.glowColor);
      grad.addColorStop(0.55, 'rgba(229, 180, 84, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle golden shockwave ring right at ignition
      if (progress < 0.55) {
        ctx.globalAlpha = (1 - progress / 0.55) * 0.45;
        ctx.strokeStyle = f.ringColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Update & render launching rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.prevX = r.x;
      r.prevY = r.y;
      r.age += dt;
      r.vy += 460 * dt;
      // Gentle wind sway during climb
      r.vx += Math.sin(r.age * 16 + i) * 14 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;

      // Glowing comet ascent streak
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r.prevX, r.prevY);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();

      // Hot rocket tip
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Emit fine golden launch tail embers
      if (Math.random() < 0.7) {
        this.sparks.push({
          x: r.x + (Math.random() - 0.5) * 2,
          y: r.y + (Math.random() - 0.5) * 2,
          prevX: r.x,
          prevY: r.y,
          vx: (Math.random() - 0.5) * 28 - r.vx * 0.08,
          vy: 25 + Math.random() * 45,
          drag: 0.92,
          gravity: 90,
          life: 0,
          maxLife: 0.24 + Math.random() * 0.16,
          size: 1.25,
          color: '#F5C55B',
          isEmber: true,
          twinklePhase: 0,
        });
      }

      if (r.y <= r.targetY || r.vy >= -25) {
        this.detonate(r.x, r.y, r.shellType, r.palette, r.scale, r.onBurst);
        this.rockets.splice(i, 1);
      }
    }

    // Update & render sparks
    ctx.lineCap = 'round';
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.prevX = s.x;
      s.prevY = s.y;
      s.life += dt;

      if (s.life >= s.maxLife) {
        if (s.splitAtLife) {
          this.spawnCrossetteSplit(s);
        }
        this.sparks.splice(i, 1);
        continue;
      }

      const dragFactor = Math.pow(s.drag, frameScale);
      s.vx *= dragFactor;
      s.vy = s.vy * dragFactor + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const progress = s.life / s.maxLife;
      let alpha = progress < 0.12 ? 1 : Math.pow(1 - (progress - 0.12) / 0.88, 1.35);

      // Authentic high-frequency strobe shimmer on glittering sparks
      if (s.twinkle && progress > 0.35) {
        const flicker = 0.55 + 0.45 * Math.sin(now * 0.038 + s.twinklePhase);
        alpha *= flicker;
      }

      const strokeColor =
        s.secondaryColor && progress > 0.55 ? s.secondaryColor : s.color;

      // Incandescent streak from previous frame to current frame
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = Math.max(0.65, s.size * (1 - progress * 0.45));
      ctx.beginPath();
      ctx.moveTo(s.prevX, s.prevY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      // Bright incandescent head point on primary stars
      if (!s.isEmber && progress < 0.65) {
        ctx.fillStyle = progress < 0.18 ? '#FFFFFF' : strokeColor;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;

    // Auto-teardown canvas cleanly once all trails have fully faded out
    if (
      this.rockets.length === 0 &&
      this.sparks.length === 0 &&
      this.flashes.length === 0
    ) {
      this.idleFrames += 1;
      if (this.idleFrames > 32) {
        this.teardownCanvas();
        return;
      }
    } else {
      this.idleFrames = 0;
    }

    this.rafId = requestAnimationFrame(this.loop);
  };
}

let sharedEngine: FireworksEngine | null = null;

export function getFireworksEngine(): FireworksEngine {
  if (!sharedEngine) {
    sharedEngine = new FireworksEngine();
  }
  return sharedEngine;
}
