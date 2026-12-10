import React, { useEffect, useRef } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  BookmarkPlus,
  Eraser,
  Italic,
  Underline,
} from 'lucide-react';
import { ScriptItem } from '../types/prompter';
import { countWords, estimateDurationSec, formatShortTime, stripHtml } from '../utils/textUtils';

interface ScriptEditorProps {
  script: ScriptItem;
  externalRevision: number;
  speed: number;
  onChangeTitle: (title: string) => void;
  onChangeContent: (html: string) => void;
}

const TEXT_COLORS = [
  { label: 'Beyaz', color: '#ffffff' },
  { label: 'Amber', color: '#fbbf24' },
  { label: 'Kırmızı', color: '#f87171' },
  { label: 'Yeşil', color: '#34d399' },
  { label: 'Mavi', color: '#60a5fa' },
];

export const ScriptEditor: React.FC<ScriptEditorProps> = ({
  script,
  externalRevision,
  speed,
  onChangeTitle,
  onChangeContent,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastHydratedKeyRef = useRef<string>('');

  // Hydrate DOM ONLY when switching scripts or external import/reset occurs
  useEffect(() => {
    const key = `${script.id}::${externalRevision}`;
    if (editorRef.current && lastHydratedKeyRef.current !== key) {
      editorRef.current.innerHTML = script.content || '<p></p>';
      lastHydratedKeyRef.current = key;
    }
  }, [script.id, script.content, externalRevision]);

  const syncFromDom = () => {
    if (!editorRef.current) return;
    onChangeContent(editorRef.current.innerHTML);
  };

  const execCmd = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncFromDom();
  };

  const insertCueBlock = () => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    const label = window.prompt('Bölüm / Cue başlığı:', 'YENİ BÖLÜM');
    if (!label) return;

    const html = `<div data-cue="true">[CUE: ${label
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')}]</div><p><br></p>`;
    document.execCommand('insertHTML', false, html);
    syncFromDom();
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    // Allow plain clean paste when user pastes raw text from external docs
    const htmlData = e.clipboardData.getData('text/html');
    const plain = e.clipboardData.getData('text/plain');
    if (!htmlData && plain) {
      e.preventDefault();
      const paragraphs = plain
        .replace(/\r\n/g, '\n')
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map(
          (line) =>
            `<p>${line
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')}</p>`
        )
        .join('');
      document.execCommand('insertHTML', false, paragraphs || plain);
      syncFromDom();
    }
  };

  const words = countWords(script.content);
  const chars = stripHtml(script.content).length;
  const estSec = estimateDurationSec(words, speed);

  return (
    <section className="flex h-full flex-col bg-zinc-950 border-r border-zinc-800/80">
      {/* Title + Stats Header */}
      <div className="border-b border-zinc-800/80 px-4 py-3">
        <input
          type="text"
          value={script.title}
          onChange={(e) => onChangeTitle(e.target.value)}
          placeholder="Senaryo Başlığı..."
          className="w-full bg-transparent text-base font-bold text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
        />
        <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
          <span>
            <strong className="text-zinc-200">{words}</strong> kelime
          </span>
          <span>
            <strong className="text-zinc-200">{chars}</strong> karakter
          </span>
          <span>
            Tahmini süre: <strong className="text-amber-300">{formatShortTime(estSec)}</strong>
          </span>
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-zinc-800/80 bg-zinc-900/60 px-3 py-1.5">
        <button
          type="button"
          onClick={() => execCmd('bold')}
          title="Kalın"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => execCmd('italic')}
          title="İtalik"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => execCmd('underline')}
          title="Altı Çizili"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
        >
          <Underline className="h-3.5 w-3.5" />
        </button>

        <div className="mx-1 h-4 w-px bg-zinc-800" />

        {TEXT_COLORS.map((item) => (
          <button
            key={item.color}
            type="button"
            onClick={() => execCmd('foreColor', item.color)}
            title={`Metin Rengi: ${item.label}`}
            className="flex h-6 w-6 items-center justify-center rounded hover:bg-zinc-800"
          >
            <span
              className="h-3.5 w-3.5 rounded-full ring-1 ring-zinc-600"
              style={{ backgroundColor: item.color }}
            />
          </button>
        ))}

        <div className="mx-1 h-4 w-px bg-zinc-800" />

        <button
          type="button"
          onClick={() => execCmd('justifyLeft')}
          title="Sola Yasla"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => execCmd('justifyCenter')}
          title="Ortala"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => execCmd('justifyRight')}
          title="Sağa Yasla"
          className="rounded p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
        >
          <AlignRight className="h-3.5 w-3.5" />
        </button>

        <div className="mx-1 h-4 w-px bg-zinc-800" />

        <button
          type="button"
          onClick={insertCueBlock}
          title="Bölüm / Cue İşareti Ekle"
          className="flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-1 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-500/30 hover:bg-amber-500/25"
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          <span>+ Cue Ekle</span>
        </button>

        <button
          type="button"
          onClick={() => execCmd('removeFormat')}
          title="Biçimlendirmeyi Temizle"
          className="ml-auto rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
        >
          <Eraser className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* ContentEditable Surface */}
      <div className="flex-1 overflow-y-auto p-5">
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={syncFromDom}
          onPaste={handlePaste}
          data-placeholder="Konuşma metninizi buraya yazın veya yapıştırın..."
          className="editor-surface min-h-full text-[15px] leading-relaxed text-zinc-200"
        />
      </div>
    </section>
  );
};
