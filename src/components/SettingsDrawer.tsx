import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { COLOR_PRESETS, DEFAULT_SETTINGS, FONT_OPTIONS } from '../data/defaultScripts';
import { CountdownOption, GuideStyle, PrompterSettings, TextAlign } from '../types/prompter';

interface SettingsDrawerProps {
  settings: PrompterSettings;
  cameraDevices: MediaDeviceInfo[];
  selectedCameraId: string;
  speechSupported: boolean;
  onSelectCameraId: (id: string) => void;
  onUpdateSettings: (patch: Partial<PrompterSettings>) => void;
  onClose: () => void;
}

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  settings,
  cameraDevices,
  selectedCameraId,
  speechSupported,
  onSelectCameraId,
  onUpdateSettings,
  onClose,
}) => {
  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-zinc-800/90 bg-zinc-950/95">
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3">
        <h3 className="text-sm font-bold text-zinc-100">Stüdyo Ayarları</h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onUpdateSettings(DEFAULT_SETTINGS)}
            title="Varsayılan Ayarlara Sıfırla"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 text-xs">
        {/* Color Presets & Custom Colors */}
        <section className="space-y-2.5">
          <h4 className="font-bold uppercase tracking-wider text-zinc-400 text-[11px]">
            Renk & Hızlı Temalar
          </h4>
          <div className="grid grid-cols-2 gap-1.5">
            {COLOR_PRESETS.map((preset) => {
              const active =
                settings.bgColor.toLowerCase() === preset.bgColor.toLowerCase() &&
                settings.textColor.toLowerCase() === preset.textColor.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      textColor: preset.textColor,
                      bgColor: preset.bgColor,
                    })
                  }
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition ${
                    active
                      ? 'border-amber-500/60 bg-amber-500/10 text-amber-200'
                      : 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-zinc-600 text-[9px] font-bold"
                    style={{ backgroundColor: preset.bgColor, color: preset.textColor }}
                  >
                    A
                  </span>
                  <span className="truncate">{preset.name}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5">
              <span className="text-zinc-300">Metin</span>
              <input
                type="color"
                value={settings.textColor}
                onChange={(e) => onUpdateSettings({ textColor: e.target.value })}
                className="h-5 w-7 cursor-pointer bg-transparent border-0 p-0"
              />
            </label>
            <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5">
              <span className="text-zinc-300">Arka Plan</span>
              <input
                type="color"
                value={settings.bgColor}
                onChange={(e) => onUpdateSettings({ bgColor: e.target.value })}
                className="h-5 w-7 cursor-pointer bg-transparent border-0 p-0"
              />
            </label>
          </div>
        </section>

        {/* Typography */}
        <section className="space-y-3 border-t border-zinc-800/80 pt-4">
          <h4 className="font-bold uppercase tracking-wider text-zinc-400 text-[11px]">
            Tipografi & Düzen
          </h4>

          <label className="block space-y-1">
            <span className="text-zinc-400">Yazı Tipi</span>
            <select
              value={settings.fontFamily}
              onChange={(e) => onUpdateSettings({ fontFamily: e.target.value })}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-200 focus:border-amber-500/50 focus:outline-none"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.id} value={f.value}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-400">
              <span>Satır Aralığı</span>
              <span className="font-mono text-zinc-200">{settings.lineHeight.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={1.1}
              max={2.2}
              step={0.05}
              value={settings.lineHeight}
              onChange={(e) => onUpdateSettings({ lineHeight: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-400">
              <span>Kenar Boşluğu</span>
              <span className="font-mono text-zinc-200">%{settings.marginX}</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              step={1}
              value={settings.marginX}
              onChange={(e) => onUpdateSettings({ marginX: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-400">
              <span>Harf Aralığı</span>
              <span className="font-mono text-zinc-200">{settings.letterSpacing}px</span>
            </div>
            <input
              type="range"
              min={-1}
              max={6}
              step={0.5}
              value={settings.letterSpacing}
              onChange={(e) => onUpdateSettings({ letterSpacing: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </label>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'left', label: 'Sol' },
                { id: 'center', label: 'Orta' },
                { id: 'right', label: 'Sağ' },
              ] as { id: TextAlign; label: string }[]
            ).map((al) => (
              <button
                key={al.id}
                type="button"
                onClick={() => onUpdateSettings({ textAlign: al.id })}
                className={`rounded-lg border py-1.5 font-semibold ${
                  settings.textAlign === al.id
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {al.label}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 cursor-pointer">
            <span className="text-zinc-300">Tümü Büyük Harf</span>
            <input
              type="checkbox"
              checked={settings.uppercase}
              onChange={(e) => onUpdateSettings({ uppercase: e.target.checked })}
              className="accent-amber-500"
            />
          </label>
        </section>

        {/* Optical & Eyeline Guide */}
        <section className="space-y-3 border-t border-zinc-800/80 pt-4">
          <h4 className="font-bold uppercase tracking-wider text-zinc-400 text-[11px]">
            Optik Ayna & Odak Bandı
          </h4>

          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'band', label: 'Band' },
                { id: 'arrows', label: 'Oklar' },
                { id: 'line', label: 'Çizgi' },
                { id: 'none', label: 'Yok' },
              ] as { id: GuideStyle; label: string }[]
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onUpdateSettings({ guideStyle: g.id })}
                className={`rounded-lg border py-1.5 text-[11px] font-semibold ${
                  settings.guideStyle === g.id
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-400">
              <span>Göz Çizgisi Konumu</span>
              <span className="font-mono text-zinc-200">%{settings.eyelinePos}</span>
            </div>
            <input
              type="range"
              min={15}
              max={70}
              value={settings.eyelinePos}
              onChange={(e) => onUpdateSettings({ eyelinePos: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </label>

          {settings.guideStyle === 'band' && (
            <>
              <label className="block space-y-1">
                <div className="flex justify-between text-zinc-400">
                  <span>Odak Bandı Yüksekliği</span>
                  <span className="font-mono text-zinc-200">{settings.guideHeight}px</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={220}
                  value={settings.guideHeight}
                  onChange={(e) => onUpdateSettings({ guideHeight: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-zinc-400">
                  <span>Karartma Opaklığı</span>
                  <span className="font-mono text-zinc-200">
                    %{Math.round(settings.guideOpacity * 100)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={0.85}
                  step={0.05}
                  value={settings.guideOpacity}
                  onChange={(e) => onUpdateSettings({ guideOpacity: Number(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </label>
            </>
          )}
        </section>

        {/* Timing & Countdown */}
        <section className="space-y-3 border-t border-zinc-800/80 pt-4">
          <h4 className="font-bold uppercase tracking-wider text-zinc-400 text-[11px]">
            Zamanlama & Geri Sayım
          </h4>

          <div className="grid grid-cols-4 gap-1">
            {([0, 3, 5, 10] as CountdownOption[]).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onUpdateSettings({ countdownSec: sec })}
                className={`rounded-lg border py-1.5 font-semibold ${
                  settings.countdownSec === sec
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                }`}
              >
                {sec === 0 ? 'Kapalı' : `${sec} sn`}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 cursor-pointer">
            <span className="text-zinc-300">Geri Sayım Bip Sesi</span>
            <input
              type="checkbox"
              checked={settings.countdownBeep}
              onChange={(e) => onUpdateSettings({ countdownBeep: e.target.checked })}
              className="accent-amber-500"
            />
          </label>
        </section>

        {/* Voice Tracking */}
        <section className="space-y-3 border-t border-zinc-800/80 pt-4">
          <h4 className="font-bold uppercase tracking-wider text-zinc-400 text-[11px]">
            Sesle Akıllı Kaydırma
          </h4>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateSettings({ voiceMode: 'word-track' })}
              className={`rounded-lg border py-1.5 font-semibold ${
                settings.voiceMode === 'word-track'
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400'
              }`}
            >
              Kelime Takibi
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ voiceMode: 'vad' })}
              className={`rounded-lg border py-1.5 font-semibold ${
                settings.voiceMode === 'vad'
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400'
              }`}
            >
              Ses Algılama (VAD)
            </button>
          </div>

          {!speechSupported && settings.voiceMode === 'word-track' && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-200">
              Tarayıcınızda SpeechRecognition yok; Chrome/Edge kullanabilir veya &quot;Ses Algılama
              (VAD)&quot; modunu seçebilirsiniz.
            </p>
          )}

          {settings.voiceMode === 'word-track' ? (
            <label className="block space-y-1">
              <span className="text-zinc-400">Konuşma Dili</span>
              <select
                value={settings.voiceLang}
                onChange={(e) =>
                  onUpdateSettings({ voiceLang: e.target.value as 'tr-TR' | 'en-US' })
                }
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-200"
              >
                <option value="tr-TR">Türkçe (tr-TR)</option>
                <option value="en-US">İngilizce (en-US)</option>
              </select>
            </label>
          ) : (
            <label className="block space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>Mikrofon Hassasiyeti</span>
                <span className="font-mono text-zinc-200">%{settings.vadSensitivity}</span>
              </div>
              <input
                type="range"
                min={1}
                max={100}
                value={settings.vadSensitivity}
                onChange={(e) => onUpdateSettings({ vadSensitivity: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
          )}
        </section>

        {/* Camera & Recording */}
        <section className="space-y-3 border-t border-zinc-800/80 pt-4">
          <h4 className="font-bold uppercase tracking-wider text-zinc-400 text-[11px]">
            Kamera & Video Kaydı
          </h4>

          {cameraDevices.length > 0 && (
            <label className="block space-y-1">
              <span className="text-zinc-400">Kamera Kaynağı</span>
              <select
                value={selectedCameraId}
                onChange={(e) => onSelectCameraId(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-zinc-200"
              >
                {cameraDevices.map((d, idx) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Kamera ${idx + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-400">
              <span>Arka Plan Karartma</span>
              <span className="font-mono text-zinc-200">
                %{Math.round(settings.cameraOpacity * 100)}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={0.95}
              step={0.05}
              value={settings.cameraOpacity}
              onChange={(e) => onUpdateSettings({ cameraOpacity: Number(e.target.value) })}
              className="w-full accent-amber-500"
            />
          </label>

          <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2 cursor-pointer">
            <span className="text-zinc-300">Kamera Görüntüsünü Aynala</span>
            <input
              type="checkbox"
              checked={settings.cameraMirror}
              onChange={(e) => onUpdateSettings({ cameraMirror: e.target.checked })}
              className="accent-amber-500"
            />
          </label>
        </section>
      </div>
    </aside>
  );
};
