import React from 'react';
import { Gamepad2, Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  onClose: () => void;
}

const KEYBOARD_SHORTCUTS = [
  { key: 'Space', desc: 'Akışı Başlat / Duraklat' },
  { key: 'R', desc: 'Başa Sar ve Sayacı Sıfırla' },
  { key: '↑ / ↓', desc: 'Akış Hızını Artır / Azalt' },
  { key: '+ / -', desc: 'Yazı Boyutunu (Punto) Büyüt / Küçült' },
  { key: '[ / ]', desc: 'Önceki / Sonraki Bölüme (Cue) Atla' },
  { key: 'M', desc: 'Yatay Ayna Modu (Mirror X)' },
  { key: 'V', desc: 'Dikey Ayna Modu (Mirror Y)' },
  { key: 'F', desc: 'Tam Ekran Aç / Kapat' },
  { key: '?', desc: 'Kısayol Penceresini Aç' },
  { key: 'Esc', desc: 'Düzenleyiciden Çık / Pencereyi Kapat' },
];

const GAMEPAD_SHORTCUTS = [
  { key: 'A / Cross', desc: 'Başlat / Duraklat' },
  { key: 'B / Circle', desc: 'Başa Sar' },
  { key: 'LB / RB', desc: 'Önceki / Sonraki Bölüm (Cue)' },
  { key: 'D-Pad ↑ / ↓', desc: 'Hız Ayarı (±3)' },
  { key: 'Sol Analog', desc: 'Manuel İleri / Geri Kaydırma' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ onClose }) => {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-bold text-zinc-100">
              Klavye & Donanım Kumanda Kısayolları
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-400">
              Klavye Kısayolları
            </h3>
            <div className="space-y-1.5">
              {KEYBOARD_SHORTCUTS.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-2.5 py-1.5 text-xs"
                >
                  <span className="text-zinc-300">{item.desc}</span>
                  <kbd className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
              <Gamepad2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Gamepad / Pedal</span>
            </h3>
            <div className="space-y-1.5">
              {GAMEPAD_SHORTCUTS.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-2.5 py-1.5 text-xs"
                >
                  <span className="text-zinc-300">{item.desc}</span>
                  <kbd className="shrink-0 rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                    {item.key}
                  </kbd>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 text-[11px] text-zinc-400 leading-relaxed">
              <strong className="text-zinc-200">İpucu:</strong> Sunum kumandaları (PageUp /
              PageDown) veya çift tıklama da sahne üzerinde doğrudan akış kontrolü sağlar.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
