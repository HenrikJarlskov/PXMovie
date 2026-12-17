import { useEffect } from 'react';

/**
 * Keeps the device screen awake while `enabled` is true (e.g. during a live quiz).
 *
 * Strategy:
 * 1. Uses the native Screen Wake Lock API (`navigator.wakeLock.request('screen')`)
 *    when available (modern iOS Safari 16.4+, Android Chrome, Edge, Samsung Internet).
 * 2. Automatically re-acquires the wake lock on `visibilitychange` (returning to the tab)
 *    and on user interaction (`pointerdown` / `touchstart` / `keydown`) if initial
 *    acquisition required a gesture.
 * 3. Falls back silently to a lightweight, muted, offscreen `playsInline` canvas-stream
 *    `<video>` keep-awake element on older mobile browsers where Wake Lock is unavailable
 *    or blocked by iframe Permissions-Policy.
 * 4. Releases all locks and tears down listeners immediately when disabled or unmounted.
 */
export function useScreenWakeLock(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    let disposed = false;
    let sentinel: WakeLockSentinel | null = null;
    let acquiring = false;

    // Fallback silent canvas-stream video for browsers without Wake Lock API or blocked by policy
    let fallbackVideo: HTMLVideoElement | null = null;
    let fallbackStream: MediaStream | null = null;
    let fallbackDrawInterval: ReturnType<typeof setInterval> | null = null;

    const stopFallbackVideo = () => {
      if (fallbackDrawInterval) {
        clearInterval(fallbackDrawInterval);
        fallbackDrawInterval = null;
      }
      if (fallbackVideo) {
        try {
          fallbackVideo.pause();
          fallbackVideo.srcObject = null;
          fallbackVideo.remove();
        } catch {
          // Ignore teardown errors
        }
        fallbackVideo = null;
      }
      if (fallbackStream) {
        try {
          fallbackStream.getTracks().forEach((t) => t.stop());
        } catch {
          // Ignore teardown errors
        }
        fallbackStream = null;
      }
    };

    const startFallbackVideo = () => {
      if (disposed || fallbackVideo || document.visibilityState !== 'visible') return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 2;
        canvas.height = 2;
        const ctx = canvas.getContext('2d');
        if (!ctx || typeof canvas.captureStream !== 'function') return;

        let tick = 0;
        const drawPixel = () => {
          tick = (tick + 1) % 2;
          ctx.fillStyle = tick === 0 ? '#0D0F14' : '#0E1015';
          ctx.fillRect(0, 0, 2, 2);
        };
        drawPixel();

        const stream = canvas.captureStream(1);
        const video = document.createElement('video');
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.setAttribute('muted', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('aria-hidden', 'true');
        video.tabIndex = -1;
        video.style.position = 'fixed';
        video.style.width = '1px';
        video.style.height = '1px';
        video.style.opacity = '0.001';
        video.style.pointerEvents = 'none';
        video.style.bottom = '0';
        video.style.right = '0';
        video.srcObject = stream;

        document.body.appendChild(video);
        fallbackStream = stream;
        fallbackVideo = video;

        fallbackDrawInterval = setInterval(drawPixel, 8000);

        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Autoplay blocked before user gesture; tear down so next touch gesture retries cleanly
            stopFallbackVideo();
          });
        }
      } catch {
        stopFallbackVideo();
      }
    };

    const handleSentinelRelease = () => {
      sentinel = null;
      if (!disposed && document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };

    const requestWakeLock = async () => {
      if (disposed || acquiring || document.visibilityState !== 'visible') return;
      if (sentinel && !sentinel.released) return;

      const wakeLockApi = navigator.wakeLock;
      if (!wakeLockApi || typeof wakeLockApi.request !== 'function') {
        startFallbackVideo();
        return;
      }

      acquiring = true;
      try {
        const nextSentinel = await wakeLockApi.request('screen');
        if (disposed) {
          nextSentinel.release().catch(() => {});
          return;
        }
        sentinel = nextSentinel;
        sentinel.addEventListener('release', handleSentinelRelease);
        // Native wake lock succeeded — no fallback video needed
        stopFallbackVideo();
      } catch {
        // Wake Lock API rejected (e.g., iframe Permissions-Policy or gesture needed) — use fallback
        if (!disposed) {
          startFallbackVideo();
        }
      } finally {
        acquiring = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };

    const handleUserGesture = () => {
      if ((!sentinel || sentinel.released) && !fallbackVideo) {
        void requestWakeLock();
      } else if (fallbackVideo && fallbackVideo.paused) {
        fallbackVideo.play().catch(() => {});
      }
    };

    // Attempt immediately on mount / enable
    void requestWakeLock();

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);
    window.addEventListener('pointerdown', handleUserGesture, { passive: true });
    window.addEventListener('touchstart', handleUserGesture, { passive: true });
    window.addEventListener('keydown', handleUserGesture, { passive: true });

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      window.removeEventListener('pointerdown', handleUserGesture);
      window.removeEventListener('touchstart', handleUserGesture);
      window.removeEventListener('keydown', handleUserGesture);

      if (sentinel) {
        sentinel.removeEventListener('release', handleSentinelRelease);
        sentinel.release().catch(() => {});
        sentinel = null;
      }
      stopFallbackVideo();
    };
  }, [enabled]);
}
