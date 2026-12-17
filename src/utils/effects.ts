import {
  getFireworksEngine,
  type FireworkShellType,
} from './fireworksEngine';

const GOLD_PALETTE = ['#E5B454', '#F8D878', '#F4F1EA', '#34D399', '#F59E0B'];

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// Lazily load canvas-confetti only when celebratory confetti cannons fire
type ConfettiFn = typeof import('canvas-confetti');
let confettiLoader: Promise<ConfettiFn> | null = null;
function loadConfetti(): Promise<ConfettiFn> {
  if (!confettiLoader) {
    confettiLoader = import('canvas-confetti').then(
      (m) => ((m as unknown as { default?: ConfettiFn }).default ?? m) as ConfettiFn
    );
  }
  return confettiLoader;
}

/**
 * Triggers celebratory real aerial pyrotechnics + golden confetti ribbons
 * when revealing the right answer.
 */
export function triggerAnswerRevealEffects(
  variant: 'host' | 'correct' | 'subtle' = 'host'
): () => void {
  if (prefersReducedMotion()) return () => {};

  const timers: Array<ReturnType<typeof setTimeout>> = [];
  let cancelled = false;
  const engine = getFireworksEngine();

  if (variant === 'subtle') {
    engine.launch({
      xNorm: 0.5,
      yNorm: 0.34,
      shellType: 'chrysanthemum',
      paletteIndex: 0,
      scale: 0.62,
      instant: true,
    });
    return () => {};
  }

  // Subtle metallic side confetti ribbons (lazy-loaded so zero initial bundle cost)
  void loadConfetti().then((confetti) => {
    if (cancelled) return;
    confetti({
      particleCount: 28,
      angle: 60,
      spread: 52,
      startVelocity: 40,
      origin: { x: 0.04, y: 0.74 },
      colors: GOLD_PALETTE,
      disableForReducedMotion: true,
    });
    confetti({
      particleCount: 28,
      angle: 120,
      spread: 52,
      startVelocity: 40,
      origin: { x: 0.96, y: 0.74 },
      colors: GOLD_PALETTE,
      disableForReducedMotion: true,
    });
  });

  // Crisp twin incandescent aerial bursts
  timers.push(
    setTimeout(() => {
      if (cancelled) return;
      engine.launch({
        xNorm: 0.24,
        yNorm: 0.26,
        shellType: 'double-ring',
        paletteIndex: 2,
        scale: 0.85,
        instant: true,
      });
    }, 130)
  );

  timers.push(
    setTimeout(() => {
      if (cancelled) return;
      engine.launch({
        xNorm: 0.76,
        yNorm: 0.23,
        shellType: 'willow',
        paletteIndex: 0,
        scale: 0.88,
        instant: true,
      });
    }, 360)
  );

  return () => {
    cancelled = true;
    timers.forEach((t) => clearTimeout(t));
  };
}

/**
 * Launches a single interactive celebratory firework shell at a clicked/tapped screen point.
 */
export function launchInteractiveFirework(
  xNorm: number,
  yNorm: number,
  onBurst?: () => void,
  onLaunch?: () => void
): void {
  if (prefersReducedMotion()) return;
  const types: FireworkShellType[] = [
    'willow',
    'double-ring',
    'chrysanthemum',
    'strobe-palm',
    'crossette',
  ];
  const shellType = types[Math.floor(Math.random() * types.length)];
  getFireworksEngine().launch({
    xNorm,
    yNorm: Math.max(0.12, Math.min(0.46, yNorm)),
    shellType,
    scale: 0.95 + Math.random() * 0.25,
    onLaunch,
    onBurst,
  });
}

/**
 * Grand Oscars-gala multi-wave pyrotechnics spectacle & golden confetti cannons
 * for the Final Podium. Features realistic rocket ascents, weeping golden willows,
 * dual-ring jewel peonies, strobe palms, and multi-break crossettes synced to the
 * 7.5-second Awards Victory Fanfare.
 */
