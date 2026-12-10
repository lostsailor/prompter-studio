import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Mic, Radio } from 'lucide-react';
import { PrompterSettings } from '../types/prompter';

interface PrompterStageProps {
  htmlContent: string;
  settings: PrompterSettings;
  scrollY: number;
  countdownValue: number | null;
  onMaxScrollChange?: (maxScrollY: number) => void;
  onCuePositionsChange?: (normalizedPositions: number[]) => void;
  onNudge?: (deltaPx: number) => void;
  onTogglePlay?: () => void;
  cameraStream?: MediaStream | null;
  isRecording?: boolean;
  voiceEnabled?: boolean;
  voiceStatus?: string | null;
  lastHeard?: string;
  micLevel?: number;
}

const CUE_TEXT_RE = /^\[(CUE|BÖLÜM|SAHNE)\s*:\s*(.+?)\]$/i;

export const PrompterStage: React.FC<PrompterStageProps> = ({
  htmlContent,
  settings,
  scrollY,
  countdownValue,
  onMaxScrollChange,
  onCuePositionsChange,
  onNudge,
  onTogglePlay,
  cameraStream = null,
  isRecording = false,
  voiceEnabled = false,
  voiceStatus = null,
  lastHeard = '',
  micLevel = 0,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchYRef = useRef<number | null>(null);

  const [stageHeight, setStageHeight] = useState(600);

  // Attach camera MediaStream to background video element
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (cameraStream) {
      vid.srcObject = cameraStream;
      vid.play().catch(() => undefined);
    } else {
      vid.srcObject = null;
    }
  }, [cameraStream]);

  // Measure stage & content heights and cue element offsets
  useLayoutEffect(() => {
    const stageEl = stageRef.current;
    const contentEl = contentRef.current;
    if (!stageEl || !contentEl) return;

    const measure = () => {
      const sHeight = stageEl.clientHeight || 600;
      const cHeight = contentEl.scrollHeight || 1;
      setStageHeight(sHeight);

      const nextMax = Math.max(1, cHeight - 60);
      onMaxScrollChange?.(nextMax);

      if (onCuePositionsChange) {
        const positions: number[] = [];
        const seen = new Set<Element>();
        const candidates = contentEl.querySelectorAll('[data-cue="true"], h1, h2, h3, p, div');
        candidates.forEach((el) => {
          if (seen.has(el)) return;
          const isCueAttr = el.getAttribute('data-cue') === 'true';
          const isHeading = /^H[1-3]$/.test(el.tagName);
          const text = (el.textContent ?? '').trim();
          if (isCueAttr || isHeading || CUE_TEXT_RE.test(text)) {
            seen.add(el);
            const htmlEl = el as HTMLElement;
            const norm = Math.max(0, Math.min(1, htmlEl.offsetTop / nextMax));
            positions.push(norm);
          }
        });
        onCuePositionsChange(positions);
      }
    };

    measure();

    const observer = new ResizeObserver(() => measure());
    observer.observe(stageEl);
    observer.observe(contentEl);

    return () => observer.disconnect();
  }, [
    htmlContent,
    settings.fontSize,
    settings.lineHeight,
    settings.marginX,
    settings.letterSpacing,
    settings.fontFamily,
    settings.uppercase,
    onMaxScrollChange,
    onCuePositionsChange,
  ]);

  const eyelinePx = (stageHeight * settings.eyelinePos) / 100;
  const visualEyelinePct = settings.mirrorY ? 100 - settings.eyelinePos : settings.eyelinePos;
  const visualEyelinePx = (stageHeight * visualEyelinePct) / 100;

  const halfBand = settings.guideHeight / 2;
  const topScrimH = Math.max(0, visualEyelinePx - halfBand);
  const bottomScrimTop = Math.min(stageHeight, visualEyelinePx + halfBand);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!onNudge) return;
    e.preventDefault();
    const dir = settings.mirrorY ? -1 : 1;
    onNudge(e.deltaY * 0.75 * dir);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches[0]) {
      touchYRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchYRef.current === null || !e.touches[0] || !onNudge) return;
    const currentY = e.touches[0].clientY;
    const delta = touchYRef.current - currentY;
    touchYRef.current = currentY;
    const dir = settings.mirrorY ? -1 : 1;
    onNudge(delta * 1.15 * dir);
  };

  const handleTouchEnd = () => {
    touchYRef.current = null;
  };

  const mirrorTransform = `scaleX(${settings.mirrorX ? -1 : 1}) scaleY(${settings.mirrorY ? -1 : 1})`;

  return (
    <div
      ref={stageRef}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onDoubleClick={onTogglePlay}
      className="relative h-full w-full overflow-hidden select-none"
      style={{ backgroundColor: settings.bgColor }}
    >
      {/* Optional Live Camera Feed Background */}
      {cameraStream && (
        <video
          ref={videoRef}
          muted
          playsInline
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          style={{
            transform: settings.cameraMirror ? 'scaleX(-1)' : 'none',
          }}
        />
      )}

      {/* Tinted Background Overlay when Camera is Active */}
      {cameraStream && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: settings.bgColor,
            opacity: settings.cameraOpacity,
          }}
        />
      )}

      {/* Mirrored Virtual Scroll Layer */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          transform: mirrorTransform,
          transformOrigin: 'center center',
        }}
      >
        <div
          ref={contentRef}
          className="prompter-content will-change-transform"
          style={{
            transform: `translate3d(0, ${eyelinePx - scrollY}px, 0)`,
            paddingLeft: `${settings.marginX}%`,
            paddingRight: `${settings.marginX}%`,
            paddingBottom: '65vh',
            fontFamily: settings.fontFamily,
            fontSize: `${settings.fontSize}px`,
            lineHeight: settings.lineHeight,
            letterSpacing: `${settings.letterSpacing}px`,
            color: settings.textColor,
            textAlign: settings.textAlign,
            textTransform: settings.uppercase ? 'uppercase' : 'none',
          }}
          dangerouslySetInnerHTML={{ __html: htmlContent || '<p></p>' }}
        />
      </div>

      {/* Eyeline Reading Guide Overlay (Never mirrored so UI markers remain legible) */}
      {settings.guideStyle === 'band' && (
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute left-0 right-0 top-0 transition-[height] duration-150"
            style={{
              height: `${topScrimH}px`,
              backgroundColor: `rgba(0, 0, 0, ${settings.guideOpacity})`,
            }}
          />
          <div
            className="absolute left-0 right-0 bottom-0 transition-[top] duration-150"
            style={{
              top: `${bottomScrimTop}px`,
              backgroundColor: `rgba(0, 0, 0, ${settings.guideOpacity})`,
            }}
          />
          <div
            className="absolute left-0 right-0 border-y border-amber-400/25"
            style={{
              top: `${topScrimH}px`,
              height: `${settings.guideHeight}px`,
            }}
          >
            <div className="absolute -left-0.5 top-1/2 -translate-y-1/2 border-y-[8px] border-l-[12px] border-y-transparent border-l-amber-400/90" />
            <div className="absolute -right-0.5 top-1/2 -translate-y-1/2 border-y-[8px] border-r-[12px] border-y-transparent border-r-amber-400/90" />
          </div>
        </div>
      )}

      {settings.guideStyle === 'arrows' && (
        <div
          className="pointer-events-none absolute left-0 right-0 flex -translate-y-1/2 items-center justify-between px-2"
          style={{ top: `${visualEyelinePct}%` }}
        >
          <div className="h-0 w-0 border-y-[12px] border-l-[18px] border-y-transparent border-l-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.7)]" />
          <div className="h-0 w-0 border-y-[12px] border-r-[18px] border-y-transparent border-r-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.7)]" />
        </div>
      )}

      {settings.guideStyle === 'line' && (
        <div
          className="pointer-events-none absolute left-0 right-0 -translate-y-1/2 border-t-2 border-dashed border-amber-400/70"
          style={{ top: `${visualEyelinePct}%` }}
        />
      )}

      {/* Countdown Overlay */}
      {countdownValue !== null && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
          <div className="flex h-36 w-36 items-center justify-center rounded-full border-4 border-amber-400/70 bg-zinc-950/85 text-7xl font-black text-amber-300 shadow-2xl">
            {countdownValue}
          </div>
        </div>
      )}

      {/* Subtle Floating Status Pills (Voice & Recording) */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-2">
        {isRecording && (
          <div className="flex items-center gap-1.5 rounded-full bg-red-600/90 px-3 py-1 text-xs font-bold text-white shadow-lg">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            <span>KAYIT ALINIYOR</span>
          </div>
        )}

        {voiceEnabled && (
          <div className="flex items-center gap-2 rounded-full border border-amber-500/40 bg-zinc-950/85 px-3 py-1 text-xs text-amber-200 shadow-lg backdrop-blur-sm">
            <Mic className="h-3.5 w-3.5 text-amber-400" />
            <span className="max-w-[240px] truncate">
              {lastHeard || voiceStatus || 'Dinleniyor...'}
            </span>
            {micLevel > 0 && (
              <span className="h-2 w-8 overflow-hidden rounded-full bg-zinc-800">
                <span
                  className="block h-full bg-amber-400 transition-all duration-75"
                  style={{ width: `${micLevel}%` }}
                />
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
