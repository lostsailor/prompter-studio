import { useCallback, useEffect, useRef, useState } from 'react';
import { playCountdownBeep } from '../utils/audio';

interface UsePrompterEngineOptions {
  speed: number;
  fontSize: number;
  countdownSec: number;
  countdownBeep: boolean;
}

export function computePixelsPerSecond(speed: number, fontSize: number): number {
  const safeSpeed = Math.max(1, Math.min(100, speed));
  const fontScale = Math.max(0.5, fontSize / 56);
  return Math.pow(safeSpeed / 10, 1.45) * 14 * fontScale;
}

export function usePrompterEngine({
  speed,
  fontSize,
  countdownSec,
  countdownBeep,
}: UsePrompterEngineOptions) {
  const [scrollY, setScrollY] = useState(0);
  const [maxScrollY, setMaxScrollYState] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const scrollYRef = useRef(0);
  const maxScrollYRef = useRef(1);
  const isPlayingRef = useRef(false);
  const speedRef = useRef(speed);
  const fontSizeRef = useRef(fontSize);
  const countdownTimerRef = useRef<number | null>(null);
  const voiceTargetYRef = useRef<number | null>(null);

  speedRef.current = speed;
  fontSizeRef.current = fontSize;

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdownValue(null);
  }, []);

  const setMaxScrollY = useCallback((nextMax: number) => {
    const safeMax = Math.max(1, nextMax);
    maxScrollYRef.current = safeMax;
    setMaxScrollYState(safeMax);
    if (scrollYRef.current > safeMax) {
      scrollYRef.current = safeMax;
      setScrollY(safeMax);
    }
  }, []);

  const scrollToY = useCallback((nextY: number) => {
    voiceTargetYRef.current = null;
    const clamped = Math.max(0, Math.min(maxScrollYRef.current, nextY));
    scrollYRef.current = clamped;
    setScrollY(clamped);
  }, []);

  const scrollToProgress = useCallback(
    (progress: number) => {
      const clampedP = Math.max(0, Math.min(1, progress));
      scrollToY(clampedP * maxScrollYRef.current);
    },
    [scrollToY]
  );

  const smoothFollowProgress = useCallback((progress: number) => {
    const clampedP = Math.max(0, Math.min(1, progress));
    const target = clampedP * maxScrollYRef.current;
    // Only advance forward smoothly unless target jumps significantly
    if (target > scrollYRef.current || Math.abs(target - scrollYRef.current) > 200) {
      voiceTargetYRef.current = target;
    }
  }, []);

  const nudge = useCallback(
    (deltaPx: number) => {
      scrollToY(scrollYRef.current + deltaPx);
    },
    [scrollToY]
  );

  const startImmediate = useCallback(() => {
    clearCountdown();
    if (scrollYRef.current >= maxScrollYRef.current - 1) {
      scrollYRef.current = 0;
      setScrollY(0);
    }
    isPlayingRef.current = true;
    setIsPlaying(true);
  }, [clearCountdown]);

  const pause = useCallback(() => {
    clearCountdown();
    isPlayingRef.current = false;
    setIsPlaying(false);
  }, [clearCountdown]);

  const play = useCallback(
    (skipCountdown = false) => {
      if (isPlayingRef.current || countdownTimerRef.current !== null) return;

      const shouldCountdown =
        !skipCountdown && countdownSec > 0 && scrollYRef.current < 80;

      if (!shouldCountdown) {
        startImmediate();
        return;
      }

      let remaining = countdownSec;
      setCountdownValue(remaining);
      if (countdownBeep) playCountdownBeep(false);

      countdownTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearCountdown();
          if (countdownBeep) playCountdownBeep(true);
          startImmediate();
        } else {
          setCountdownValue(remaining);
          if (countdownBeep) playCountdownBeep(false);
        }
      }, 1000);
    },
    [clearCountdown, countdownBeep, countdownSec, startImmediate]
  );

  const togglePlay = useCallback(() => {
    if (isPlayingRef.current || countdownTimerRef.current !== null) {
      pause();
    } else {
      play();
    }
  }, [pause, play]);

  const reset = useCallback(() => {
    pause();
    voiceTargetYRef.current = null;
    scrollYRef.current = 0;
    setScrollY(0);
    setElapsedMs(0);
  }, [pause]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      let nextY = scrollYRef.current;
      let changed = false;

      if (voiceTargetYRef.current !== null) {
        const diff = voiceTargetYRef.current - nextY;
        if (Math.abs(diff) < 0.8) {
          nextY = voiceTargetYRef.current;
          voiceTargetYRef.current = null;
        } else {
          nextY += diff * Math.min(1, dt * 6.5);
        }
        changed = true;
      }

      if (isPlayingRef.current) {
        const pxPerSec = computePixelsPerSecond(speedRef.current, fontSizeRef.current);
        nextY += pxPerSec * dt;
        setElapsedMs((prev) => prev + dt * 1000);

        if (nextY >= maxScrollYRef.current) {
          nextY = maxScrollYRef.current;
          isPlayingRef.current = false;
          setIsPlaying(false);
        }
        changed = true;
      }

      if (changed) {
        const clamped = Math.max(0, Math.min(maxScrollYRef.current, nextY));
        scrollYRef.current = clamped;
        setScrollY(clamped);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      clearCountdown();
    };
  }, [clearCountdown]);

  const progress = maxScrollY > 0 ? Math.min(1, Math.max(0, scrollY / maxScrollY)) : 0;

  return {
    scrollY,
    maxScrollY,
    progress,
    isPlaying,
    countdownValue,
    elapsedMs,
    setMaxScrollY,
    play,
    pause,
    togglePlay,
    reset,
    scrollToY,
    scrollToProgress,
    smoothFollowProgress,
    nudge,
  };
}
