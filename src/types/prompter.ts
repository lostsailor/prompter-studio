export type GuideStyle = 'band' | 'arrows' | 'line' | 'none';
export type VoiceMode = 'word-track' | 'vad';
export type ViewMode = 'studio' | 'prompter' | 'editor';
export type TextAlign = 'left' | 'center' | 'right';
export type CountdownOption = 0 | 3 | 5 | 10;

export interface ScriptItem {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  tags?: string[];
}

export interface CueMarker {
  id: string;
  index: number;
  label: string;
}

export interface PrompterSettings {
  speed: number; // 1 - 100
  fontSize: number; // 20 - 140
  lineHeight: number; // 1.1 - 2.2
  marginX: number; // 0 - 35 (%)
  letterSpacing: number; // -1 - 6 (px)
  fontFamily: string;
  textColor: string;
  bgColor: string;
  mirrorX: boolean;
  mirrorY: boolean;
  guideStyle: GuideStyle;
  eyelinePos: number; // 15 - 70 (%)
  guideHeight: number; // 60 - 220 (px)
  guideOpacity: number; // 0.3 - 0.85
  countdownSec: CountdownOption;
  countdownBeep: boolean;
  uppercase: boolean;
  textAlign: TextAlign;
  voiceMode: VoiceMode;
  voiceLang: 'tr-TR' | 'en-US';
  vadSensitivity: number; // 1 - 100
  cameraOpacity: number; // 0 - 0.95 (overlay opacity of prompter background over camera)
  cameraMirror: boolean;
}

export interface ColorPreset {
  id: string;
  name: string;
  textColor: string;
  bgColor: string;
}

export interface FontOption {
  id: string;
  name: string;
  value: string;
}

export interface SyncPayload {
  script: ScriptItem;
  settings: PrompterSettings;
  isPlaying: boolean;
  progress: number;
  countdownValue: number | null;
  elapsedMs: number;
}

export type SyncCommand =
  | { type: 'TOGGLE_PLAY' }
  | { type: 'RESET' }
  | { type: 'ADJUST_SPEED'; delta: number }
  | { type: 'JUMP_PROGRESS'; progress: number }
  | { type: 'SET_MIRROR'; axis: 'x' | 'y' };

export type SyncMessage =
  | { kind: 'REQUEST_STATE'; senderId: string }
  | { kind: 'FULL_STATE'; payload: SyncPayload; senderId: string }
  | { kind: 'SYNC_SCROLL'; progress: number; isPlaying: boolean; elapsedMs: number; countdownValue: number | null; senderId: string }
  | { kind: 'COMMAND'; command: SyncCommand; senderId: string }
  | { kind: 'HEARTBEAT'; role: 'output' | 'controller'; senderId: string };
