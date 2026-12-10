import { ColorPreset, FontOption, PrompterSettings, ScriptItem } from '../types/prompter';

export const DEFAULT_SETTINGS: PrompterSettings = {
  speed: 35,
  fontSize: 56,
  lineHeight: 1.45,
  marginX: 10,
  letterSpacing: 0,
  fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
  textColor: '#ffffff',
  bgColor: '#09090b',
  mirrorX: false,
  mirrorY: false,
  guideStyle: 'band',
  eyelinePos: 34,
  guideHeight: 112,
  guideOpacity: 0.65,
  countdownSec: 3,
  countdownBeep: true,
  uppercase: false,
  textAlign: 'center',
  voiceMode: 'word-track',
  voiceLang: 'tr-TR',
  vadSensitivity: 55,
  cameraOpacity: 0.55,
  cameraMirror: true,
};

export const COLOR_PRESETS: ColorPreset[] = [
  { id: 'classic', name: 'Klasik Stüdyo', textColor: '#ffffff', bgColor: '#09090b' },
  { id: 'amber', name: 'Stüdyo Amber', textColor: '#fde68a', bgColor: '#09090b' },
  { id: 'contrast', name: 'Yüksek Kontrast', textColor: '#fef08a', bgColor: '#000000' },
  { id: 'chroma', name: 'Chroma Yeşil', textColor: '#ffffff', bgColor: '#00b140' },
  { id: 'daylight', name: 'Gündüz Modu', textColor: '#111827', bgColor: '#f8fafc' },
];

export const FONT_OPTIONS: FontOption[] = [
  {
    id: 'sans',
    name: 'Modern Sans (Inter / Sistem)',
    value: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
  },
  {
    id: 'readable',
    name: 'Yüksek Okunabilirlik (Verdana)',
    value: 'Verdana, Tahoma, Geneva, sans-serif',
  },
  {
    id: 'serif',
    name: 'Klasik Serif (Georgia)',
    value: 'Georgia, "Times New Roman", serif',
  },
  {
    id: 'mono',
    name: 'Sabit Genişlik (Consolas)',
    value: '"JetBrains Mono", Consolas, "Courier New", monospace',
  },
];

const now = Date.now();

export const DEFAULT_SCRIPTS: ScriptItem[] = [
  {
    id: 'script-haber-bulteni',
    title: 'Ana Haber & Stüdyo Bülteni',
    createdAt: now - 3600_000,
    updatedAt: now,
    tags: ['Stüdyo', 'Canlı Yayın'],
    content: `<div data-cue="true">[CUE: AÇILIŞ & KAMERA 1]</div>
<p>İyi akşamlar sayın seyirciler. <span style="color: #fbbf24;">Prompter Studio</span> canlı yayın test bültenine hoş geldiniz.</p>
<p>Bu akşam stüdyomuzda yeni nesil yayın akışını, çift ekran senkronizasyonunu ve sesle akıllı kaydırma teknolojilerini inceliyoruz.</p>
<div data-cue="true">[CUE: VURGU & YAVAŞLA]</div>
<p>Okuma hızınızı kontrol etmek için <strong>Boşluk (Space)</strong> tuşuyla akışı başlatıp durdurabilir, <b>Yukarı ve Aşağı yön tuşlarıyla</b> hızı anlık olarak değiştirebilirsiniz.</p>
<p>Eğer camlı bir teleprompter aynası kullanıyorsanız, üst bardaki <span style="color: #34d399;">Ayna X</span> veya <span style="color: #34d399;">Ayna Y</span> düğmelerine basarak metni optik olarak ters çevirebilirsiniz.</p>
<div data-cue="true">[CUE: KAMERA 2 & KAPANIŞ]</div>
<p>Çift ekranlı bir kurulumda <b>Çıkış Ekranı</b> butonuna tıklayarak suflör penceresini ikinci monitöre taşıyabilir, kontrol panelinden tüm yayını yönetmeye devam edebilirsiniz.</p>
<p>Şimdi sözü sahadaki muhabir arkadaşımıza bırakıyoruz. İyi çekimler!</p>`,
  },
  {
    id: 'script-youtube-tanitim',
    title: 'YouTube / Ürün Tanıtım Çekimi',
    createdAt: now - 7200_000,
    updatedAt: now - 1800_000,
    tags: ['YouTube', 'İçerik'],
    content: `<div data-cue="true">[CUE: HOOK (İLK 5 SANİYE)]</div>
<p>Kamera karşısında metin okurken gözünüzün kaydığını hiç hissettiniz mi?</p>
<p>Bugün tam olarak bu sorunu ortadan kaldıran <span style="color: #fbbf24;">ücretsiz ve tarayıcı tabanlı</span> gelişmiş suflör kurulumumuzu paylaşıyorum.</p>
<div data-cue="true">[CUE: ANA BÖLÜM - SESLİ TAKİP]</div>
<p>En sevdiğim özelliklerden biri <b>Sesli Takip</b> modu. Konuşmaya başladığınızda metin sizin ritminize göre ilerliyor, nefes aldığınızda veya doğaçlama yaptığınızda ise bekliyor.</p>
<p>Ayrıca dilerseniz doğrudan <span style="color: #f87171;">web kameranızın önizlemesi</span> üzerinden kayıt alarak tek ekranda çekim yapabilirsiniz.</p>
<div data-cue="true">[CUE: CTA & ABONE OL]</div>
<p>Eğer bu kurulum işinize yaradıysa videoyu beğenmeyi ve sorularınızı yorumlarda paylaşmayı unutmayın. Bir sonraki bölümde görüşmek üzere!</p>`,
  },
];
