import React from 'react';
import {
  Camera,
  ExternalLink,
  Gamepad2,
  HelpCircle,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorPlay,
  PanelLeft,
  Radio,
  Settings,
  Video,
} from 'lucide-react';
import { ViewMode } from '../types/prompter';
import { formatClock, formatShortTime } from '../utils/textUtils';

interface HeaderBarProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  isPlaying: boolean;
  countdownValue: number | null;
  elapsedMs: number;
  remainingSec: number;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  settingsOpen: boolean;
  onToggleSettings: () => void;
  onOpenOutputWindow: () => void;
  outputConnected: boolean;
  voiceEnabled: boolean;
  micLevel: number;
  onToggleVoice: () => void;
  cameraEnabled: boolean;
  isRecording: boolean;
  recordSeconds: number;
  onToggleCamera: () => void;
  onToggleRecording: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onOpenShortcuts: () => void;
  gamepadName: string | null;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  viewMode,
  onChangeViewMode,
  isPlaying,
  countdownValue,
  elapsedMs,
  remainingSec,
  sidebarOpen,
  onToggleSidebar,
  settingsOpen,
  onToggleSettings,
  onOpenOutputWindow,
  outputConnected,
  voiceEnabled,
  micLevel,
  onToggleVoice,
  cameraEnabled,
  isRecording,
  recordSeconds,
  onToggleCamera,
  onToggleRecording,
  isFullscreen,
  onToggleFullscreen,
  onOpenShortcuts,
  gamepadName,
}) => {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-800/90 bg-zinc-950/95 px-3 backdrop-blur-md">
      {/* Left: Brand + Sidebar Toggle + ON-AIR Pill */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          title="Senaryo ve Bölüm Paneli"
          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
            sidebarOpen
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
          }`}
        >
          <PanelLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-zinc-950 shadow-sm shadow-amber-500/20">
            <MonitorPlay className="h-4 w-4" />
          </div>
          <div className="hidden sm:block leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-zinc-100">
                Prompter Studio
              </span>
              {isPlaying ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-red-400 ring-1 ring-red-500/40">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                  YAYINDA
                </span>
              ) : countdownValue !== null ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-300 ring-1 ring-amber-500/40">
                  BAŞLIYOR {countdownValue}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-zinc-400">
                  HAZIR
                </span>
              )}
            </div>
          </div>
        </div>

        {gamepadName && (
          <div
            title={`Kumanda Bağlı: ${gamepadName}`}
            className="hidden xl:inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-300"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>Kumanda</span>
          </div>
        )}
      </div>

      {/* Center: View Mode Switch */}
      <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900/90 p-0.5">
        {(
          [
            { id: 'studio', label: 'Stüdyo' },
            { id: 'prompter', label: 'Prompter' },
            { id: 'editor', label: 'Düzenle' },
          ] as const
        ).map((tab) => {
          const active = viewMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeViewMode(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-zinc-800 text-amber-300 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Right: Clocks + Studio Actions */}
      <div className="flex items-center gap-1.5">
        <div className="hidden lg:flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 font-mono text-xs">
          <span className="text-zinc-200" title="Geçen Süre">
            {formatClock(elapsedMs)}
          </span>
          <span className="text-zinc-600">/</span>
          <span className="text-amber-400/90" title="Kalan Tahmini Süre">
            -{formatShortTime(remainingSec)}
          </span>
        </div>

        {/* Second Screen Output Window */}
        <button
          type="button"
          onClick={onOpenOutputWindow}
          title="İkinci Ekran / Çıkış Penceresini Aç"
          className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
            outputConnected
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white'
          }`}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Çıkış Ekranı</span>
          {outputConnected && (
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          )}
        </button>

        {/* Voice Follow Toggle */}
        <button
          type="button"
          onClick={onToggleVoice}
          title="Sesle Akıllı Kaydırma"
          className={`relative flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
            voiceEnabled
              ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
              : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white'
          }`}
        >
          {voiceEnabled ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
          <span className="hidden xl:inline">Sesli Takip</span>
          {voiceEnabled && (
            <span
              className="h-2 w-2 rounded-full bg-amber-400 transition-transform"
              style={{ transform: `scale(${1 + micLevel / 120})` }}
            />
          )}
        </button>

        {/* Camera & Recording */}
        <button
          type="button"
          onClick={onToggleCamera}
          title="Kamera Önizleme Aç/Kapat"
          className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
            cameraEnabled
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
              : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white'
          }`}
        >
          <Camera className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Kamera</span>
        </button>

        {cameraEnabled && (
          <button
            type="button"
            onClick={onToggleRecording}
            title={isRecording ? 'Kaydı Durdur ve İndir' : 'Video Kaydını Başlat'}
            className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition ${
              isRecording
                ? 'border-red-500 bg-red-600 text-white animate-pulse'
                : 'border-red-500/40 bg-red-500/15 text-red-300 hover:bg-red-500/25'
            }`}
          >
            {isRecording ? <Radio className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
            <span>{isRecording ? `REC ${formatShortTime(recordSeconds)}` : 'Kaydet'}</span>
          </button>
        )}

        {/* Fullscreen */}
        <button
          type="button"
          onClick={onToggleFullscreen}
          title="Tam Ekran (F)"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:text-white"
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </button>

        {/* Settings Drawer */}
        <button
          type="button"
          onClick={onToggleSettings}
          title="Stüdyo Ayarları"
          className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
            settingsOpen
              ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-white'
          }`}
        >
          <Settings className="h-4 w-4" />
        </button>

        {/* Shortcuts Help */}
        <button
          type="button"
          onClick={onOpenShortcuts}
          title="Kısayollar (?)"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-zinc-700 hover:text-white"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
