import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlipHorizontal2, FlipVertical2, Maximize2, Pause, Play, RotateCcw } from 'lucide-react';
import { DEFAULT_SCRIPTS, DEFAULT_SETTINGS } from '../data/defaultScripts';
import { computePixelsPerSecond } from '../hooks/usePrompterEngine';
import { PrompterSettings, ScriptItem, SyncCommand, SyncMessage } from '../types/prompter';
import { loadActiveScriptId, loadScripts, loadSettings } from '../utils/storage';
import { createSyncChannel } from '../utils/syncChannel';
import { PrompterStage } from './PrompterStage';

export const OutputWindow: React.FC = () => {
  const initialScripts = useMemo(() => loadScripts(), []);
  const initialActiveId = useMemo(() => loadActiveScriptId(initialScripts), [initialScripts]);

  const [script, setScript] = useState<ScriptItem>(
    () => initialScripts.find((s) => s.id === initialActiveId) ?? DEFAULT_SCRIPTS[0]
  );
  const [settings, setSettings] = useState<PrompterSettings>(() => loadSettings());
  const [isPlaying, setIsPlaying] = useState(false);
  const [countdownValue, setCountdownValue] = useState<number | null>(null);
  const [scrollY, setScrollY] = useState(0);
  const [maxScrollY, setMaxScrollY] = useState(1);
  const [connected, setConnected] = useState(false);
  const [hudVisible, setHudVisible] = useState(true);

  const scrollYRef = useRef(0);
  const maxScrollYRef = useRef(1);
  const isPlayingRef = useRef(false);
  const settingsRef = useRef(settings);
  const senderIdRef = useRef(`output-${Math.random().toString(36).slice(2, 8)}`);
  const syncRef = useRef<ReturnType<typeof createSyncChannel> | null>(null);

  settingsRef.current = settings;
  isPlayingRef.current = isPlaying;

  const sendCommand = useCallback((command: SyncCommand) => {
    syncRef.current?.post({
      kind: 'COMMAND',
      command,
      senderId: senderIdRef.current,
    });
  }, []);

  // BroadcastChannel Listener + Request State on Mount
  useEffect(() => {
    let receivedState = false;

    const channel = createSyncChannel((msg: SyncMessage) => {
      if (msg.senderId === senderIdRef.current) return;

      if (msg.kind === 'FULL_STATE') {
        receivedState = true;
        setConnected(true);
        setScript(msg.payload.script);
        setSettings(msg.payload.settings);
        setIsPlaying(msg.payload.isPlaying);
        setCountdownValue(msg.payload.countdownValue);
        const targetY = msg.payload.progress * maxScrollYRef.current;
        scrollYRef.current = targetY;
        setScrollY(targetY);
      } else if (msg.kind === 'SYNC_SCROLL') {
        receivedState = true;
        setConnected(true);
        setIsPlaying(msg.isPlaying);
        setCountdownValue(msg.countdownValue);

        const targetY = msg.progress * maxScrollYRef.current;
        const drift = Math.abs(targetY - scrollYRef.current);
        // Reconcile smoothly if drift exceeds threshold or when paused
        if (!msg.isPlaying || drift > 28) {
          scrollYRef.current = targetY;
          setScrollY(targetY);
        }
      } else if (msg.kind === 'HEARTBEAT' && msg.role === 'controller') {
        setConnected(true);
      }
    });

    syncRef.current = channel;
    channel.post({ kind: 'REQUEST_STATE', senderId: senderIdRef.current });

    const retryTimer = window.setTimeout(() => {
      if (!receivedState) {
        channel.post({ kind: 'REQUEST_STATE', senderId: senderIdRef.current });
      }
    }, 300);

    const hbTimer = window.setInterval(() => {
      channel.post({ kind: 'HEARTBEAT', role: 'output', senderId: senderIdRef.current });
    }, 2000);

    return () => {
      window.clearTimeout(retryTimer);
      window.clearInterval(hbTimer);
      channel.close();
    };
  }, []);

  // Smooth local 60fps interpolation while playing
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        const pxPerSec = computePixelsPerSecond(
          settingsRef.current.speed,
          settingsRef.current.fontSize
        );
        const nextY = Math.min(maxScrollYRef.current, scrollYRef.current + pxPerSec * dt);
        scrollYRef.current = nextY;
        setScrollY(nextY);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Auto-hide minimal HUD after 2 seconds of inactivity
  useEffect(() => {
    let hideTimer = window.setTimeout(() => setHudVisible(false), 2000);

    const onMouseMove = () => {
      setHudVisible(true);
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setHudVisible(false), 2000);
    };

    window.addEventListener('mousemove', onMouseMove);
    return () => {
      window.clearTimeout(hideTimer);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  // Keyboard shortcuts forwarded to controller
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        sendCommand({ type: 'TOGGLE_PLAY' });
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => undefined);
        } else {
          document.documentElement.requestFullscreen().catch(() => undefined);
        }
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        sendCommand({ type: 'SET_MIRROR', axis: 'x' });
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        sendCommand({ type: 'SET_MIRROR', axis: 'y' });
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        sendCommand({ type: 'RESET' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        sendCommand({ type: 'ADJUST_SPEED', delta: 3 });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        sendCommand({ type: 'ADJUST_SPEED', delta: -3 });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sendCommand]);

  const handleMaxScrollChange = useCallback(
    (nextMax: number) => {
      const prevProgress = maxScrollYRef.current > 0 ? scrollYRef.current / maxScrollYRef.current : 0;
      maxScrollYRef.current = nextMax;
      setMaxScrollY(nextMax);
      const nextY = prevProgress * nextMax;
      scrollYRef.current = nextY;
      setScrollY(nextY);
    },
    []
  );

  const handleNudge = useCallback(
    (deltaPx: number) => {
      const nextY = Math.max(0, Math.min(maxScrollY, scrollYRef.current + deltaPx));
      scrollYRef.current = nextY;
      setScrollY(nextY);
      sendCommand({ type: 'JUMP_PROGRESS', progress: nextY / Math.max(1, maxScrollY) });
    },
    [maxScrollY, sendCommand]
  );

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      document.documentElement.requestFullscreen().catch(() => undefined);
    }
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      <PrompterStage
        htmlContent={script.content}
        settings={settings ?? DEFAULT_SETTINGS}
        scrollY={scrollY}
        countdownValue={countdownValue}
        onMaxScrollChange={handleMaxScrollChange}
        onNudge={handleNudge}
        onTogglePlay={() => sendCommand({ type: 'TOGGLE_PLAY' })}
      />

      {/* Minimal Auto-Hiding Hover HUD */}
      <div
        className={`fixed top-4 right-4 z-30 flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-950/85 p-1.5 shadow-2xl backdrop-blur-md transition-opacity duration-300 ${
          hudVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <span
          className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold ${
            connected ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
            }`}
          />
          {connected ? 'Senkron' : 'Bağlanıyor'}
        </span>

        <button
          type="button"
          onClick={() => sendCommand({ type: 'TOGGLE_PLAY' })}
          title="Başlat / Duraklat (Space)"
          className="rounded-lg bg-zinc-800 p-2 text-zinc-100 hover:bg-zinc-700"
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={() => sendCommand({ type: 'RESET' })}
          title="Başa Sar (R)"
          className="rounded-lg bg-zinc-800 p-2 text-zinc-200 hover:bg-zinc-700"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => sendCommand({ type: 'SET_MIRROR', axis: 'x' })}
          title="Yatay Ayna (M)"
          className={`rounded-lg p-2 ${
            settings.mirrorX ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-200'
          }`}
        >
          <FlipHorizontal2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => sendCommand({ type: 'SET_MIRROR', axis: 'y' })}
          title="Dikey Ayna (V)"
          className={`rounded-lg p-2 ${
            settings.mirrorY ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-200'
          }`}
        >
          <FlipVertical2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title="Tam Ekran (F)"
          className="rounded-lg bg-zinc-800 p-2 text-zinc-200 hover:bg-zinc-700"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
