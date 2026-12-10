import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlDeck } from './components/ControlDeck';
import { HeaderBar } from './components/HeaderBar';
import { OutputWindow } from './components/OutputWindow';
import { PrompterStage } from './components/PrompterStage';
import { ScriptEditor } from './components/ScriptEditor';
import { ScriptSidebar } from './components/ScriptSidebar';
import { SettingsDrawer } from './components/SettingsDrawer';
import { ShortcutsModal } from './components/ShortcutsModal';
import { useCameraRecorder } from './hooks/useCameraRecorder';
import { useGamepadControl } from './hooks/useGamepadControl';
import { usePrompterEngine } from './hooks/usePrompterEngine';
import { useVoiceScroll } from './hooks/useVoiceScroll';
import { PrompterSettings, ScriptItem, SyncMessage, ViewMode } from './types/prompter';
import {
  loadActiveScriptId,
  loadScripts,
  loadSettings,
  saveActiveScriptId,
  saveScripts,
  saveSettings,
} from './utils/storage';
import { createSyncChannel, openOutputWindow } from './utils/syncChannel';
import {
  countWords,
  downloadTextFile,
  estimateDurationSec,
  extractCuesFromHtml,
  htmlToPlainText,
  markdownToSimpleHtml,
  parseSrtToHtml,
  plainTextToHtml,
} from './utils/textUtils';

