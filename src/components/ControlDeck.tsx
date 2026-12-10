import React, { useRef } from 'react';
import {
  FlipHorizontal2,
  FlipVertical2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipBack,
  SkipForward,
  Timer,
} from 'lucide-react';
import { CountdownOption, PrompterSettings } from '../types/prompter';
import { speedToWpm } from '../utils/textUtils';

interface ControlDeckProps {
  isPlaying: boolean;
  countdownValue: number | null;
  progress: number;
  cuePositions: number[];
  settings: PrompterSettings;
  onTogglePlay: () => void;
  onReset: () => void;
  onSeekProgress: (p: number) => void;
  onPrevCue: () => void;
  onNextCue: () => void;
  onUpdateSettings: (patch: Partial<PrompterSettings>) => void;
}

const COUNTDOWN_CYCLE: CountdownOption[] = [0, 3, 5, 10];

export const ControlDeck: React.FC<ControlDeckProps> = ({
  isPlaying,
  countdownValue,
  progress,
  cuePositions,
  settings,
  onTogglePlay,
  onReset,
  onSeekProgress,
  onPrevCue,
  onNextCue,
  onUpdateSettings,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const handleSeekFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = (clientX - rect.left) / Math.max(1, rect.width);
    onSeekProgress(Math.max(0, Math.min(1, ratio)));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    handleSeekFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    handleSeekFromClientX(e.clientX);
  };

  const cycleCountdown = () => {
    const idx = COUNTDOWN_CYCLE.indexOf(settings.countdownSec);
    const next = COUNTDOWN_CYCLE[(idx + 1) % COUNTDOWN_CYCLE.length];
    onUpdateSettings({ countdownSec: next });
  };

  const pct = Math.round(progress * 100);

  return (
    <footer className="shrink-0 border-t border-zinc-800/90 bg-zinc-950/95 backdrop-blur-md">
      {/* Top Interactive Scrubber Bar with Cue Ticks */}
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        title="İlerleme Çubuğu (Tıkla veya Sürükle)"
        className="group relative h-3 w-full cursor-pointer bg-zinc-900"
      >
        <div
          className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
        {cuePositions.map((pos, idx) => (
          <span
            key={idx}
            title={`Bölüm ${idx + 1}`}
            className="absolute top-0 bottom-0 w-0.5 bg-amber-300/80"
            style={{ left: `${pos * 100}%` }}
          />
        ))}
        <div
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zinc-950 bg-amber-400 opacity-0 shadow transition-opacity group-hover:opacity-100"
          style={{ left: `${pct}%` }}
        />
      </div>

      {/* Main Broadcast Deck */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        {/* Left: Transport Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onReset}
            title="Başa Sar (R)"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onPrevCue}
            disabled={cuePositions.length === 0}
            title="Önceki Bölüm ([)"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:text-white disabled:opacity-40"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            title="Başlat / Duraklat (Space)"
            className={`flex h-11 min-w-[126px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold shadow-lg transition ${
              isPlaying || countdownValue !== null
                ? 'bg-red-600 text-white hover:bg-red-500 shadow-red-600/20'
                : 'bg-amber-500 text-zinc-950 hover:bg-amber-400 shadow-amber-500/20'
            }`}
          >
            {isPlaying || countdownValue !== null ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                <span>{countdownValue !== null ? `İptal (${countdownValue})` : 'Duraklat'}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Başlat</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNextCue}
            disabled={cuePositions.length === 0}
            title="Sonraki Bölüm (])"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:text-white disabled:opacity-40"
          >
            <SkipForward className="h-4 w-4" />
          </button>

          <span className="ml-1 hidden sm:inline-block font-mono text-xs text-zinc-400">
            %{pct}
          </span>
        </div>

        {/* Center: Speed & Font Size Quick Sliders */}
        <div className="flex flex-1 flex-wrap items-center justify-center gap-5 max-w-2xl">
          {/* Speed */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-400">Hız</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ speed: Math.max(1, settings.speed - 2) })}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            >
              <Minus className="h-3 w-3" />
            </button>
            <input
              type="range"
              min={1}
              max={100}
              value={settings.speed}
              onChange={(e) => onUpdateSettings({ speed: Number(e.target.value) })}
              className="w-28 sm:w-36 accent-amber-500 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => onUpdateSettings({ speed: Math.min(100, settings.speed + 2) })}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
            >
              <Plus className="h-3 w-3" />
            </button>
            <div className="w-20 font-mono text-xs text-zinc-200">
              {settings.speed}{' '}
              <span className="text-[10px] text-zinc-500">({speedToWpm(settings.speed)} wpm)</span>
            </div>
          </div>

          {/* Font Size */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-zinc-400">Punto</span>
            <input
              type="range"
              min={20}
              max={140}
              value={settings.fontSize}
              onChange={(e) => onUpdateSettings({ fontSize: Number(e.target.value) })}
              className="w-24 sm:w-32 accent-amber-500 cursor-pointer"
            />
            <span className="w-11 font-mono text-xs text-zinc-200">{settings.fontSize}px</span>
          </div>
        </div>

        {/* Right: Quick Optical & Countdown Toggles */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onUpdateSettings({ mirrorX: !settings.mirrorX })}
            title="Yatay Ayna (M)"
            className={`flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
              settings.mirrorX
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            <FlipHorizontal2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Ayna X</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ mirrorY: !settings.mirrorY })}
            title="Dikey Ayna (V)"
            className={`flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
              settings.mirrorY
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
            }`}
          >
            <FlipVertical2 className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Ayna Y</span>
          </button>

          <button
            type="button"
            onClick={cycleCountdown}
            title="Geri Sayım Süresi"
            className={`flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition ${
              settings.countdownSec > 0
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span>{settings.countdownSec}sn</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