export function startWinnerFireworks(
  onFireworkBurst?: (intensity?: number) => void,
  onFireworkLaunch?: () => void
): () => void {
  if (prefersReducedMotion()) return () => {};

  const timers: Array<ReturnType<typeof setTimeout>> = [];
  let cancelled = false;
  const engine = getFireworksEngine();

  const schedule = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      if (!cancelled) fn();
    }, ms);
    timers.push(id);
  };

  const fireSideCannons = (count = 46) => {
    void loadConfetti().then((confetti) => {
      if (cancelled) return;
      confetti({
        particleCount: count,
        angle: 62,
        spread: 58,
        startVelocity: 52,
        origin: { x: 0.02, y: 0.86 },
        colors: ['#E5B454', '#FDE68A', '#F4F1EA', '#D69262'],
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: count,
        angle: 118,
        spread: 58,
        startVelocity: 52,
        origin: { x: 0.98, y: 0.86 },
        colors: ['#E5B454', '#FDE68A', '#F4F1EA', '#C0C7D6'],
        disableForReducedMotion: true,
      });
    });
  };

  // Opening Golden Confetti Cannons + Immediate Center Oscars Gold Willow
  fireSideCannons(52);
  schedule(() => {
    engine.launch({
      xNorm: 0.5,
      yNorm: 0.22,
      launchXNorm: 0.5,
      shellType: 'willow',
      paletteIndex: 0,
      scale: 1.15,
      onLaunch: onFireworkLaunch,
      onBurst: () => onFireworkBurst?.(1.1),
    });
  }, 60);

  // Choreographed pyrotechnic waves synced with the 7-second victory fanfare
  // (Rockets climb for ~550ms before detonating at musical accents)
  const waves: Array<{
    ms: number;
    x: number;
    y: number;
    launchX?: number;
    type: FireworkShellType;
    palette: number;
    scale: number;
    intensity?: number;
  }> = [
    // Opening alternating arcs
    { ms: 380, x: 0.2, y: 0.26, launchX: 0.14, type: 'double-ring', palette: 1, scale: 1.0, intensity: 0.95 },
    { ms: 900, x: 0.8, y: 0.24, launchX: 0.86, type: 'chrysanthemum', palette: 3, scale: 1.0, intensity: 0.95 },
    { ms: 1420, x: 0.34, y: 0.18, launchX: 0.28, type: 'strobe-palm', palette: 0, scale: 1.08, intensity: 1.0 },
    { ms: 1940, x: 0.67, y: 0.21, launchX: 0.72, type: 'double-ring', palette: 2, scale: 1.02, intensity: 0.95 },

    // Climax Triple-Break Barrage (detonates right on the 3.05s High C6 brass climax!)
    { ms: 2480, x: 0.5, y: 0.18, launchX: 0.5, type: 'crossette', palette: 0, scale: 1.25, intensity: 1.2 },
    { ms: 2660, x: 0.18, y: 0.28, launchX: 0.12, type: 'willow', palette: 0, scale: 1.05, intensity: 1.0 },
    { ms: 2820, x: 0.82, y: 0.28, launchX: 0.88, type: 'willow', palette: 1, scale: 1.05, intensity: 1.0 },

    // Mid-fanfare shimmering weave
    { ms: 3780, x: 0.29, y: 0.22, launchX: 0.24, type: 'double-ring', palette: 4, scale: 1.0, intensity: 0.92 },
    { ms: 4320, x: 0.72, y: 0.2, launchX: 0.78, type: 'strobe-palm', palette: 5, scale: 1.08, intensity: 0.98 },

    // Grand Finale Salvo (detonates on the 5.55s Final Resolution Chord!)
    { ms: 4980, x: 0.5, y: 0.17, launchX: 0.5, type: 'crossette', palette: 0, scale: 1.3, intensity: 1.25 },
    { ms: 5150, x: 0.22, y: 0.24, launchX: 0.15, type: 'double-ring', palette: 1, scale: 1.1, intensity: 1.05 },
    { ms: 5300, x: 0.78, y: 0.24, launchX: 0.85, type: 'double-ring', palette: 3, scale: 1.1, intensity: 1.05 },
    { ms: 5600, x: 0.38, y: 0.19, launchX: 0.35, type: 'willow', palette: 0, scale: 1.2, intensity: 1.1 },
    { ms: 5780, x: 0.62, y: 0.19, launchX: 0.65, type: 'willow', palette: 5, scale: 1.2, intensity: 1.1 },

    // Graceful Encore Curtain-Call Gold Willows
    { ms: 6650, x: 0.3, y: 0.23, launchX: 0.25, type: 'strobe-palm', palette: 0, scale: 1.05, intensity: 0.9 },
    { ms: 7150, x: 0.7, y: 0.22, launchX: 0.75, type: 'willow', palette: 0, scale: 1.15, intensity: 0.95 },
  ];

  waves.forEach((w) => {
    schedule(() => {
      engine.launch({
        xNorm: w.x,
        yNorm: w.y,
        launchXNorm: w.launchX,
        shellType: w.type,
        paletteIndex: w.palette,
        scale: w.scale,
        onLaunch: onFireworkLaunch,
        onBurst: () => onFireworkBurst?.(w.intensity ?? 1),
      });
    }, w.ms);
  });

  // Extra metallic golden confetti bursts at climax & grand finale
  schedule(() => fireSideCannons(48), 3040);
  schedule(() => fireSideCannons(58), 5540);

  return () => {
    cancelled = true;
    timers.forEach((t) => clearTimeout(t));
    engine.clearAll();
  };
}
