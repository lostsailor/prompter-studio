import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { VoiceMode } from '../types/prompter';
import { extractNormalizedWords, normalizeTurkish } from '../utils/textUtils';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface UseVoiceScrollOptions {
  scriptHtml: string;
  voiceMode: VoiceMode;
  voiceLang: 'tr-TR' | 'en-US';
  vadSensitivity: number;
  currentProgress: number;
  onTargetProgress: (progress: number) => void;
  onVadSpeakingChange: (speaking: boolean) => void;
}

export function useVoiceScroll({
  scriptHtml,
  voiceMode,
  voiceLang,
  vadSensitivity,
  currentProgress,
  onTargetProgress,
  onVadSpeakingChange,
}: UseVoiceScrollOptions) {
  const [enabled, setEnabled] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [lastHeard, setLastHeard] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [matchedWordCount, setMatchedWordCount] = useState(0);

  const speechSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);
  const scriptWords = useMemo(() => extractNormalizedWords(scriptHtml), [scriptHtml]);

  const currentWordIndexRef = useRef(0);
  const enabledRef = useRef(false);
  const vadSensitivityRef = useRef(vadSensitivity);
  const onTargetProgressRef = useRef(onTargetProgress);
  const onVadSpeakingChangeRef = useRef(onVadSpeakingChange);

  enabledRef.current = enabled;
  vadSensitivityRef.current = vadSensitivity;
  onTargetProgressRef.current = onTargetProgress;
  onVadSpeakingChangeRef.current = onVadSpeakingChange;

  // Sync word cursor when user manually scrubs or script changes
  useEffect(() => {
    if (scriptWords.length === 0) {
      currentWordIndexRef.current = 0;
      return;
    }
    const approx = Math.round(currentProgress * scriptWords.length);
    if (Math.abs(approx - currentWordIndexRef.current) > 12) {
      currentWordIndexRef.current = approx;
    }
  }, [currentProgress, scriptWords.length]);

  const stopAll = useCallback(() => {
    setEnabled(false);
    setMicLevel(0);
    onVadSpeakingChangeRef.current(false);
  }, []);

  const toggleVoice = useCallback(() => {
    setStatusMessage(null);
    setEnabled((prev) => !prev);
  }, []);

  // VAD (Voice Activity Detection) via Web Audio API
  useEffect(() => {
    if (!enabled || voiceMode !== 'vad') return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let audioCtx: AudioContext | null = null;
    let timerId = 0;
    let lastSpeechAt = 0;
    let wasSpeaking = false;

    const startVad = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtx = new AudioCtx();
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);

        const data = new Uint8Array(analyser.fftSize);
        setStatusMessage('Ses algılama (VAD) aktif — konuşunca akar');

        timerId = window.setInterval(() => {
          analyser.getByteTimeDomainData(data);
          let sumSq = 0;
          for (let i = 0; i < data.length; i += 1) {
            const norm = (data[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / data.length);
          const level = Math.min(100, Math.round(rms * 280));
          setMicLevel(level);

          // Higher sensitivity => lower threshold
          const threshold = Math.max(4, Math.round((100 - vadSensitivityRef.current) * 0.45));
          const now = performance.now();

          if (level >= threshold) {
            lastSpeechAt = now;
            if (!wasSpeaking) {
              wasSpeaking = true;
              onVadSpeakingChangeRef.current(true);
            }
          } else if (wasSpeaking && now - lastSpeechAt > 700) {
            wasSpeaking = false;
            onVadSpeakingChangeRef.current(false);
          }
        }, 33);
      } catch {
        if (!cancelled) {
          setStatusMessage('Mikrofon izni alınamadı.');
          setEnabled(false);
        }
      }
    };

    startVad();

    return () => {
      cancelled = true;
      if (timerId) window.clearInterval(timerId);
      if (wasSpeaking) onVadSpeakingChangeRef.current(false);
      stream?.getTracks().forEach((t) => t.stop());
      audioCtx?.close().catch(() => undefined);
      setMicLevel(0);
    };
  }, [enabled, voiceMode]);

  // Word-tracking mode via Web Speech API
  useEffect(() => {
    if (!enabled || voiceMode !== 'word-track') return;

    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) {
      setStatusMessage(
        'Tarayıcınız Kelime Takibi (SpeechRecognition) desteklemiyor. Ayarlardan "Ses Algılama (VAD)" modunu seçin.'
      );
      setEnabled(false);
      return;
    }

    let stopped = false;
    let recognition: SpeechRecognitionInstance | null = null;

    const matchSpokenWords = (spokenText: string) => {
      const spokenTokens = normalizeTurkish(spokenText).split(' ').filter(Boolean);
      if (spokenTokens.length === 0 || scriptWords.length === 0) return;

      const recentTokens = spokenTokens.slice(-5);
      let cursor = currentWordIndexRef.current;
      const windowEnd = Math.min(scriptWords.length - 1, cursor + 28);

      for (const token of recentTokens) {
        if (token.length < 2) continue;
        for (let i = cursor; i <= windowEnd; i += 1) {
          const target = scriptWords[i];
          const isExact = target === token;
          const isPrefix =
            token.length >= 4 &&
            target.length >= 4 &&
            (target.startsWith(token.slice(0, 4)) || token.startsWith(target.slice(0, 4)));

          if (isExact || isPrefix) {
            cursor = i + 1;
            currentWordIndexRef.current = cursor;
            setMatchedWordCount(cursor);
            const nextProgress = Math.min(1, cursor / Math.max(1, scriptWords.length));
            onTargetProgressRef.current(nextProgress);
            break;
          }
        }
      }
    };

    const startRecognition = () => {
      if (stopped || !enabledRef.current) return;
      try {
        recognition = new RecognitionCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = voiceLang;

        recognition.onresult = (event) => {
          let latestText = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            latestText += ` ${event.results[i][0]?.transcript ?? ''}`;
          }
          const trimmed = latestText.trim();
          if (trimmed) {
            setLastHeard(trimmed.slice(-54));
            matchSpokenWords(trimmed);
          }
        };

        recognition.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setStatusMessage('Mikrofon erişimi reddedildi.');
            stopped = true;
            setEnabled(false);
          }
        };

        recognition.onend = () => {
          if (!stopped && enabledRef.current) {
            // Auto-restart continuous session when browser pauses recognition
            window.setTimeout(startRecognition, 180);
          }
        };

        recognition.start();
        setStatusMessage('Kelime takibi dinleniyor...');
      } catch {
        setStatusMessage('Ses tanıma başlatılamadı.');
        setEnabled(false);
      }
    };

    startRecognition();

    return () => {
      stopped = true;
      try {
        recognition?.stop();
      } catch {
        // ignore
      }
    };
  }, [enabled, voiceMode, voiceLang, scriptWords]);

  return {
    enabled,
    micLevel,
    lastHeard,
    statusMessage,
    speechSupported,
    matchedWordCount,
    totalWordCount: scriptWords.length,
    toggleVoice,
    stopAll,
  };
}