function StudioController() {
  const [scripts, setScripts] = useState<ScriptItem[]>(() => loadScripts());
  const [activeScriptId, setActiveScriptId] = useState<string>(() =>
    loadActiveScriptId(loadScripts())
  );
  const [settings, setSettings] = useState<PrompterSettings>(() => loadSettings());
  const [viewMode, setViewMode] = useState<ViewMode>('studio');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);
  const [externalRevision, setExternalRevision] = useState<number>(0);
  const [cuePositions, setCuePositions] = useState<number[]>([]);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [outputConnected, setOutputConnected] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const outputWinRef = useRef<Window | null>(null);
  const senderIdRef = useRef(`ctrl-${Math.random().toString(36).slice(2, 8)}`);
  const syncChannelRef = useRef<ReturnType<typeof createSyncChannel> | null>(null);
  const lastOutputHeartbeatRef = useRef<number>(0);

  const activeScript = useMemo(
    () => scripts.find((s) => s.id === activeScriptId) ?? scripts[0],
    [scripts, activeScriptId]
  );

  const cues = useMemo(
    () => extractCuesFromHtml(activeScript?.content ?? ''),
    [activeScript?.content]
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Persist scripts, active id, and settings
  useEffect(() => {
    saveScripts(scripts);
  }, [scripts]);

  useEffect(() => {
    saveActiveScriptId(activeScriptId);
  }, [activeScriptId]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<PrompterSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const engine = usePrompterEngine({
    speed: settings.speed,
    fontSize: settings.fontSize,
    countdownSec: settings.countdownSec,
    countdownBeep: settings.countdownBeep,
  });

  const handleVadSpeakingChange = useCallback(
    (speaking: boolean) => {
      if (speaking) {
        engine.play(true);
      } else {
        engine.pause();
      }
    },
    [engine]
  );

  const voice = useVoiceScroll({
    scriptHtml: activeScript?.content ?? '',
    voiceMode: settings.voiceMode,
    voiceLang: settings.voiceLang,
    vadSensitivity: settings.vadSensitivity,
    currentProgress: engine.progress,
    onTargetProgress: engine.smoothFollowProgress,
    onVadSpeakingChange: handleVadSpeakingChange,
  });

  const camera = useCameraRecorder();

  const jumpToCue = useCallback(
    (cueIndex: number) => {
      const targetProgress = cuePositions[cueIndex];
      if (typeof targetProgress === 'number') {
        engine.scrollToProgress(targetProgress);
      }
    },
    [cuePositions, engine]
  );

  const jumpPrevCue = useCallback(() => {
    if (cuePositions.length === 0) return;
    const current = engine.progress;
    const prev = [...cuePositions].reverse().find((p) => p < current - 0.015);
    engine.scrollToProgress(prev ?? 0);
  }, [cuePositions, engine]);

  const jumpNextCue = useCallback(() => {
    if (cuePositions.length === 0) return;
    const current = engine.progress;
    const next = cuePositions.find((p) => p > current + 0.015);
    if (typeof next === 'number') {
      engine.scrollToProgress(next);
    }
  }, [cuePositions, engine]);

  const gamepad = useGamepadControl({
    onTogglePlay: engine.togglePlay,
    onReset: engine.reset,
    onPrevCue: jumpPrevCue,
    onNextCue: jumpNextCue,
    onAdjustSpeed: (delta) =>
      setSettings((prev) => ({
        ...prev,
        speed: Math.max(1, Math.min(100, prev.speed + delta)),
      })),
    onScrub: engine.nudge,
  });

  // Latest state snapshot ref for BroadcastChannel responder
  const latestStateRef = useRef({
    script: activeScript,
    settings,
    isPlaying: engine.isPlaying,
    progress: engine.progress,
    countdownValue: engine.countdownValue,
    elapsedMs: engine.elapsedMs,
  });

  latestStateRef.current = {
    script: activeScript,
    settings,
    isPlaying: engine.isPlaying,
    progress: engine.progress,
    countdownValue: engine.countdownValue,
    elapsedMs: engine.elapsedMs,
  };

  // BroadcastChannel synchronization with second-screen OutputWindow
  useEffect(() => {
    const channel = createSyncChannel((msg: SyncMessage) => {
      if (msg.senderId === senderIdRef.current) return;

      if (msg.kind === 'REQUEST_STATE') {
        lastOutputHeartbeatRef.current = Date.now();
        setOutputConnected(true);
        channel.post({
          kind: 'FULL_STATE',
          payload: latestStateRef.current,
          senderId: senderIdRef.current,
        });
      } else if (msg.kind === 'HEARTBEAT' && msg.role === 'output') {
        lastOutputHeartbeatRef.current = Date.now();
        setOutputConnected(true);
      } else if (msg.kind === 'COMMAND') {
        const cmd = msg.command;
        if (cmd.type === 'TOGGLE_PLAY') engine.togglePlay();
        else if (cmd.type === 'RESET') engine.reset();
        else if (cmd.type === 'JUMP_PROGRESS') engine.scrollToProgress(cmd.progress);
        else if (cmd.type === 'ADJUST_SPEED') {
          setSettings((prev) => ({
            ...prev,
            speed: Math.max(1, Math.min(100, prev.speed + cmd.delta)),
          }));
        } else if (cmd.type === 'SET_MIRROR') {
          setSettings((prev) => ({
            ...prev,
            mirrorX: cmd.axis === 'x' ? !prev.mirrorX : prev.mirrorX,
            mirrorY: cmd.axis === 'y' ? !prev.mirrorY : prev.mirrorY,
          }));
        }
      }
    });

    syncChannelRef.current = channel;

    const hbTimer = window.setInterval(() => {
      channel.post({ kind: 'HEARTBEAT', role: 'controller', senderId: senderIdRef.current });
      if (lastOutputHeartbeatRef.current > 0 && Date.now() - lastOutputHeartbeatRef.current > 5500) {
        setOutputConnected(false);
      }
    }, 2000);

    return () => {
      window.clearInterval(hbTimer);
      channel.close();
    };
  }, [engine]);

  // Push FULL_STATE when script or settings change
  useEffect(() => {
    syncChannelRef.current?.post({
      kind: 'FULL_STATE',
      payload: latestStateRef.current,
      senderId: senderIdRef.current,
    });
  }, [activeScript, settings]);

  // Push SYNC_SCROLL throttled while scrolling
  const lastSyncSentRef = useRef(0);
  useEffect(() => {
    const now = performance.now();
    if (!engine.isPlaying || now - lastSyncSentRef.current > 90) {
      lastSyncSentRef.current = now;
      syncChannelRef.current?.post({
        kind: 'SYNC_SCROLL',
        progress: engine.progress,
        isPlaying: engine.isPlaying,
        elapsedMs: engine.elapsedMs,
        countdownValue: engine.countdownValue,
        senderId: senderIdRef.current,
      });
    }
  }, [engine.progress, engine.isPlaying, engine.elapsedMs, engine.countdownValue]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => undefined);
    } else {
      document.documentElement.requestFullscreen().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Global keyboard shortcuts (bypassed while typing inside inputs/contenteditable)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        Boolean(target) &&
        (target?.tagName === 'INPUT' ||
          target?.tagName === 'TEXTAREA' ||
          target?.tagName === 'SELECT' ||
          target?.isContentEditable);

      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
          return;
        }
        if (isEditing && target) {
          target.blur();
        }
        return;
      }

      if (isEditing) return;

      if (e.code === 'Space') {
        e.preventDefault();
        engine.togglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        engine.reset();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, speed: Math.min(100, prev.speed + 2) }));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, speed: Math.max(1, prev.speed - 2) }));
      } else if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, fontSize: Math.min(140, prev.fontSize + 2) }));
      } else if (e.key === '-' || e.code === 'NumpadSubtract') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, fontSize: Math.max(20, prev.fontSize - 2) }));
      } else if (e.key === '[') {
        e.preventDefault();
        jumpPrevCue();
      } else if (e.key === ']') {
        e.preventDefault();
        jumpNextCue();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, mirrorX: !prev.mirrorX }));
      } else if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, mirrorY: !prev.mirrorY }));
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        engine.nudge(180);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        engine.nudge(-180);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, jumpNextCue, jumpPrevCue, shortcutsOpen, toggleFullscreen]);

  // Script CRUD handlers
  const handleSelectScript = (id: string) => {
    engine.reset();
    setActiveScriptId(id);
  };

  const handleCreateScript = () => {
    const id = `script-${Date.now()}`;
    const next: ScriptItem = {
      id,
      title: `Yeni Senaryo ${scripts.length + 1}`,
      content: '<div data-cue="true">[CUE: GİRİŞ]</div><p>Metninizi buraya yazın...</p>',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setScripts((prev) => [next, ...prev]);
    setActiveScriptId(id);
    engine.reset();
  };

  const handleDuplicateScript = (id: string) => {
    const source = scripts.find((s) => s.id === id);
    if (!source) return;
    const copyId = `script-${Date.now()}`;
    const copy: ScriptItem = {
      ...source,
      id: copyId,
      title: `${source.title} (Kopya)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setScripts((prev) => [copy, ...prev]);
    setActiveScriptId(copyId);
  };

  const handleDeleteScript = (id: string) => {
    if (scripts.length <= 1) return;
    setScripts((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeScriptId === id && next[0]) {
        setActiveScriptId(next[0].id);
      }
      return next;
    });
  };

  const handleChangeTitle = (title: string) => {
    setScripts((prev) =>
      prev.map((s) => (s.id === activeScript.id ? { ...s, title, updatedAt: Date.now() } : s))
    );
  };

  const handleChangeContent = (content: string) => {
    setScripts((prev) =>
      prev.map((s) => (s.id === activeScript.id ? { ...s, content, updatedAt: Date.now() } : s))
    );
  };

  const handleImportFiles = async (files: FileList) => {
    const imported: ScriptItem[] = [];
    for (const file of Array.from(files)) {
      const text = await file.text();
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'txt';
      const baseTitle = file.name.replace(/\.[^.]+$/, '');

      if (ext === 'json') {
        try {
          const parsed = JSON.parse(text);
          const list: Partial<ScriptItem>[] = Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed?.scripts)
              ? parsed.scripts
              : [];
          list.forEach((item, idx) => {
            if (item.content) {
              imported.push({
                id: `imp-${Date.now()}-${idx}`,
                title: item.title || `${baseTitle} ${idx + 1}`,
                content: item.content,
                createdAt: Date.now(),
                updatedAt: Date.now(),
              });
            }
          });
          if (parsed?.settings) {
            updateSettings(parsed.settings);
          }
          continue;
        } catch {
          showToast('JSON dosyası okunamadı.');
          continue;
        }
      }

      const html =
        ext === 'srt'
          ? parseSrtToHtml(text)
          : ext === 'md'
            ? markdownToSimpleHtml(text)
            : plainTextToHtml(text);

      imported.push({
        id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: baseTitle,
        content: html,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }

    if (imported.length > 0) {
      setScripts((prev) => [...imported, ...prev]);
      setActiveScriptId(imported[0].id);
      setExternalRevision((r) => r + 1);
      engine.reset();
      showToast(`${imported.length} senaryo içe aktarıldı.`);
    }
  };

  const handleExportTxt = () => {
    const plain = htmlToPlainText(activeScript.content);
    const safeName = (activeScript.title || 'senaryo')
      .toLocaleLowerCase('tr-TR')
      .replace(/[^a-z0-9ğüşıöç]+/gi, '-');
    downloadTextFile(`${safeName}.txt`, plain);
  };

  const handleExportJsonBackup = () => {
    downloadTextFile(
      'prompter-studio-yedek.json',
      JSON.stringify({ scripts, settings }, null, 2),
      'application/json'
    );
  };

  const handleOpenOutputWindow = () => {
    if (outputWinRef.current && !outputWinRef.current.closed) {
      outputWinRef.current.focus();
      return;
    }
    const win = openOutputWindow();
    if (!win) {
      showToast('Açılır pencere engellendi. Lütfen tarayıcı izni verin.');
      return;
    }
    outputWinRef.current = win;
    setOutputConnected(true);
  };

  const totalWords = countWords(activeScript?.content ?? '');
  const totalSec = estimateDurationSec(totalWords, settings.speed);
  const remainingSec = Math.max(0, Math.round(totalSec * (1 - engine.progress)));

  const activeError = camera.error || voice.statusMessage;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#09090b] text-zinc-100">
      <HeaderBar
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        isPlaying={engine.isPlaying}
        countdownValue={engine.countdownValue}
        elapsedMs={engine.elapsedMs}
        remainingSec={remainingSec}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((p) => !p)}
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((p) => !p)}
        onOpenOutputWindow={handleOpenOutputWindow}
        outputConnected={outputConnected}
        voiceEnabled={voice.enabled}
        micLevel={voice.micLevel}
        onToggleVoice={voice.toggleVoice}
        cameraEnabled={camera.cameraEnabled}
        isRecording={camera.isRecording}
        recordSeconds={camera.recordSeconds}
        onToggleCamera={camera.toggleCamera}
        onToggleRecording={camera.isRecording ? camera.stopRecording : camera.startRecording}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        gamepadName={gamepad.connectedName}
      />

      {/* Main Workspace */}
      <div className="relative flex flex-1 overflow-hidden">
        {sidebarOpen && (
          <ScriptSidebar
            scripts={scripts}
            activeScriptId={activeScript.id}
            cues={cues}
            speed={settings.speed}
            onSelectScript={handleSelectScript}
            onCreateScript={handleCreateScript}
            onDuplicateScript={handleDuplicateScript}
            onDeleteScript={handleDeleteScript}
            onJumpToCue={jumpToCue}
            onImportFiles={handleImportFiles}
            onExportTxt={handleExportTxt}
            onExportJsonBackup={handleExportJsonBackup}
          />
        )}

        {/* Center Stage / Split Editor */}
        <main className="flex flex-1 overflow-hidden">
          {(viewMode === 'studio' || viewMode === 'editor') && (
            <div className={viewMode === 'studio' ? 'w-1/2 min-w-[300px] h-full' : 'w-full h-full'}>
              <ScriptEditor
                script={activeScript}
                externalRevision={externalRevision}
                speed={settings.speed}
                onChangeTitle={handleChangeTitle}
                onChangeContent={handleChangeContent}
              />
            </div>
          )}

          {(viewMode === 'studio' || viewMode === 'prompter') && (
            <div className={viewMode === 'studio' ? 'w-1/2 h-full' : 'w-full h-full'}>
              <PrompterStage
                htmlContent={activeScript.content}
                settings={settings}
                scrollY={engine.scrollY}
                countdownValue={engine.countdownValue}
                onMaxScrollChange={engine.setMaxScrollY}
                onCuePositionsChange={setCuePositions}
                onNudge={engine.nudge}
                onTogglePlay={engine.togglePlay}
                cameraStream={camera.stream}
                isRecording={camera.isRecording}
                voiceEnabled={voice.enabled}
                voiceStatus={voice.statusMessage}
                lastHeard={voice.lastHeard}
                micLevel={voice.micLevel}
              />
            </div>
          )}
        </main>

        {settingsOpen && (
          <SettingsDrawer
            settings={settings}
            cameraDevices={camera.devices}
            selectedCameraId={camera.selectedDeviceId}
            speechSupported={voice.speechSupported}
            onSelectCameraId={camera.setSelectedDeviceId}
            onUpdateSettings={updateSettings}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {/* Toast / Status Banner */}
        {(toast || activeError) && !voice.enabled && (
          <div className="pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-xl border border-amber-500/40 bg-zinc-900/95 px-4 py-2 text-xs font-medium text-amber-200 shadow-2xl">
            {toast || activeError}
          </div>
        )}
      </div>

      <ControlDeck
        isPlaying={engine.isPlaying}
        countdownValue={engine.countdownValue}
        progress={engine.progress}
        cuePositions={cuePositions}
        settings={settings}
        onTogglePlay={engine.togglePlay}
        onReset={engine.reset}
        onSeekProgress={engine.scrollToProgress}
        onPrevCue={jumpPrevCue}
        onNextCue={jumpNextCue}
        onUpdateSettings={updateSettings}
      />

      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}
    </div>
  );
}

export function App() {
  const isOutputMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('mode') === 'output';
  }, []);

  return isOutputMode ? <OutputWindow /> : <StudioController />;
}

export default App;
