import { DEFAULT_SCRIPTS, DEFAULT_SETTINGS } from '../data/defaultScripts';
import { PrompterSettings, ScriptItem } from '../types/prompter';

const KEYS = {
  SCRIPTS: 'prompter_studio_v1_scripts',
  SETTINGS: 'prompter_studio_v1_settings',
  ACTIVE_ID: 'prompter_studio_v1_active_script_id',
} as const;

export function loadScripts(): ScriptItem[] {
  try {
    const raw = localStorage.getItem(KEYS.SCRIPTS);
    if (!raw) return DEFAULT_SCRIPTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SCRIPTS;
}

export function saveScripts(scripts: ScriptItem[]): void {
  try {
    localStorage.setItem(KEYS.SCRIPTS, JSON.stringify(scripts));
  } catch {
    // ignore quota errors
  }
}

export function loadSettings(): PrompterSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: PrompterSettings): void {
  try {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore quota errors
  }
}

export function loadActiveScriptId(scripts: ScriptItem[]): string {
  try {
    const saved = localStorage.getItem(KEYS.ACTIVE_ID);
    if (saved && scripts.some((s) => s.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return scripts[0]?.id ?? DEFAULT_SCRIPTS[0].id;
}

export function saveActiveScriptId(id: string): void {
  try {
    localStorage.setItem(KEYS.ACTIVE_ID, id);
  } catch {
    // ignore
  }
}
