import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Copy,
  Download,
  FilePlus2,
  FileText,
  FolderOpen,
  Search,
  Trash2,
} from 'lucide-react';
import { CueMarker, ScriptItem } from '../types/prompter';
import { countWords, estimateDurationSec, formatShortTime } from '../utils/textUtils';

interface ScriptSidebarProps {
  scripts: ScriptItem[];
  activeScriptId: string;
  cues: CueMarker[];
  speed: number;
  onSelectScript: (id: string) => void;
  onCreateScript: () => void;
  onDuplicateScript: (id: string) => void;
  onDeleteScript: (id: string) => void;
  onJumpToCue: (cueIndex: number) => void;
  onImportFiles: (files: FileList) => void;
  onExportTxt: () => void;
  onExportJsonBackup: () => void;
}

export const ScriptSidebar: React.FC<ScriptSidebarProps> = ({
  scripts,
  activeScriptId,
  cues,
  speed,
  onSelectScript,
  onCreateScript,
  onDuplicateScript,
  onDeleteScript,
  onJumpToCue,
  onImportFiles,
  onExportTxt,
  onExportJsonBackup,
}) => {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'scripts' | 'cues'>('scripts');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredScripts = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    if (!q) return scripts;
    return scripts.filter((s) => s.title.toLocaleLowerCase('tr-TR').includes(q));
  }, [scripts, search]);

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-zinc-800/90 bg-zinc-950/90">
      {/* Tabs */}
      <div className="flex border-b border-zinc-800/80 p-1.5 gap-1">
        <button
          type="button"
          onClick={() => setTab('scripts')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
            tab === 'scripts'
              ? 'bg-zinc-800 text-amber-300'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Senaryolar ({scripts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('cues')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
            tab === 'cues'
              ? 'bg-zinc-800 text-amber-300'
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>Bölümler ({cues.length})</span>
        </button>
      </div>

      {tab === 'scripts' ? (
        <>
          {/* Search + New */}
          <div className="flex flex-col gap-2 border-b border-zinc-800/70 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Senaryo ara..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 pl-8 pr-2.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/50 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={onCreateScript}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/30 transition hover:bg-amber-500/25"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>Yeni Senaryo</span>
            </button>
          </div>

          {/* Script List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {filteredScripts.map((script) => {
              const active = script.id === activeScriptId;
              const words = countWords(script.content);
              const duration = estimateDurationSec(words, speed);
              return (
                <div
                  key={script.id}
                  onClick={() => onSelectScript(script.id)}
                  className={`group cursor-pointer rounded-xl border p-2.5 transition ${
                    active
                      ? 'border-amber-500/50 bg-zinc-900 shadow-sm'
                      : 'border-zinc-800/70 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4
                      className={`line-clamp-1 text-xs font-semibold ${
                        active ? 'text-amber-300' : 'text-zinc-200'
                      }`}
                    >
                      {script.title || 'İsimsiz Senaryo'}
                    </h4>
                    <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
                      <button
                        type="button"
                        title="Kopyala"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDuplicateScript(script.id);
                        }}
                        className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      {scripts.length > 1 && (
                        <button
                          type="button"
                          title="Sil"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteScript(script.id);
                          }}
                          className="rounded p-1 text-zinc-400 hover:bg-red-500/20 hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-500">
                    <span>{words} kelime</span>
                    <span>~{formatShortTime(duration)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Import / Export Footer */}
          <div className="border-t border-zinc-800/80 p-2.5 space-y-1.5 bg-zinc-950">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.srt,.json"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onImportFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>İçe Aktar (.txt / .md / .srt / .json)</span>
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onExportTxt}
                className="flex items-center justify-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                <Download className="h-3 w-3" />
                <span>.TXT İndir</span>
              </button>
              <button
                type="button"
                onClick={onExportJsonBackup}
                className="flex items-center justify-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white"
              >
                <Download className="h-3 w-3" />
                <span>JSON Yedek</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {cues.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 p-4 text-center text-xs text-zinc-500">
              Bu senaryoda henüz bölüm/cue işareti yok. Düzenleyicide{' '}
              <span className="text-amber-400 font-semibold">+ Cue Ekle</span> butonunu
              kullanabilirsiniz.
            </div>
          ) : (
            cues.map((cue) => (
              <button
                key={cue.id}
                type="button"
                onClick={() => onJumpToCue(cue.index)}
                className="flex w-full items-center gap-2 rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-2.5 py-2 text-left text-xs text-zinc-200 transition hover:border-amber-500/40 hover:bg-zinc-900 hover:text-amber-300"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-500/15 font-mono text-[10px] font-bold text-amber-400">
                  {cue.index + 1}
                </span>
                <span className="line-clamp-1 font-medium">{cue.label}</span>
              </button>
            ))
          )}
        </div>
      )}
    </aside>
  );
};
