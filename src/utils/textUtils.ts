import { CueMarker } from '../types/prompter';

const CUE_LINE_REGEX = /^\[(CUE|BÖLÜM|SAHNE)\s*:\s*(.+?)\]$/i;

export function stripHtml(html: string): string {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function countWords(html: string): number {
  const text = stripHtml(html);
  if (!text) return 0;
  return text.split(/\s+/).filter(Boolean).length;
}

export function normalizeTurkish(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractNormalizedWords(html: string): string[] {
  const plain = stripHtml(html);
  const normalized = normalizeTurkish(plain);
  if (!normalized) return [];
  return normalized.split(' ').filter(Boolean);
}

export function extractCuesFromHtml(html: string): CueMarker[] {
  if (!html) return [];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const markers: CueMarker[] = [];
  const seen = new Set<Element>();

  const candidates = doc.body.querySelectorAll('[data-cue="true"], h1, h2, h3, p, div');
  let idx = 0;

  candidates.forEach((el) => {
    if (seen.has(el)) return;
    const isCueAttr = el.getAttribute('data-cue') === 'true';
    const isHeading = /^H[1-3]$/.test(el.tagName);
    const text = (el.textContent ?? '').trim();
    if (!text) return;

    const lineMatch = text.match(CUE_LINE_REGEX);
    if (isCueAttr || isHeading || lineMatch) {
      seen.add(el);
      const label = lineMatch ? lineMatch[2].trim() : text.replace(/^\[|\]$/g, '').trim();
      markers.push({
        id: `cue-${idx}`,
        index: idx,
        label: label.slice(0, 60),
      });
      idx += 1;
    }
  });

  return markers;
}

export function speedToWpm(speed: number): number {
  const clamped = Math.max(1, Math.min(100, speed));
  return Math.round(55 + clamped * 1.85);
}

export function estimateDurationSec(wordCount: number, speed: number): number {
  if (wordCount <= 0) return 0;
  const wpm = speedToWpm(speed);
  return Math.max(1, Math.round((wordCount / wpm) * 60));
}

export function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function formatShortTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function parseSrtToHtml(srtText: string): string {
  const blocks = srtText.replace(/\r\n/g, '\n').split(/\n{2,}/);
  const paragraphs: string[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !/^\d+$/.test(l) && !/^\d{2}:\d{2}:\d{2}[,.]\d{3}\s*-->/.test(l));
    if (lines.length > 0) {
      paragraphs.push(`<p>${escapeHtml(lines.join(' '))}</p>`);
    }
  }

  return paragraphs.join('\n') || '<p></p>';
}

export function markdownToSimpleHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const htmlLines: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const cueMatch = line.match(CUE_LINE_REGEX);
    if (cueMatch) {
      htmlLines.push(`<div data-cue="true">${escapeHtml(line)}</div>`);
      continue;
    }

    if (/^#{1,3}\s+/.test(line)) {
      const title = line.replace(/^#{1,3}\s+/, '');
      htmlLines.push(`<div data-cue="true">[BÖLÜM: ${escapeHtml(title)}]</div>`);
      continue;
    }

    let formatted = escapeHtml(line);
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    formatted = formatted.replace(/\*(.+?)\*/g, '<em>$1</em>');
    htmlLines.push(`<p>${formatted}</p>`);
  }

  return htmlLines.join('\n') || '<p></p>';
}

export function plainTextToHtml(text: string): string {
  return markdownToSimpleHtml(text);
}

export function htmlToPlainText(html: string): string {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const lines: string[] = [];
  doc.body.childNodes.forEach((node) => {
    const txt = (node.textContent ?? '').trim();
    if (txt) lines.push(txt);
  });
  return lines.join('\n\n') || (doc.body.textContent ?? '').trim();
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
