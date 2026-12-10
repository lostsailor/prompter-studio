# Prompter Studio

Stüdyo çekimleri, canlı yayınlar, YouTube videoları ve sunumlar için geliştirilmiş; **çift ekran destekli, sesle akıllı kaydırmalı, kamera kayıtlı ve PWA uyumlu** modern web tabanlı suflör (teleprompter) uygulaması.

---

## Özellikler

- **Üç Çalışma Görünümü:** `Stüdyo` (bölünmüş düzenleyici + canlı sahne), `Prompter` (tam sahne) ve `Düzenle` (tam ekran metin düzenleyici).
- **Çift Ekran / Çıkış Penceresi Senkronizasyonu (`/?mode=output`):** `BroadcastChannel` üzerinden ikinci monitöre açılan çıkış penceresiyle metin, ayarlar, ayna modu, hız ve kaydırma konumunu gerçek zamanlı senkronize eder.
- **Akıcı 60/120fps Kaydırma Motoru:** `requestAnimationFrame` ve `translate3d` tabanlı yüksek hassasiyetli sanal kaydırma motoru, `0 / 3 / 5 / 10 sn` geri sayım ve Web Audio API bip sesi.
- **Optik Ayna & Okuma Odak Katmanı:** Fiziksel beam-splitter camlar için **Ayna X** ve **Ayna Y** çevirme; **Band**, **Oklar**, **Çizgi** veya **Kapalı** göz hizası rehberleri (dikey aynada otomatik hizalanır).
- **Çoklu Senaryo & Bölüm (Cue) Yönetimi:**
  - Birden fazla senaryo oluşturma, kopyalama, arama ve `localStorage` otomatik kayıt.
  - Zengin metin biçimlendirme (kalın, italik, altı çizili, metin rengi, hizalama) ve `[CUE: ...]` bölüm işaretleriyle tek tıkla bölüm atlama.
  - `.txt`, `.md`, `.srt` (altyazı) ve `.json` (tam yedek) içe aktarma; `.txt` ve `.json` dışa aktarma.
- **Sesle Akıllı Kaydırma:**
  - **Kelime Takibi (Word-Track):** Web Speech API (`SpeechRecognition`) ile Türkçe (`tr-TR`) ve İngilizce (`en-US`) konuşulan kelimeleri takip ederek metni otomatik ilerletir.
  - **Ses Algılama (VAD):** Web Audio API ile mikrofon ses seviyesini analiz eder; konuşmaya başladığınızda akışı başlatır, durduğunuzda bekletir.
- **Dahili Kamera Önizleme & Video Kayıt:** Seçilebilir web kamerası önizlemesini ayarlanabilir arka plan karartması ile suflörün arkasına yerleştirir ve `MediaRecorder` ile doğrudan `.webm` video kaydı indirir.
- **Klavye, Sunum Kumandası & Gamepad Desteği:** Klavye kısayolları, sunum kumandası (`PageUp`/`PageDown`) ve Gamepad/ayak pedalı kontrolü.
- **PWA & Çevrimdışı Kullanım:** Manifest ve Service Worker (`sw.js`) ile masaüstü veya tablete uygulama olarak kurulabilir.

---

## Teknoloji Yığını

- **React 19** & **TypeScript**
- **Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React**
- Web APIs: `BroadcastChannel`, `requestAnimationFrame`, `Web Audio API`, `Web Speech API`, `MediaDevices` / `MediaRecorder`, `Gamepad API`

---

## Kurulum ve Çalıştırma

### Gereksinimler
- [Node.js](https://nodejs.org/) 18+ (önerilen 22 LTS)

### Komutlar

```bash
# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat (http://localhost:5173)
npm run dev

# TypeScript kontrolü ve production build al
npm run build

# Production build çıktısını önizle (http://localhost:4173)
npm run preview
```

---

## Çift Ekran (Stüdyo + Çıkış Ekranı) Kullanımı

1. Ana stüdyo penceresinde üst bardaki **Çıkış Ekranı** butonuna tıklayın (`/?mode=output` penceresi açılır).
2. Açılan çıkış penceresini ikinci monitörünüze veya prompter ekranınıza sürükleyip **Tam Ekran (`F`)** yapın.
3. Gerekirse **Ayna X (`M`)** veya **Ayna Y (`V`)** modunu açın.
4. Ana stüdyo panelinden yaptığınız hız, punto, tema, metin ve kaydırma değişiklikleri çıkış ekranına anlık yansır.

---

## Klavye ve Kumanda Kısayolları

### Klavye

| Tuş | İşlev |
| --- | --- |
| `Space` | Akışı Başlat / Duraklat |
| `R` | Başa Sar ve Sayacı Sıfırla |
| `↑` / `↓` | Akış Hızını Artır / Azalt (±2) |
| `+` / `-` | Yazı Boyutunu (Punto) Büyüt / Küçült |
| `[` / `]` | Önceki / Sonraki Bölüme (Cue) Atla |
| `PageUp` / `PageDown` | Geri / İleri Kaydır |
| `M` | Yatay Ayna Modu (`Mirror X`) |
| `V` | Dikey Ayna Modu (`Mirror Y`) |
| `F` | Tam Ekran Aç / Kapat |
| `?` | Kısayollar Penceresini Aç / Kapat |
| `Esc` | Düzenleyiciden Çık / Pencereyi Kapat |

### Gamepad / Pedal

| Giriş | İşlev |
| --- | --- |
| `A / Cross` | Başlat / Duraklat |
| `B / Circle` | Başa Sar |
| `LB` / `RB` | Önceki / Sonraki Bölüm (Cue) |
| `D-Pad ↑ / ↓` | Hız Ayarı (±3) |
| `Sol Analog` | Manuel İleri / Geri Kaydırma |

---

## Proje Yapısı

```text
prompter-studio/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   ├── icon.svg
│   ├── manifest.webmanifest
│   └── sw.js
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── components/
    │   ├── ControlDeck.tsx
    │   ├── HeaderBar.tsx
    │   ├── OutputWindow.tsx
    │   ├── PrompterStage.tsx
    │   ├── ScriptEditor.tsx
    │   ├── ScriptSidebar.tsx
    │   ├── SettingsDrawer.tsx
    │   └── ShortcutsModal.tsx
    ├── data/
    │   └── defaultScripts.ts
    ├── hooks/
    │   ├── useCameraRecorder.ts
    │   ├── useGamepadControl.ts
    │   ├── usePrompterEngine.ts
    │   └── useVoiceScroll.ts
    ├── types/
    │   └── prompter.ts
    └── utils/
        ├── audio.ts
        ├── storage.ts
        ├── syncChannel.ts
        └── textUtils.ts
```
